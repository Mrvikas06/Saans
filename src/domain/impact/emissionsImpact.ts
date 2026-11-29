import { FUEL_AND_DEVICE_FACTORS, TRANSPORT_FACTORS } from '../../data/emissionFactors';
import type { ActionId } from '../rules/types';
import type { CommuteMode, HouseholdProfile } from '../schemas';

export interface EmissionsCostCalculation {
  co2eAvoidedGrams: number;
  pmEmittedAvoidedMg: number;
  costDeltaInr: number;
  timeDeltaMinutes: number;
  assumptions: string[];
}

function getTransportProfile(mode: CommuteMode) {
  switch (mode) {
    case 'car':
      return TRANSPORT_FACTORS.car;
    case 'two_wheeler':
      return TRANSPORT_FACTORS.two_wheeler;
    case 'auto_rickshaw':
      return TRANSPORT_FACTORS.auto_rickshaw;
    case 'metro_bus':
    case 'walk_cycle':
    case 'work_from_home':
      return TRANSPORT_FACTORS.metro_bus;
  }
}

export function estimateRoundTripKm(profile: HouseholdProfile): number {
  if (profile.commuteMode === 'work_from_home' || profile.commuteMinutesOneWay <= 0) {
    return 0;
  }
  const speed =
    profile.commuteMode === 'walk_cycle' ? 8 : getTransportProfile(profile.commuteMode).speedKmh;
  return Math.round(((profile.commuteMinutesOneWay * 2) / 60) * speed * 10) / 10;
}

export function computeEmissionsAndCostImpact(
  actionId: ActionId,
  profile: HouseholdProfile
): EmissionsCostCalculation {
  const roundTripKm = estimateRoundTripKm(profile);

  switch (actionId) {
    case 'swap_commute_to_metro_carpool': {
      const cur = getTransportProfile(profile.commuteMode);
      const metro = TRANSPORT_FACTORS.metro_bus;
      const co2e = Math.max(
        0,
        Math.round(roundTripKm * (cur.co2eGramsPerKm - metro.co2eGramsPerKm))
      );
      const pmMg = Math.max(0, Math.round(roundTripKm * (cur.pmMgPerKm - metro.pmMgPerKm)));
      const costDelta = Math.round(roundTripKm * (metro.costInrPerKm - cur.costInrPerKm));
      const directMins = profile.commuteMinutesOneWay * 2;
      const metroMins = Math.round((roundTripKm / metro.speedKmh) * 60 + 10);
      return {
        co2eAvoidedGrams: co2e,
        pmEmittedAvoidedMg: pmMg,
        costDeltaInr: costDelta,
        timeDeltaMinutes: metroMins - directMins,
        assumptions: [
          `Estimated ${roundTripKm} km/day round-trip commute comparing ${profile.commuteMode} vs metro/bus (${metro.co2eGramsPerKm} g CO2e/pkm) + 10 min transfer walk.`,
        ],
      };
    }

    case 'do_shift_wfh_grap_severe': {
      const cur = getTransportProfile(profile.commuteMode);
      const homeDeskKwh = 0.4;
      const homeDeskCo2e = Math.round(
        homeDeskKwh * FUEL_AND_DEVICE_FACTORS.indiaGridCo2eGramsPerKwh
      );
      const homeDeskInr = Math.round(homeDeskKwh * FUEL_AND_DEVICE_FACTORS.electricityInrPerKwh);
      const avoidedCo2 =
        profile.commuteMode === 'walk_cycle'
          ? 0
          : Math.max(0, Math.round(roundTripKm * cur.co2eGramsPerKm - homeDeskCo2e));
      const avoidedPm =
        profile.commuteMode === 'walk_cycle' ? 0 : Math.round(roundTripKm * cur.pmMgPerKm);
      const costSaved =
        profile.commuteMode === 'walk_cycle'
          ? homeDeskInr
          : Math.round(homeDeskInr - roundTripKm * cur.costInrPerKm);
      return {
        co2eAvoidedGrams: avoidedCo2,
        pmEmittedAvoidedMg: avoidedPm,
        costDeltaInr: costSaved,
        timeDeltaMinutes: -(profile.commuteMinutesOneWay * 2),
        assumptions: [
          `Eliminates ${roundTripKm} km road travel minus 0.4 kWh home laptop power (CEA grid factor 716 g CO2/kWh).`,
        ],
      };
    }

    case 'swap_biomass_cooking_to_lpg_induction': {
      const share = profile.cookingFuel === 'mixed' ? 0.5 : 1.0;
      const bio = FUEL_AND_DEVICE_FACTORS.biomassCookingDay;
      const clean = FUEL_AND_DEVICE_FACTORS.lpgOrInductionCookingDay;
      return {
        co2eAvoidedGrams: Math.round((bio.co2eGrams - clean.co2eGrams) * share),
        pmEmittedAvoidedMg: Math.round((bio.pmMg - clean.pmMg) * share),
        costDeltaInr: Math.round((clean.costInr - bio.costInr) * share),
        timeDeltaMinutes: Math.round((clean.prepMinutes - bio.prepMinutes) * share),
        assumptions: [
          `Compares daily biomass stove (~4 kg wood/day) vs clean LPG/induction cooking (IPCC/WHO combustion factors).`,
        ],
      };
    }

    case 'avoid_wood_coal_heating': {
      const solid = FUEL_AND_DEVICE_FACTORS.woodCoalHeatingEvening;
      const safe = FUEL_AND_DEVICE_FACTORS.noBurnElectricOrLayeringEvening;
      return {
        co2eAvoidedGrams: solid.co2eGrams - safe.co2eGrams,
        pmEmittedAvoidedMg: solid.pmMg - safe.pmMg,
        costDeltaInr: safe.costInr - solid.costInr,
        timeDeltaMinutes: -15,
        assumptions: [
          `Replaces 3 kg/evening solid-fuel brazier with warm layering + thermostat electric heater (2.4 kWh @ CEA 716 g CO2/kWh).`,
        ],
      };
    }

    case 'do_run_hepa_purifier_bedroom': {
      const op = FUEL_AND_DEVICE_FACTORS.hepaOperatingDay;
      const elecInr = op.kwhPerDay * FUEL_AND_DEVICE_FACTORS.electricityInrPerKwh;
      return {
        co2eAvoidedGrams: 0,
        pmEmittedAvoidedMg: 0,
        costDeltaInr: Math.round(elecInr + op.amortizedFilterInrPerDay),
        timeDeltaMinutes: 1,
        assumptions: [
          `Operating cost includes 0.72 kWh/day (45W x 16h @ Rs 7/kWh) + Rs 12/day amortized HEPA filter replacement.`,
        ],
      };
    }

    case 'do_build_diy_box_fan': {
      const diy = FUEL_AND_DEVICE_FACTORS.diyBoxFanDay;
      const elecInr = diy.kwhPerDay * FUEL_AND_DEVICE_FACTORS.electricityInrPerKwh;
      return {
        co2eAvoidedGrams: 0,
        pmEmittedAvoidedMg: 0,
        costDeltaInr: Math.round(elecInr + diy.amortizedFilterInrPerDay),
        timeDeltaMinutes: profile.purifierStatus === 'diy_box_fan' ? 1 : 15,
        assumptions: [
          `Includes 0.90 kWh/day fan power + Rs 4/day amortized MERV-13 filter cost (~15 min initial assembly).`,
        ],
      };
    }

    case 'do_fitted_n95_outdoors':
      return {
        co2eAvoidedGrams: 0,
        pmEmittedAvoidedMg: 0,
        costDeltaInr: 16,
        timeDeltaMinutes: 1,
        assumptions: [`Assumes one Rs 80 N95/FFP2 respirator reused cleanly over 5 commute days.`],
      };

    case 'avoid_indoor_smoke_incense':
      return {
        co2eAvoidedGrams: 45,
        pmEmittedAvoidedMg: 120,
        costDeltaInr: -10,
        timeDeltaMinutes: 0,
        assumptions: [
          `Avoids 1 incense stick + mosquito coil/day combustion (~120 mg PM, Rs 10/day saved).`,
        ],
      };

    case 'do_seal_gaps_wet_mop':
      return {
        co2eAvoidedGrams: 0,
        pmEmittedAvoidedMg: 0,
        costDeltaInr: 0,
        timeDeltaMinutes: 5,
        assumptions: [`Uses existing damp mop and door draft cloth; adds ~5 min vs dry sweeping.`],
      };

    case 'avoid_morning_outdoor_exercise':
    case 'do_family_safe_indoor_play':
      return {
        co2eAvoidedGrams: 0,
        pmEmittedAvoidedMg: 0,
        costDeltaInr: 0,
        timeDeltaMinutes: 0,
        assumptions: [`Timing/location shift of existing daily routine; zero added cost.`],
      };

    case 'swap_errands_to_clean_window':
      return {
        co2eAvoidedGrams: 180,
        pmEmittedAvoidedMg: 25,
        costDeltaInr: 0,
        timeDeltaMinutes: -5,
        assumptions: [
          `Batching errands into one afternoon trip cuts cold-start idling by ~1 km/day.`,
        ],
      };
  }
}
