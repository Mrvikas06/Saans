import { computeEmissionsAndCostImpact } from './impact/emissionsImpact';
import { computeExposureImpact } from './impact/exposureImpact';
import type { ActionId } from './rules/types';
import {
  ImpactNumbersSchema,
  type AqiSnapshot,
  type HouseholdProfile,
  type ImpactNumbers,
} from './schemas';

export function computeActionImpact(
  actionId: ActionId,
  profile: HouseholdProfile,
  snapshot: AqiSnapshot
): ImpactNumbers {
  const exposure = computeExposureImpact(actionId, profile, snapshot);
  const emissions = computeEmissionsAndCostImpact(actionId, profile);

  return ImpactNumbersSchema.parse({
    exposureReductionPct: exposure.exposureReductionPct,
    pm25AvoidedUg: exposure.avoidedUg,
    co2eAvoidedGrams: emissions.co2eAvoidedGrams,
    pmEmittedAvoidedMg: emissions.pmEmittedAvoidedMg,
    costDeltaInr: emissions.costDeltaInr,
    timeDeltaMinutes: emissions.timeDeltaMinutes,
    isEstimated: true,
    formulaId: exposure.formulaId,
    assumptions: [...exposure.assumptions, ...emissions.assumptions],
  });
}
