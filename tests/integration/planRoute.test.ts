import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import type { LlmClient } from '../../src/ai/llmClient';
import { DailyPlanPipeline } from '../../src/ai/planPipeline';
import { createPlanRouter } from '../../src/api/routes/plan';
import { AqiService } from '../../src/services/aqi/aqiService';
import { DailyBudgetTracker } from '../../src/services/budgetTracker';

describe('POST /api/plan integration', () => {
  it('returns quantified Do/Avoid/Swap plan when AQI and LLM succeed or degrade gracefully', async () => {
    const mockFetch = vi.fn(async (url: string) => {
      if (url.includes('air-quality-api')) {
        return new Response(
          JSON.stringify({
            current: { pm2_5: 190, pm10: 300 },
            hourly: { time: ['2026-11-29T08:00'], pm2_5: [190], pm10: [300] },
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

    const failingLlm: LlmClient = {
      isConfigured: () => true,
      getModelName: () => 'gemini-2.5-flash-lite',
      generate: vi.fn(async () => {
        throw new Error('LLM timeout');
      }),
      stream: vi.fn(),
    };

    const aqiService = new AqiService({
      env: { aqiCacheTtlMs: 600_000, enableLiveApis: true, waqiApiToken: '' },
      fetchFn: mockFetch,
    });
    const planPipeline = new DailyPlanPipeline({
      llmClient: failingLlm,
      budgetTracker: new DailyBudgetTracker(0.15, 50),
    });

    const app = new Hono().route('/api', createPlanRouter(aqiService, planPipeline));

    const res = await app.request('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile: {
          language: 'en',
          consentAccepted: true,
          location: { cityName: 'Delhi', wardName: 'Anand Vihar', lat: 28.65, lon: 77.32 },
          members: { adults: 2, children: 1, elderly: 0, hasRespiratorySensitive: false },
          commuteMode: 'two_wheeler',
          purifierStatus: 'none',
          cookingFuel: 'lpg',
        },
      }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      aqi: { aqi: number };
      plan: {
        mode: string;
        familySafetyActive: boolean;
        actions: Array<{ slot: string; impact: { exposureReductionPct: number } }>;
      };
    };
    expect(body.aqi.aqi).toBeGreaterThanOrEqual(300);
    expect(body.plan.mode).toBe('template-fallback');
    expect(body.plan.familySafetyActive).toBe(true);
    expect(body.plan.actions).toHaveLength(3);
    expect(body.plan.actions[0]?.impact.exposureReductionPct).toBeGreaterThan(0);
  });

  it('rejects unconsented profiles and invalid JSON with HTTP 400', async () => {
    const aqiService = new AqiService({
      env: { aqiCacheTtlMs: 600_000, enableLiveApis: false, waqiApiToken: '' },
    });
    const planPipeline = new DailyPlanPipeline({
      llmClient: {
        isConfigured: () => false,
        getModelName: () => 'rule-template',
        generate: vi.fn(),
        stream: vi.fn(),
      },
      budgetTracker: new DailyBudgetTracker(0.15, 50),
    });
    const app = new Hono().route('/api', createPlanRouter(aqiService, planPipeline));

    const badJson = await app.request('/api/plan', {
      method: 'POST',
      body: '{invalid',
    });
    expect(badJson.status).toBe(400);

    const noConsent = await app.request('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile: {
          consentAccepted: false,
          location: { cityName: 'Delhi', lat: 28.65, lon: 77.32 },
          members: { adults: 1, children: 0, elderly: 0, hasRespiratorySensitive: false },
        },
      }),
    });
    expect(noConsent.status).toBe(400);
  });
});
