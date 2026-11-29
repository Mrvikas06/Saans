import { describe, expect, it, vi } from 'vitest';
import { AqiService } from '../../src/services/aqi/aqiService';

const delhiLoc = {
  cityId: 'delhi-anand-vihar',
  cityName: 'Delhi',
  wardName: 'Anand Vihar',
  lat: 28.65,
  lon: 77.32,
  countryCode: 'IN',
};

describe('AqiService fallback and caching', () => {
  it('falls back from Open-Meteo to WAQI when Open-Meteo fails', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      if (url.includes('open-meteo.com')) {
        return new Response('err', { status: 502 });
      }
      return new Response(
        JSON.stringify({
          status: 'ok',
          data: {
            aqi: 295,
            iaqi: {
              pm25: { v: 145 },
              pm10: { v: 260 },
              t: { v: 14 },
              h: { v: 72 },
              w: { v: 1.2 },
            },
          },
        }),
        { status: 200 }
      );
    });

    const service = new AqiService({
      env: { aqiCacheTtlMs: 600_000, enableLiveApis: true, waqiApiToken: 'waqi-secret' },
      fetchFn: mockFetch,
    });

    const snap = await service.getSnapshot(delhiLoc);
    expect(snap.provider).toBe('waqi');
    expect(snap.isEstimated).toBe(true);
    expect(snap.pollutants.pm25).toBe(145);
  });

  it('serves stale cache when all live providers later fail', async () => {
    let clock = new Date('2026-11-29T08:00:00Z');
    let failUpstream = false;

    const mockFetch = vi.fn(async (url: string) => {
      if (failUpstream) throw new Error('network down');
      if (url.includes('air-quality-api')) {
        return new Response(
          JSON.stringify({
            current: { pm2_5: 170, pm10: 280 },
            hourly: { time: ['2026-11-29T08:00'], pm2_5: [170], pm10: [280] },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          current: { temperature_2m: 15, relative_humidity_2m: 70, wind_speed_10m: 4 },
          hourly: { time: ['2026-11-29T08:00'], temperature_2m: [15], wind_speed_10m: [4] },
        }),
        { status: 200 }
      );
    });

    const service = new AqiService({
      env: { aqiCacheTtlMs: 60_000, enableLiveApis: true, waqiApiToken: '' },
      fetchFn: mockFetch,
      nowFn: () => clock,
    });

    const live = await service.getSnapshot(delhiLoc);
    expect(live.provider).toBe('open-meteo');

    failUpstream = true;
    clock = new Date('2026-11-29T08:05:00Z');
    const stale = await service.getSnapshot(delhiLoc);
    expect(stale.provider).toBe('stale-cache');
    expect(stale.isStale).toBe(true);
    expect(stale.staleReason).toContain('5 min ago');
  });

  it('falls back to clearly labeled baseline estimate when no cache or live data exists', async () => {
    const failingFetch = vi.fn(async () => new Response('down', { status: 500 }));
    const service = new AqiService({
      env: { aqiCacheTtlMs: 60_000, enableLiveApis: true, waqiApiToken: '' },
      fetchFn: failingFetch,
    });

    const baseline = await service.getSnapshot(delhiLoc);
    expect(baseline.provider).toBe('baseline-estimate');
    expect(baseline.isEstimated).toBe(true);
    expect(baseline.hourly).toHaveLength(24);
    expect(baseline.staleReason).toContain('baseline estimate');
  });
});
