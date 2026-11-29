import { describe, expect, it } from 'vitest';
import {
  evaluateRoutineCandidates,
  isFamilySafetyActive,
} from '../../src/domain/rules/routineRules';
import type { AqiSnapshot, HouseholdProfile } from '../../src/domain/schemas';

const baseProfile: HouseholdProfile = {
  language: 'en',
  location: {
    cityName: 'Delhi',
    wardName: 'Anand Vihar',
    lat: 28.65,
    lon: 77.32,
    countryCode: 'IN',
  },
  consentAccepted: true,
  members: { adults: 2, children: 0, elderly: 0, hasRespiratorySensitive: false },
  commuteMode: 'two_wheeler',
  commuteMinutesOneWay: 35,
  homeType: 'apartment',
  purifierStatus: 'none',
  cookingFuel: 'lpg',
  heatingMode: 'none',
  budgetTier: 'moderate',
  outdoorExerciseMinutes: 30,
};

const severeSnapshot: AqiSnapshot = {
  location: baseProfile.location,
  aqi: 412,
  category: 'severe',
  dominantPollutant: 'pm25',
  pollutants: { pm25: 265, pm10: 410, no2: 72, so2: 18, co: 2.1, o3: 32 },
  weather: {
    tempC: 12,
    humidityPct: 78,
    windSpeedKmh: 3.5,
    inversionRisk: 'high',
    season: 'winter_smog',
  },
  hourly: [],
  grapStage: 3,
  fetchedAtIso: '2026-11-29T07:00:00Z',
  provider: 'open-meteo',
  isStale: false,
  isEstimated: false,
};

describe('routineRules', () => {
  it('flags biomass cooking and indoor wood heating as top-priority actions', () => {
    const profile: HouseholdProfile = {
      ...baseProfile,
      cookingFuel: 'biomass_wood',
      heatingMode: 'wood_coal_brazier',
    };
    const candidates = evaluateRoutineCandidates(profile, severeSnapshot);
    const ids = candidates.map((c) => c.id);

    expect(ids).toContain('avoid_wood_coal_heating');
    expect(ids).toContain('swap_biomass_cooking_to_lpg_induction');
    expect(candidates.find((c) => c.id === 'avoid_wood_coal_heating')?.priorityScore).toBe(99);
  });

  it('activates stricter exercise threshold when children or elderly are present', () => {
    const moderateSnap: AqiSnapshot = {
      ...severeSnapshot,
      aqi: 125,
      category: 'moderate',
      grapStage: 0,
    };
    const noKids = evaluateRoutineCandidates(baseProfile, moderateSnap);
    expect(noKids.map((c) => c.id)).not.toContain('avoid_morning_outdoor_exercise');

    const withKidsProfile: HouseholdProfile = {
      ...baseProfile,
      members: { adults: 2, children: 1, elderly: 0, hasRespiratorySensitive: false },
    };
    expect(isFamilySafetyActive(withKidsProfile)).toBe(true);
    const withKids = evaluateRoutineCandidates(withKidsProfile, moderateSnap);
    expect(withKids.map((c) => c.id)).toContain('avoid_morning_outdoor_exercise');
  });
});
