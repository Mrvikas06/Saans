import { describe, expect, it } from 'vitest';
import {
  computeBaselineDailyExposureUg,
  computeExposureImpact,
} from '../../src/domain/impact/exposureImpact';
import type { AqiSnapshot, HouseholdProfile } from '../../src/domain/schemas';

const fixtureProfile: HouseholdProfile = {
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
  commuteMinutesOneWay: 30, // 1h/day commute
  homeType: 'apartment', // 0.65 infiltration
  purifierStatus: 'none',
  cookingFuel: 'lpg',
  heatingMode: 'none',
  budgetTier: 'moderate',
  outdoorExerciseMinutes: 30, // 0.5h/day exercise
};

const fixtureSnap: AqiSnapshot = {
  location: fixtureProfile.location,
  aqi: 350,
  category: 'very_poor',
  dominantPollutant: 'pm25',
  pollutants: { pm25: 200, pm10: 320, no2: 60, so2: 14, co: 1.5, o3: 32 },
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

describe('exposureImpact deterministic formulas', () => {
  it('matches known-value baseline inhalation fixture for Delhi apartment commuter', () => {
    // restingRate = 0.54 m3/h, indoorHours = 22.5h, indoorConc = 200*0.65 = 130 ug/m3
    // indoorDose = 22.5 * 0.54 * 130 = 1579.5 ug
    // commuteDose = 1.0 * 0.85 * 200 * 1.8 = 306 ug
    // exerciseDose = 0.5 * 1.9 * 200 = 190 ug
    // total = 2075.5 ug
    const base = computeBaselineDailyExposureUg(fixtureProfile, 200);
    expect(base.restingRateM3h).toBeCloseTo(0.54, 4);
    expect(base.indoorConcentrationUgM3).toBeCloseTo(130, 4);
    expect(base.indoorDoseUg).toBeCloseTo(1579.5, 2);
    expect(base.commuteDoseUg).toBeCloseTo(306, 2);
    expect(base.exerciseDoseUg).toBeCloseTo(190, 2);
    expect(base.totalUg).toBeCloseTo(2075.5, 2);
  });

  it('computes known-value exposure savings for swapping two-wheeler to metro', () => {
    // deltaFactor = 1.8 - 0.38 = 1.42
    // avoided = 1.0 * 0.85 * 200 * 1.42 = 241.4 -> round = 241 ug
    // pct = (241.4 / 2075.5) * 100 = 11.63 -> 11.6%
    const res = computeExposureImpact('swap_commute_to_metro_carpool', fixtureProfile, fixtureSnap);
    expect(res.avoidedUg).toBe(241);
    expect(res.exposureReductionPct).toBe(11.6);
    expect(res.assumptions.length).toBeGreaterThanOrEqual(2);
  });

  it('computes high exposure savings when eliminating indoor biomass cooking', () => {
    const biomassProfile: HouseholdProfile = { ...fixtureProfile, cookingFuel: 'biomass_wood' };
    const res = computeExposureImpact(
      'swap_biomass_cooking_to_lpg_induction',
      biomassProfile,
      fixtureSnap
    );
    // 2.5 * 240 * 0.54 = 324 ug avoided
    expect(res.avoidedUg).toBe(324);
    expect(res.exposureReductionPct).toBeGreaterThan(10);
  });

  it('computes positive bounded exposure reduction across all remaining action formulas', () => {
    const mixedProfile: HouseholdProfile = {
      ...fixtureProfile,
      members: { adults: 1, children: 1, elderly: 1, hasRespiratorySensitive: true },
      commuteMode: 'auto_rickshaw',
      cookingFuel: 'mixed',
      heatingMode: 'wood_coal_brazier',
    };

    const actionIds = [
      'avoid_wood_coal_heating',
      'do_shift_wfh_grap_severe',
      'avoid_morning_outdoor_exercise',
      'do_fitted_n95_outdoors',
      'do_run_hepa_purifier_bedroom',
      'do_build_diy_box_fan',
      'do_seal_gaps_wet_mop',
      'avoid_indoor_smoke_incense',
      'do_family_safe_indoor_play',
      'swap_errands_to_clean_window',
    ] as const;

    for (const actionId of actionIds) {
      const impact = computeExposureImpact(actionId, mixedProfile, fixtureSnap);
      expect(impact.avoidedUg).toBeGreaterThan(0);
      expect(impact.exposureReductionPct).toBeGreaterThan(0);
      expect(impact.exposureReductionPct).toBeLessThanOrEqual(95);
      expect(impact.formulaId).toContain('exp_');
    }
  });
});
