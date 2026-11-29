import {
  EXPOSURE_MULTIPLIERS,
  HOME_INFILTRATION_FACTOR,
  INHALATION_M3_PER_HOUR,
} from '../../data/emissionFactors';
import type { ActionId } from '../rules/types';
import type { AqiSnapshot, CommuteMode, HouseholdProfile } from '../schemas';

export interface ExposureCalculation {
  baselineDailyUg: number;
  avoidedUg: number;
  exposureReductionPct: number;
  formulaId: string;
  assumptions: string[];
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function getCommuteExposureFactor(mode: CommuteMode): number {
  switch (mode) {
    case 'two_wheeler':
      return EXPOSURE_MULTIPLIERS.roadsideTwoWheelerFactor;
    case 'auto_rickshaw':
      return EXPOSURE_MULTIPLIERS.autoRickshawFactor;
    case 'car':
      return EXPOSURE_MULTIPLIERS.carCabinFactor;
    case 'metro_bus':
      return EXPOSURE_MULTIPLIERS.metroCabinFactor;
    case 'walk_cycle':
      return 1.25;
    case 'work_from_home':
      return 0;
  }
}

export function getWeightedRestingRate(profile: HouseholdProfile): number {
  const { adults, children, elderly } = profile.members;
  const total = Math.max(1, adults + children + elderly);
  const sum =
    adults * INHALATION_M3_PER_HOUR.adultResting +
    children * INHALATION_M3_PER_HOUR.childResting +
    elderly * INHALATION_M3_PER_HOUR.elderlyResting;
  return sum / total;
}

export function computeBaselineDailyExposureUg(
  profile: HouseholdProfile,
  ambientPm25: number
): {
  totalUg: number;
  indoorConcentrationUgM3: number;
  restingRateM3h: number;
  commuteHours: number;
  exerciseHours: number;
  indoorHours: number;
  commuteDoseUg: number;
  exerciseDoseUg: number;
  indoorDoseUg: number;
} {
  const safeAmbient = Math.max(5, ambientPm25);
  const restingRateM3h = getWeightedRestingRate(profile);
  const commuteHours =
    profile.commuteMode === 'work_from_home' ? 0 : (profile.commuteMinutesOneWay * 2) / 60;
  const exerciseHours = profile.outdoorExerciseMinutes / 60;
  const indoorHours = Math.max(10, 24 - commuteHours - exerciseHours);

  const infiltration = HOME_INFILTRATION_FACTOR[profile.homeType];
  const indoorConcentrationUgM3 = safeAmbient * infiltration;

  const commuteFactor = getCommuteExposureFactor(profile.commuteMode);
  const commuteDoseUg =
    commuteHours * INHALATION_M3_PER_HOUR.lightCommute * safeAmbient * commuteFactor;
  const exerciseDoseUg = exerciseHours * INHALATION_M3_PER_HOUR.vigorousExercise * safeAmbient;

  let indoorSourceExcessUg = 0;
  if (profile.cookingFuel === 'biomass_wood') {
    indoorSourceExcessUg += 2.5 * EXPOSURE_MULTIPLIERS.biomassCookingSpikeUgM3 * restingRateM3h;
  } else if (profile.cookingFuel === 'mixed') {
    indoorSourceExcessUg += 1.25 * EXPOSURE_MULTIPLIERS.biomassCookingSpikeUgM3 * restingRateM3h;
  }
  if (profile.heatingMode === 'wood_coal_brazier') {
    indoorSourceExcessUg += 4.0 * EXPOSURE_MULTIPLIERS.angithiHeatingSpikeUgM3 * restingRateM3h;
  }

  const indoorDoseUg =
    indoorHours * restingRateM3h * indoorConcentrationUgM3 + indoorSourceExcessUg;
  const totalUg = Math.max(1, indoorDoseUg + commuteDoseUg + exerciseDoseUg);

  return {
    totalUg,
    indoorConcentrationUgM3,
    restingRateM3h,
    commuteHours,
    exerciseHours,
    indoorHours,
    commuteDoseUg,
    exerciseDoseUg,
    indoorDoseUg,
  };
}

export function computeExposureImpact(
  actionId: ActionId,
  profile: HouseholdProfile,
  snapshot: AqiSnapshot
): ExposureCalculation {
  const ambientPm25 = Math.max(5, snapshot.pollutants.pm25);
  const base = computeBaselineDailyExposureUg(profile, ambientPm25);
  let avoidedUg = 0;
  let formulaId = `exp_${actionId}_v1`;
  const assumptions: string[] = [
    `Estimated using ambient PM2.5=${round1(ambientPm25)} ug/m3 and resting inhalation=${round1(base.restingRateM3h)} m3/h (EPA Exposure Factors Handbook).`,
  ];

  switch (actionId) {
    case 'swap_biomass_cooking_to_lpg_induction': {
      const hours = profile.cookingFuel === 'biomass_wood' ? 2.5 : 1.25;
      avoidedUg = hours * EXPOSURE_MULTIPLIERS.biomassCookingSpikeUgM3 * base.restingRateM3h;
      assumptions.push(
        `Assumes solid-fuel indoor cooking adds ${EXPOSURE_MULTIPLIERS.biomassCookingSpikeUgM3} ug/m3 for ${hours}h/day (WHO Fuel Combustion Guidelines).`
      );
      break;
    }
    case 'avoid_wood_coal_heating': {
      avoidedUg = 4.0 * EXPOSURE_MULTIPLIERS.angithiHeatingSpikeUgM3 * base.restingRateM3h;
      assumptions.push(
        `Assumes indoor coal/wood brazier adds ${EXPOSURE_MULTIPLIERS.angithiHeatingSpikeUgM3} ug/m3 over 4h/evening (WHO).`
      );
      break;
    }
    case 'swap_commute_to_metro_carpool': {
      const curFactor = getCommuteExposureFactor(profile.commuteMode);
      const targetFactor = EXPOSURE_MULTIPLIERS.metroCabinFactor;
      const deltaFactor = Math.max(0.1, curFactor - targetFactor);
      avoidedUg =
        base.commuteHours * INHALATION_M3_PER_HOUR.lightCommute * ambientPm25 * deltaFactor;
      assumptions.push(
        `Commute ${round1(base.commuteHours * 60)} min/day at 0.85 m3/h; cabin factor drops from ${curFactor}x to ${targetFactor}x ambient.`
      );
      break;
    }
    case 'do_shift_wfh_grap_severe': {
      const indoorReplacement =
        base.commuteHours * base.restingRateM3h * base.indoorConcentrationUgM3;
      avoidedUg = Math.max(0, base.commuteDoseUg - indoorReplacement);
      assumptions.push(
        `Eliminates ${round1(base.commuteHours * 60)} min/day commute dose, replaced by indoor resting concentration (${round1(base.indoorConcentrationUgM3)} ug/m3).`
      );
      break;
    }
    case 'avoid_morning_outdoor_exercise': {
      const effectiveHours = Math.max(0.25, base.exerciseHours);
      const severeIndoorMove = snapshot.aqi > 300;
      const newDose = severeIndoorMove
        ? effectiveHours * (base.restingRateM3h * 2.2) * base.indoorConcentrationUgM3
        : effectiveHours * INHALATION_M3_PER_HOUR.vigorousExercise * (ambientPm25 * 0.68);
      const morningDose =
        effectiveHours * INHALATION_M3_PER_HOUR.vigorousExercise * (ambientPm25 * 1.15);
      avoidedUg = Math.max(0, morningDose - newDose);
      assumptions.push(
        severeIndoorMove
          ? `Moves ${Math.round(effectiveHours * 60)} min workout indoors at ${round1(base.indoorConcentrationUgM3)} ug/m3 instead of morning peak.`
          : `Shifts ${Math.round(effectiveHours * 60)} min workout from 1.15x morning inversion to 0.68x afternoon mixing window.`
      );
      break;
    }
    case 'do_fitted_n95_outdoors': {
      const outdoorDose = base.commuteDoseUg + base.exerciseDoseUg;
      const fallbackOutdoor = 0.5 * INHALATION_M3_PER_HOUR.lightCommute * ambientPm25;
      const targetOutdoor = outdoorDose > 0 ? outdoorDose : fallbackOutdoor;
      avoidedUg = targetOutdoor * (1 - EXPOSURE_MULTIPLIERS.fittedN95Residual);
      assumptions.push(
        `Assumes 80% real-world PM2.5 filtration for fit-checked N95/FFP2 respirator during outdoor travel.`
      );
      break;
    }
    case 'do_run_hepa_purifier_bedroom': {
      const sleepAndEveningHours = Math.min(12, base.indoorHours * 0.6);
      avoidedUg =
        sleepAndEveningHours *
        base.restingRateM3h *
        base.indoorConcentrationUgM3 *
        (1 - EXPOSURE_MULTIPLIERS.hepaPurifierResidual);
      assumptions.push(
        `Assumes 78% PM2.5 reduction in closed clean-air bedroom over ${round1(sleepAndEveningHours)}h/day at 4-5 ACH (US EPA).`
      );
      break;
    }
    case 'do_build_diy_box_fan': {
      const roomHours = Math.min(10, base.indoorHours * 0.5);
      avoidedUg =
        roomHours *
        base.restingRateM3h *
        base.indoorConcentrationUgM3 *
        (1 - EXPOSURE_MULTIPLIERS.diyBoxFanResidual);
      assumptions.push(
        `Assumes 52% indoor PM2.5 reduction over ${round1(roomHours)}h/day using a sealed MERV-13 DIY box-fan filter (US EPA DIY research).`
      );
      break;
    }
    case 'do_seal_gaps_wet_mop': {
      avoidedUg =
        base.indoorHours *
        base.restingRateM3h *
        base.indoorConcentrationUgM3 *
        (1 - EXPOSURE_MULTIPLIERS.sealGapsWetMopResidual);
      assumptions.push(
        `Assumes 18% lower indoor PM2.5 infiltration and dust resuspension across ${round1(base.indoorHours)}h indoors.`
      );
      break;
    }
    case 'avoid_indoor_smoke_incense': {
      avoidedUg = 3.0 * EXPOSURE_MULTIPLIERS.incenseAndFryingSpikeUgM3 * base.restingRateM3h;
      assumptions.push(
        `Avoids ~${EXPOSURE_MULTIPLIERS.incenseAndFryingSpikeUgM3} ug/m3 indoor excess for 3h/day from incense, coils, or unvented frying.`
      );
      break;
    }
    case 'do_family_safe_indoor_play': {
      const outdoorPeak = 1.5 * 1.15 * ambientPm25 * 1.1;
      const indoorCalm = 1.5 * base.restingRateM3h * base.indoorConcentrationUgM3;
      avoidedUg = Math.max(0, outdoorPeak - indoorCalm);
      assumptions.push(
        `Replaces 90 min active outdoor exposure (1.15 m3/h) with calm indoor play at ${round1(base.indoorConcentrationUgM3)} ug/m3.`
      );
      break;
    }
    case 'swap_errands_to_clean_window': {
      const peakErrand = 0.75 * INHALATION_M3_PER_HOUR.lightCommute * (ambientPm25 * 1.18);
      const afternoonErrand = 0.75 * INHALATION_M3_PER_HOUR.lightCommute * (ambientPm25 * 0.68);
      avoidedUg = Math.max(0, peakErrand - afternoonErrand);
      formulaId = 'exp_swap_errands_clean_window_v1';
      assumptions.push(
        `Shifts 45 min of daily errands from morning/evening peak (1.18x) to afternoon dip (0.68x).`
      );
      break;
    }
  }

  const boundedAvoided = Math.min(base.totalUg * 0.95, Math.max(0, avoidedUg));
  const pct = Math.min(95, Math.max(0, (boundedAvoided / base.totalUg) * 100));

  return {
    baselineDailyUg: Math.round(base.totalUg),
    avoidedUg: Math.round(boundedAvoided),
    exposureReductionPct: round1(pct),
    formulaId,
    assumptions,
  };
}
