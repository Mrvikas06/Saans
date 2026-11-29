import { describe, expect, it } from 'vitest';
import { runRuleEngine } from '../../src/domain/ruleEngine';
import type { AqiSnapshot, HouseholdProfile } from '../../src/domain/schemas';

const baseSnap: AqiSnapshot = {
  location: {
    cityName: 'Delhi',
    wardName: 'Anand Vihar',
    lat: 28.65,
    lon: 77.32,
    countryCode: 'IN',
  },
  aqi: 345,
  category: 'very_poor',
  dominantPollutant: 'pm25',
  pollutants: { pm25: 185, pm10: 310, no2: 65, so2: 15, co: 1.8, o3: 32 },
  weather: {
    tempC: 14,
    humidityPct: 72,
    windSpeedKmh: 4,
    inversionRisk: 'high',
    season: 'winter_smog',
  },
  hourly: [
    {
      timeIso: '2026-11-29T08:00:00Z',
      pm25: 190,
      pm10: 310,
      aqi: 350,
      windSpeedKmh: 4,
      tempC: 14,
      boundaryLayerRisk: 'high',
    },
    {
      timeIso: '2026-11-29T14:00:00Z',
      pm25: 110,
      pm10: 210,
      aqi: 265,
      windSpeedKmh: 9,
      tempC: 21,
      boundaryLayerRisk: 'moderate',
    },
  ],
  grapStage: 2,
  fetchedAtIso: '2026-11-29T08:00:00Z',
  provider: 'open-meteo',
  isStale: false,
  isEstimated: false,
};

describe('runRuleEngine', () => {
  it('always returns one Do, one Avoid, and one Swap action ranked by priority', () => {
    const wfhCleanProfile: HouseholdProfile = {
      language: 'en',
      location: baseSnap.location,
      consentAccepted: true,
      members: { adults: 2, children: 0, elderly: 0, hasRespiratorySensitive: false },
      commuteMode: 'work_from_home',
      commuteMinutesOneWay: 0,
      homeType: 'apartment',
      purifierStatus: 'hepa_purifier',
      cookingFuel: 'electric_induction',
      heatingMode: 'electric_oil_heater',
      budgetTier: 'flexible',
      outdoorExerciseMinutes: 0,
    };

    const output = runRuleEngine(wfhCleanProfile, baseSnap);
    const slots = output.topThree.map((a) => a.slot).sort();
    expect(slots).toEqual(['avoid', 'do', 'swap']);
    expect(output.topThree[0]!.priorityScore).toBeGreaterThanOrEqual(
      output.topThree[1]!.priorityScore
    );
    expect(output.topThree[1]!.priorityScore).toBeGreaterThanOrEqual(
      output.topThree[2]!.priorityScore
    );
  });

  it('prioritizes biomass/angithi elimination and family protection on Severe days', () => {
    const vulnerableProfile: HouseholdProfile = {
      language: 'en',
      location: baseSnap.location,
      consentAccepted: true,
      members: { adults: 2, children: 2, elderly: 1, hasRespiratorySensitive: true },
      commuteMode: 'car',
      commuteMinutesOneWay: 40,
      homeType: 'ground_floor_roadside',
      purifierStatus: 'none',
      cookingFuel: 'biomass_wood',
      heatingMode: 'wood_coal_brazier',
      budgetTier: 'tight',
      outdoorExerciseMinutes: 45,
    };

    const output = runRuleEngine(vulnerableProfile, baseSnap);
    expect(output.familySafetyActive).toBe(true);
    const ids = output.topThree.map((a) => a.id);
    expect(ids).toContain('avoid_wood_coal_heating');
    expect(ids).toContain('swap_biomass_cooking_to_lpg_induction');
    expect(ids).toContain('do_family_safe_indoor_play');
  });
});
