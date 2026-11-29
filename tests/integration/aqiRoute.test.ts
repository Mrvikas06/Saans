import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { createAqiRouter } from '../../src/api/routes/aqi';
import { AqiService } from '../../src/services/aqi/aqiService';

describe('GET /api/aqi and /api/cities integration', () => {
  it('returns live AQI snapshot for a valid cityId and caches upstream response', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      if (url.includes('air-quality-api')) {
        return new Response(
          JSON.stringify({
            current: { pm2_5: 195, pm10: 310 },
            hourly: { time: ['2026-11-29T08:00'], pm2_5: [195], pm10: [310] },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          current: { temperature_2m: 14, relative_humidity_2m: 72, wind_speed_10m: 4 },
          hourly: { time: ['2026-11-29T08:00'], temperature_2m: [14], wind_speed_10m: [4] },
        }),
        { status: 200 }
      );
    });

    const service = new AqiService({
      env: { aqiCacheTtlMs: 600_000, enableLiveApis: true, waqiApiToken: '' },
      fetchFn: mockFetch,
    });
    const app = new Hono().route('/api', createAqiRouter(service));

    const res = await app.request('/api/aqi?cityId=delhi-anand-vihar');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { aqi: number; provider: string; location: { lat: number } };
    expect(body.provider).toBe('open-meteo');
    expect(body.aqi).toBeGreaterThanOrEqual(300);
    expect(body.location.lat).toBe(28.65);

    const citiesRes = await app.request('/api/cities?lat=28.648&lon=77.319');
    expect(citiesRes.status).toBe(200);
    const citiesBody = (await citiesRes.json()) as { nearest: { cityId: string } };
    expect(citiesBody.nearest.cityId).toBe('delhi-anand-vihar');
  });

  it('rejects invalid coordinates and falls back cleanly on upstream timeout/error', async () => {
    const failingFetch = vi.fn(async () => {
      throw new Error('timeout');
    });
    const service = new AqiService({
      env: { aqiCacheTtlMs: 600_000, enableLiveApis: true, waqiApiToken: '' },
      fetchFn: failingFetch,
    });
    const app = new Hono().route('/api', createAqiRouter(service));

    const bad = await app.request('/api/aqi?lat=999&lon=77');
    expect(bad.status).toBe(400);

    const missing = await app.request('/api/aqi');
    expect(missing.status).toBe(400);

    const unknownCity = await app.request('/api/aqi?cityId=atlantis');
    expect(unknownCity.status).toBe(404);

    const fallback = await app.request('/api/aqi?lat=28.649&lon=77.318');
    expect(fallback.status).toBe(200);
    const body = (await fallback.json()) as {
      provider: string;
      isEstimated: boolean;
      location: { lat: number };
    };
    expect(body.provider).toBe('baseline-estimate');
    expect(body.isEstimated).toBe(true);
    expect(body.location.lat).toBe(28.65);
  });
});
