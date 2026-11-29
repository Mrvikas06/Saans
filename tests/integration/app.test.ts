import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/api/app';
import { loadEnv } from '../../src/domain/env';

describe('Saans integrated Hono application', () => {
  it('exposes /api/health with security headers and runs full aqi -> plan -> chat flow', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      if (url.includes('air-quality-api')) {
        return new Response(
          JSON.stringify({
            current: { pm2_5: 195, pm10: 320 },
            hourly: { time: ['2026-11-29T08:00'], pm2_5: [195], pm10: [320] },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          current: { temperature_2m: 13, relative_humidity_2m: 76, wind_speed_10m: 3.5 },
          hourly: { time: ['2026-11-29T08:00'], temperature_2m: [13], wind_speed_10m: [3.5] },
        }),
        { status: 200 }
      );
    });

    const env = loadEnv({
      NODE_ENV: 'production',
      ENABLE_LIVE_APIS: 'true',
      RATE_LIMIT_CHAT_PER_MIN: '3',
    });

    const app = createApp({ env, fetchFn: mockFetch });

    const health = await app.request('/api/health');
    expect(health.status).toBe(200);
    expect(health.headers.get('Content-Security-Policy')).toContain("script-src 'self'");
    expect(health.headers.get('X-Frame-Options')).toBe('DENY');

    const aqiRes = await app.request('/api/aqi?cityId=delhi-anand-vihar');
    expect(aqiRes.status).toBe(200);
    const aqiData = await aqiRes.json();

    const planRes = await app.request('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile: {
          language: 'hi',
          consentAccepted: true,
          location: { cityName: 'Delhi', wardName: 'Anand Vihar', lat: 28.65, lon: 77.32 },
          members: { adults: 2, children: 1, elderly: 1, hasRespiratorySensitive: true },
          commuteMode: 'car',
          purifierStatus: 'none',
          cookingFuel: 'lpg',
        },
        aqiSnapshot: aqiData,
      }),
    });
    expect(planRes.status).toBe(200);
    const planBody = (await planRes.json()) as {
      plan: { language: string; familySafetyActive: boolean };
    };
    expect(planBody.plan.language).toBe('hi');
    expect(planBody.plan.familySafetyActive).toBe(true);

    // Rate limit enforcement on /api/chat (configured max 3/min)
    for (let i = 0; i < 3; i++) {
      const ok = await app.request('/api/chat?stream=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: 'Is burning wood indoors okay?', language: 'en' }),
      });
      expect(ok.status).toBe(200);
    }
    const throttled = await app.request('/api/chat?stream=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Is burning wood indoors okay?', language: 'en' }),
    });
    expect(throttled.status).toBe(429);
  });
});
