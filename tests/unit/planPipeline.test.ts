import { describe, expect, it, vi } from 'vitest';
import type { LlmClient } from '../../src/ai/llmClient';
import { DailyPlanPipeline } from '../../src/ai/planPipeline';
import { computeActionImpact } from '../../src/domain/impactEngine';
import { runRuleEngine } from '../../src/domain/ruleEngine';
import type { AqiSnapshot, HouseholdProfile } from '../../src/domain/schemas';
import { DailyBudgetTracker } from '../../src/services/budgetTracker';

const profile: HouseholdProfile = {
  language: 'en',
  location: {
    cityName: 'Delhi',
    wardName: 'Anand Vihar',
    lat: 28.65,
    lon: 77.32,
    countryCode: 'IN',
  },
  consentAccepted: true,
  members: { adults: 2, children: 1, elderly: 0, hasRespiratorySensitive: false },
  commuteMode: 'car',
  commuteMinutesOneWay: 30,
  homeType: 'apartment',
  purifierStatus: 'none',
  cookingFuel: 'lpg',
  heatingMode: 'none',
  budgetTier: 'moderate',
  outdoorExerciseMinutes: 30,
};

const snap: AqiSnapshot = {
  location: profile.location,
  aqi: 340,
  category: 'very_poor',
  dominantPollutant: 'pm25',
  pollutants: { pm25: 185, pm10: 295, no2: 58, so2: 14, co: 1.6, o3: 32 },
  weather: {
    tempC: 14,
    humidityPct: 72,
    windSpeedKmh: 4,
    inversionRisk: 'high',
    season: 'winter_smog',
  },
  hourly: [],
  grapStage: 2,
  fetchedAtIso: '2026-11-29T08:00:00Z',
  provider: 'open-meteo',
  isStale: false,
  isEstimated: false,
};

describe('DailyPlanPipeline', () => {
  it('personalizes wording via small LLM while preserving exact Impact Engine numbers and caching', async () => {
    const expected = runRuleEngine(profile, snap).topThree;
    const fakeLlm: LlmClient = {
      isConfigured: () => true,
      getModelName: () => 'gemini-2.5-flash-lite',
      generate: vi.fn(async () => ({
        text: JSON.stringify({
          actions: expected.map((c) => ({
            id: c.id,
            title: `Calm personalized: ${c.titleEn.slice(0, 40)}`,
            summary: `Tailored for your family in Anand Vihar at AQI 340.`,
            whyAdvice: `Grounded in official guidance for ${c.id}.`,
            citedChunkIds: [c.citationChunkIds[0]!],
          })),
        }),
        usage: {
          provider: 'gemini' as const,
          model: 'gemini-2.5-flash-lite',
          tier: 'small' as const,
          inputTokens: 400,
          outputTokens: 150,
          latencyMs: 180,
          estimatedCostUsd: 0.0001,
        },
      })),
      stream: vi.fn(),
    };

    const pipeline = new DailyPlanPipeline({
      llmClient: fakeLlm,
      budgetTracker: new DailyBudgetTracker(0.15, 50),
    });

    const plan1 = await pipeline.generatePlan(profile, snap, 'ip-1');
    const plan2 = await pipeline.generatePlan(profile, snap, 'ip-1');

    expect(plan1.mode).toBe('llm');
    expect(plan1.modelUsed).toBe('gemini-2.5-flash-lite');
    expect(plan1.actions[0]?.title).toContain('Calm personalized:');
    // Deterministic impact numbers must exactly equal Impact Engine output.
    const expectedImpact = computeActionImpact(expected[0].id, profile, snap);
    expect(plan1.actions[0]?.impact).toEqual(expectedImpact);
    // Second call hits profile+AQI band cache.
    expect(fakeLlm.generate).toHaveBeenCalledTimes(1);
    expect(plan2).toEqual(plan1);
  });

  it('falls back to template plan when LLM hallucinates invalid chunkId or unsafe medical advice', async () => {
    const expected = runRuleEngine(profile, snap).topThree;
    const badLlm: LlmClient = {
      isConfigured: () => true,
      getModelName: () => 'gemini-2.5-flash-lite',
      generate: vi.fn(async () => ({
        text: JSON.stringify({
          actions: expected.map((c) => ({
            id: c.id,
            title: 'Take 2 puffs of steroid inhaler today',
            summary: 'I diagnose you with smog asthma and advise medication.',
            whyAdvice: 'Fake source.',
            citedChunkIds: ['nonexistent-chunk-999'],
          })),
        }),
        usage: {
          provider: 'gemini' as const,
          model: 'gemini-2.5-flash-lite',
          tier: 'small' as const,
          inputTokens: 200,
          outputTokens: 80,
          latencyMs: 100,
          estimatedCostUsd: 0.00005,
        },
      })),
      stream: vi.fn(),
    };

    const pipeline = new DailyPlanPipeline({
      llmClient: badLlm,
      budgetTracker: new DailyBudgetTracker(0.15, 50),
    });

    const plan = await pipeline.generatePlan(profile, snap, 'ip-2');
    expect(plan.mode).toBe('template-fallback');
    expect(plan.modelUsed).toBe('rule-template');
  });
});
