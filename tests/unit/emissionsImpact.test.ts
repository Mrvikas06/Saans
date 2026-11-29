import { describe, expect, it } from 'vitest';
import {
  computeEmissionsAndCostImpact,
  estimateRoundTripKm,
} from '../../src/domain/impact/emissionsImpact';
import type { HouseholdProfile } from '../../src/domain/schemas';

const baseProfile: HouseholdProfile = {
  language: 'en',
  location: { cityName: 'Delhi', lat: 28.65, lon: 77.32, countryCode: 'IN' },
  consentAccepted: true,
  members: { adults: 2, children: 0, elderly: 0, hasRespiratorySensitive: false },
  commuteMode: 'car',
  commuteMinutesOneWay: 30, // 1h * 24 km/h = 24.0 km/day
  homeType: 'apartment',
  purifierStatus: 'none',
  cookingFuel: 'biomass_wood',
  heatingMode: 'wood_coal_brazier',
  budgetTier: 'moderate',
  outdoorExerciseMinutes: 30,
};

describe('emissionsImpact deterministic formulas', () => {
  it('computes known-value CO2e, PM, cost, and time deltas for car-to-metro swap', () => {
    const km = estimateRoundTripKm(baseProfile);
    expect(km).toBe(24);

    // co2e = 24 * (171 - 28) = 3432 g
    // pm = 24 * (18 - 1.2) = 403.2 -> 403 mg
    // cost = 24 * (2.5 - 9.5) = -168 INR (saved Rs 168/day)
    // time = round(24/30*60 + 10) - 60 = 58 - 60 = -2 min
    const res = computeEmissionsAndCostImpact('swap_commute_to_metro_carpool', baseProfile);
    expect(res.co2eAvoidedGrams).toBe(3432);
    expect(res.pmEmittedAvoidedMg).toBe(403);
    expect(res.costDeltaInr).toBe(-168);
    expect(res.timeDeltaMinutes).toBe(-2);
  });

  it('computes biomass cooking and coal heating emission savings', () => {
    const cook = computeEmissionsAndCostImpact(
      'swap_biomass_cooking_to_lpg_induction',
      baseProfile
    );
    expect(cook.co2eAvoidedGrams).toBe(4850);
    expect(cook.pmEmittedAvoidedMg).toBe(17860);
    expect(cook.costDeltaInr).toBe(-12);
    expect(cook.timeDeltaMinutes).toBe(-25);

    const heat = computeEmissionsAndCostImpact('avoid_wood_coal_heating', baseProfile);
    expect(heat.co2eAvoidedGrams).toBe(3680);
    expect(heat.pmEmittedAvoidedMg).toBe(14000);
    expect(heat.costDeltaInr).toBe(-28);
  });

  it('reports honest zero tailpipe savings and real operating cost for indoor HEPA purifier', () => {
    const hepa = computeEmissionsAndCostImpact('do_run_hepa_purifier_bedroom', baseProfile);
    expect(hepa.co2eAvoidedGrams).toBe(0);
    expect(hepa.pmEmittedAvoidedMg).toBe(0);
    expect(hepa.costDeltaInr).toBe(17);
  });

  it('covers WFH, DIY box fan, N95, incense, wet mop, exercise, family play, and errand swaps', () => {
    const wfh = computeEmissionsAndCostImpact('do_shift_wfh_grap_severe', baseProfile);
    expect(wfh.co2eAvoidedGrams).toBeGreaterThan(3000);
    expect(wfh.timeDeltaMinutes).toBe(-60);
    expect(wfh.costDeltaInr).toBeLessThan(0);

    const diy = computeEmissionsAndCostImpact('do_build_diy_box_fan', baseProfile);
    expect(diy.costDeltaInr).toBe(10);
    expect(diy.timeDeltaMinutes).toBe(15);

    const n95 = computeEmissionsAndCostImpact('do_fitted_n95_outdoors', baseProfile);
    expect(n95.costDeltaInr).toBe(16);

    const incense = computeEmissionsAndCostImpact('avoid_indoor_smoke_incense', baseProfile);
    expect(incense.pmEmittedAvoidedMg).toBe(120);
    expect(incense.costDeltaInr).toBe(-10);

    const mop = computeEmissionsAndCostImpact('do_seal_gaps_wet_mop', baseProfile);
    expect(mop.timeDeltaMinutes).toBe(5);

    const ex = computeEmissionsAndCostImpact('avoid_morning_outdoor_exercise', baseProfile);
    expect(ex.costDeltaInr).toBe(0);

    const play = computeEmissionsAndCostImpact('do_family_safe_indoor_play', baseProfile);
    expect(play.costDeltaInr).toBe(0);

    const errands = computeEmissionsAndCostImpact('swap_errands_to_clean_window', baseProfile);
    expect(errands.co2eAvoidedGrams).toBe(180);
  });
});
