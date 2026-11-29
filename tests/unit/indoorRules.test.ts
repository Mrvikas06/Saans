import { describe, expect, it } from 'vitest';
import {
  buildFamilyAdvisory,
  buildRoomTips,
  evaluateIndoorAndSafetyCandidates,
} from '../../src/domain/rules/indoorRules';
import type { AqiSnapshot, HouseholdProfile } from '../../src/domain/schemas';

const baseProfile: HouseholdProfile = {
  language: 'en',
  location: { cityName: 'Delhi', wardName: 'Rohini', lat: 28.73, lon: 77.12, countryCode: 'IN' },
  consentAccepted: true,
  members: { adults: 2, children: 1, elderly: 1, hasRespiratorySensitive: true },
  commuteMode: 'metro_bus',
  commuteMinutesOneWay: 30,
  homeType: 'ground_floor_roadside',
  purifierStatus: 'none',
  cookingFuel: 'lpg',
  heatingMode: 'none',
  budgetTier: 'tight',
  outdoorExerciseMinutes: 20,
};

const poorSnapshot: AqiSnapshot = {
  location: baseProfile.location,
  aqi: 275,
  category: 'poor',
  dominantPollutant: 'pm25',
  pollutants: { pm25: 112, pm10: 210, no2: 55, so2: 14, co: 1.5, o3: 32 },
  weather: {
    tempC: 15,
    humidityPct: 70,
    windSpeedKmh: 5,
    inversionRisk: 'high',
    season: 'winter_smog',
  },
  hourly: [],
  grapStage: 1,
  fetchedAtIso: '2026-11-29T08:00:00Z',
  provider: 'open-meteo',
  isStale: false,
  isEstimated: false,
};

describe('indoorRules and Family Safety Mode', () => {
  it('recommends DIY box fan on tight budget when no HEPA purifier is owned', () => {
    const candidates = evaluateIndoorAndSafetyCandidates(baseProfile, poorSnapshot);
    const ids = candidates.map((c) => c.id);
    expect(ids).toContain('do_build_diy_box_fan');
    expect(ids).toContain('do_family_safe_indoor_play');
    expect(ids).toContain('do_seal_gaps_wet_mop');
  });

  it('always includes when-to-see-doctor red flags and non-medical disclaimer', () => {
    const advisory = buildFamilyAdvisory(baseProfile, poorSnapshot);
    expect(advisory.active).toBe(true);
    expect(advisory.whenToSeeDoctor.length).toBeGreaterThanOrEqual(4);
    expect(advisory.disclaimer).toMatch(/not medical advice/i);
    expect(advisory.groupTips).toHaveLength(3);

    const hiAdvisory = buildFamilyAdvisory({ ...baseProfile, language: 'hi' }, poorSnapshot);
    expect(hiAdvisory.disclaimer).toContain('गैर-चिकित्सीय अस्वीकरण');
  });

  it('produces 4 personalized room tips mentioning plants myth when no purifier owned', () => {
    const tips = buildRoomTips(baseProfile, poorSnapshot);
    expect(tips).toHaveLength(4);
    expect(tips.find((t) => t.room === 'bedroom')?.tip).toMatch(/plants alone do not filter/i);
  });
});
