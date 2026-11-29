# ADR 001: Deterministic Impact Engine Separate from LLM Generation

## Status

Accepted

## Context

Families facing winter smog need concrete, trustworthy comparisons across daily choices—for example, switching from an open two-wheeler to metro rail, stopping indoor biomass cooking, or running a HEPA/DIY air cleaner. Large language models frequently hallucinate percentages, emission reductions, or Rupee savings when asked to estimate quantitative impacts directly.

## Decision

All quantitative impact outputs—PM2.5 inhalation reduction (`%` and `µg/day`), emissions avoided (`g CO2e/day` and `mg PM/day`), cost deltas (`INR/day`), time deltas (`min/day`), and purifier CADR (`m³/h`, `CFM`, `ACH`)—are computed exclusively by deterministic TypeScript modules:

- `src/domain/impact/exposureImpact.ts`
- `src/domain/impact/emissionsImpact.ts`
- `src/domain/impactEngine.ts`
- `src/domain/cadrCalculator.ts`
- `src/data/emissionFactors.ts`

The LLM (`src/ai/planPipeline.ts`) receives precomputed `ImpactNumbers` strictly as read-only reference facts and only personalizes the `title`, `summary`, and `whyAdvice` prose. `src/ai/planPipeline.ts` attaches the original deterministic `ImpactNumbers` object directly to the final `PlanAction`, guaranteeing the LLM can never alter or invent any number.

## Consequences

- Every numeric output is reproducible, unit-tested against hand-calculated fixtures, and explicitly tagged `isEstimated: true` with `formulaId` and `assumptions[]`.
- Even if the LLM is unconfigured (`LLM_PROVIDER=none`) or fails, the user receives the exact same quantified metrics via `src/ai/planTemplates.ts`.
