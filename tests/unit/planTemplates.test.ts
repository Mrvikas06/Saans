import { describe, expect, it } from 'vitest';
import {
  buildGroundedFallbackChatResponse,
  buildGuardrailResponse,
  buildTemplateDailyPlan,
} from '../../src/ai/planTemplates';
import { KnowledgeRetriever } from '../../src/ai/retriever';
import { runRuleEngine } from '../../src/domain/ruleEngine';
import type { AqiSnapshot, HouseholdProfile } from '../../src/domain/schemas';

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
  commuteMode: 'two_wheeler',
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
  aqi: 330,
  category: 'very_poor',
  dominantPollutant: 'pm25',
  pollutants: { pm25: 170, pm10: 280, no2: 55, so2: 14, co: 1.5, o3: 32 },
  weather: {
    tempC: 14,
    humidityPct: 70,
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

describe('planTemplates fallback and guardrails', () => {
  it('builds a full schema-validated DailyPlan in English and Hindi', () => {
    const enOut = runRuleEngine(profile, snap);
    const enPlan = buildTemplateDailyPlan(profile, snap, enOut);
    expect(enPlan.mode).toBe('template-fallback');
    expect(enPlan.actions).toHaveLength(3);
    expect(enPlan.actions[0]?.whyAdvice).toContain('Calculation:');

    const hiProfile: HouseholdProfile = { ...profile, language: 'hi' };
    const hiOut = runRuleEngine(hiProfile, snap);
    const hiPlan = buildTemplateDailyPlan(hiProfile, snap, hiOut);
    expect(hiPlan.language).toBe('hi');
    expect(hiPlan.actions[0]?.whyAdvice).toContain('स्रोत:');
  });

  it('produces grounded fallback chat responses and uncertainty responses', () => {
    const retriever = new KnowledgeRetriever();
    const res = retriever.retrieve('Can my kids play outside at 4pm?', 2);
    const chat = buildGroundedFallbackChatResponse('en', res.items, snap);
    expect(chat.uncertain).toBe(false);
    expect(chat.citations.length).toBeGreaterThanOrEqual(1);
    expect(chat.answer).toContain('330');

    const unsure = buildGuardrailResponse('unsupported_query', 'en');
    expect(unsure.uncertain).toBe(true);
    expect(unsure.answer).toContain("I'm not sure");
  });
});
