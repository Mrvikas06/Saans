import { describe, expect, it } from 'vitest';
import { calculatePurifierCadr } from '../../src/domain/cadrCalculator';
import { computeActionImpact } from '../../src/domain/impactEngine';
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
  purifierStatus: 'hepa_purifier',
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

describe('impactEngine and CADR calculator', () => {
  it('calculates EPA ACH-based CADR for a 4m x 3.5m x 3m bedroom in Very Poor smog', () => {
    // volume = 4 * 3.5 * 3 = 42 m3, ACH = 5 -> CADR = 210 m3/h (~124 CFM)
    const res = calculatePurifierCadr({
      lengthMeters: 4,
      widthMeters: 3.5,
      ceilingMeters: 3,
      outdoorAqi: 340,
    });
    expect(res.areaSqM).toBe(14);
    expect(res.volumeM3).toBe(42);
    expect(res.recommendedAch).toBe(5);
    expect(res.requiredCadrM3h).toBe(210);
    expect(res.requiredCadrCfm).toBe(124);
    expect(res.diyBoxFansNeeded).toBe(1);
    expect(res.filterChangeMonths).toBe(4);
  });

  it('produces schema-validated ImpactNumbers labeled as estimated with full assumptions', () => {
    const impact = computeActionImpact('do_run_hepa_purifier_bedroom', profile, snap);
    expect(impact.isEstimated).toBe(true);
    expect(impact.exposureReductionPct).toBeGreaterThan(20);
    expect(impact.pm25AvoidedUg).toBeGreaterThan(100);
    expect(impact.costDeltaInr).toBe(17);
    expect(impact.assumptions.length).toBeGreaterThanOrEqual(3);
  });
});
