import { z } from 'zod';

export function roundCoarseCoord(coord: number): number {
  return Math.round(coord * 100) / 100;
}

export const LanguageSchema = z.enum(['en', 'hi']);
export type Language = z.infer<typeof LanguageSchema>;

export const SeasonSchema = z.enum(['winter_smog', 'post_monsoon', 'summer', 'monsoon']);
export type Season = z.infer<typeof SeasonSchema>;

export const CommuteModeSchema = z.enum([
  'car',
  'two_wheeler',
  'auto_rickshaw',
  'metro_bus',
  'walk_cycle',
  'work_from_home',
]);
export type CommuteMode = z.infer<typeof CommuteModeSchema>;

export const HomeTypeSchema = z.enum([
  'apartment',
  'independent_house',
  'semi_open',
  'ground_floor_roadside',
]);
export type HomeType = z.infer<typeof HomeTypeSchema>;

export const PurifierStatusSchema = z.enum(['hepa_purifier', 'diy_box_fan', 'none']);
export type PurifierStatus = z.infer<typeof PurifierStatusSchema>;

export const CookingFuelSchema = z.enum(['lpg', 'electric_induction', 'biomass_wood', 'mixed']);
export type CookingFuel = z.infer<typeof CookingFuelSchema>;

export const HeatingModeSchema = z.enum([
  'none',
  'electric_oil_heater',
  'wood_coal_brazier',
  'heat_pump',
]);
export type HeatingMode = z.infer<typeof HeatingModeSchema>;

export const BudgetTierSchema = z.enum(['tight', 'moderate', 'flexible']);
export type BudgetTier = z.infer<typeof BudgetTierSchema>;

export const CoarseLocationSchema = z.object({
  cityId: z.string().trim().min(1).max(64).optional(),
  cityName: z.string().trim().min(1).max(100),
  wardName: z.string().trim().max(100).optional(),
  lat: z.number().min(-90).max(90).transform(roundCoarseCoord),
  lon: z.number().min(-180).max(180).transform(roundCoarseCoord),
  countryCode: z.string().trim().min(2).max(4).default('IN'),
});
export type CoarseLocation = z.infer<typeof CoarseLocationSchema>;

export const HouseholdMembersSchema = z
  .object({
    adults: z.number().int().min(0).max(20).default(2),
    children: z.number().int().min(0).max(15).default(0),
    elderly: z.number().int().min(0).max(15).default(0),
    hasRespiratorySensitive: z.boolean().default(false),
  })
  .refine((m) => m.adults + m.children + m.elderly >= 1, {
    message: 'At least one household member is required',
  });
export type HouseholdMembers = z.infer<typeof HouseholdMembersSchema>;

export const HouseholdProfileSchema = z.object({
  language: LanguageSchema.default('en'),
  location: CoarseLocationSchema,
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: 'Explicit privacy consent is required',
  }),
  members: HouseholdMembersSchema,
  commuteMode: CommuteModeSchema.default('metro_bus'),
  commuteMinutesOneWay: z.number().int().min(0).max(240).default(30),
  homeType: HomeTypeSchema.default('apartment'),
  purifierStatus: PurifierStatusSchema.default('none'),
  cookingFuel: CookingFuelSchema.default('lpg'),
  heatingMode: HeatingModeSchema.default('none'),
  budgetTier: BudgetTierSchema.default('moderate'),
  outdoorExerciseMinutes: z.number().int().min(0).max(240).default(30),
});
export type HouseholdProfile = z.infer<typeof HouseholdProfileSchema>;

export const PollutantKeySchema = z.enum(['pm25', 'pm10', 'no2', 'so2', 'co', 'o3']);
export type PollutantKey = z.infer<typeof PollutantKeySchema>;

export const PollutantReadingsSchema = z.object({
  pm25: z.number().min(0).max(2000),
  pm10: z.number().min(0).max(3000),
  no2: z.number().min(0).max(2000),
  so2: z.number().min(0).max(2000),
  co: z.number().min(0).max(100),
  o3: z.number().min(0).max(1000),
});
export type PollutantReadings = z.infer<typeof PollutantReadingsSchema>;

export const InversionRiskSchema = z.enum(['low', 'moderate', 'high']);
export type InversionRisk = z.infer<typeof InversionRiskSchema>;

export const HourlyForecastPointSchema = z.object({
  timeIso: z.string(),
  pm25: z.number().min(0).max(2000),
  pm10: z.number().min(0).max(3000),
  aqi: z.number().int().min(0).max(500),
  windSpeedKmh: z.number().min(0).max(200),
  tempC: z.number().min(-40).max(60),
  boundaryLayerRisk: InversionRiskSchema,
});
export type HourlyForecastPoint = z.infer<typeof HourlyForecastPointSchema>;

export const WeatherDataSchema = z.object({
  tempC: z.number().min(-40).max(60),
  humidityPct: z.number().min(0).max(100),
  windSpeedKmh: z.number().min(0).max(200),
  inversionRisk: InversionRiskSchema,
  season: SeasonSchema,
});
export type WeatherData = z.infer<typeof WeatherDataSchema>;

export const AqiCategoryIdSchema = z.enum([
  'good',
  'satisfactory',
  'moderate',
  'poor',
  'very_poor',
  'severe',
]);
export type AqiCategoryId = z.infer<typeof AqiCategoryIdSchema>;

export const GrapStageSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
]);
export type GrapStage = z.infer<typeof GrapStageSchema>;

export const AqiProviderSchema = z.enum(['open-meteo', 'waqi', 'baseline-estimate', 'stale-cache']);
export type AqiProvider = z.infer<typeof AqiProviderSchema>;

export const AqiSnapshotSchema = z.object({
  location: CoarseLocationSchema,
  aqi: z.number().int().min(0).max(500),
  category: AqiCategoryIdSchema,
  dominantPollutant: PollutantKeySchema,
  pollutants: PollutantReadingsSchema,
  weather: WeatherDataSchema,
  hourly: z.array(HourlyForecastPointSchema).max(48),
  grapStage: GrapStageSchema,
  fetchedAtIso: z.string(),
  provider: AqiProviderSchema,
  isStale: z.boolean(),
  isEstimated: z.boolean(),
  staleReason: z.string().optional(),
});
export type AqiSnapshot = z.infer<typeof AqiSnapshotSchema>;

export const ActionSlotSchema = z.enum(['do', 'avoid', 'swap']);
export type ActionSlot = z.infer<typeof ActionSlotSchema>;

export const ActionCategorySchema = z.enum(['routine', 'indoor', 'alternative', 'safety']);
export type ActionCategory = z.infer<typeof ActionCategorySchema>;

export const CitationRefSchema = z.object({
  chunkId: z.string().min(1),
  sourceName: z.string().min(1),
  section: z.string().min(1),
  url: z.string().url(),
});
export type CitationRef = z.infer<typeof CitationRefSchema>;

export const ImpactNumbersSchema = z.object({
  exposureReductionPct: z.number().min(0).max(100),
  pm25AvoidedUg: z.number().min(0),
  co2eAvoidedGrams: z.number().min(0),
  pmEmittedAvoidedMg: z.number().min(0),
  costDeltaInr: z.number(),
  timeDeltaMinutes: z.number(),
  isEstimated: z.literal(true),
  formulaId: z.string().min(1),
  assumptions: z.array(z.string()).min(1),
});
export type ImpactNumbers = z.infer<typeof ImpactNumbersSchema>;

export const PlanActionSchema = z.object({
  id: z.string().min(1),
  slot: ActionSlotSchema,
  category: ActionCategorySchema,
  title: z.string().min(3).max(140),
  summary: z.string().min(10).max(400),
  whyAdvice: z.string().min(10).max(600),
  impact: ImpactNumbersSchema,
  citations: z.array(CitationRefSchema).min(1),
  priorityScore: z.number().min(0).max(100),
});
export type PlanAction = z.infer<typeof PlanActionSchema>;

export const VentilationWindowSchema = z.object({
  startIso: z.string(),
  endIso: z.string(),
  minAqi: z.number().int().min(0).max(500),
  maxPm25: z.number().min(0),
  recommendation: z.enum(['open_briefly', 'cross_ventilate', 'keep_sealed']),
  reason: z.string().min(5),
});
export type VentilationWindow = z.infer<typeof VentilationWindowSchema>;

export const RoomTipSchema = z.object({
  room: z.enum(['bedroom', 'kitchen', 'living', 'kids_study']),
  title: z.string().min(3).max(120),
  tip: z.string().min(10).max(400),
});
export type RoomTip = z.infer<typeof RoomTipSchema>;

export const FamilyAdvisorySchema = z.object({
  active: z.boolean(),
  headline: z.string().min(5),
  groupTips: z.array(
    z.object({
      group: z.string().min(2),
      advice: z.string().min(5),
    })
  ),
  whenToSeeDoctor: z.array(z.string().min(5)).min(1),
  disclaimer: z.string().min(10),
});
export type FamilyAdvisory = z.infer<typeof FamilyAdvisorySchema>;

export const DailyPlanSchema = z.object({
  generatedAtIso: z.string(),
  language: LanguageSchema,
  mode: z.enum(['llm', 'template-fallback']),
  modelUsed: z.string().min(1),
  familySafetyActive: z.boolean(),
  actions: z.array(PlanActionSchema).length(3),
  roomTips: z.array(RoomTipSchema).min(3).max(4),
  ventilationWindows: z.array(VentilationWindowSchema).min(1),
  familyAdvisory: FamilyAdvisorySchema,
  disclaimer: z.string().min(10),
});
export type DailyPlan = z.infer<typeof DailyPlanSchema>;

export const PlanRequestSchema = z.object({
  profile: HouseholdProfileSchema,
  aqiSnapshot: AqiSnapshotSchema.optional(),
});
export type PlanRequest = z.infer<typeof PlanRequestSchema>;

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(1000),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatRequestSchema = z.object({
  query: z.string().trim().min(1).max(600),
  language: LanguageSchema.default('en'),
  profile: HouseholdProfileSchema.optional(),
  aqiSnapshot: AqiSnapshotSchema.optional(),
  history: z.array(ChatMessageSchema).max(6).default([]),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const ChatResponseSchema = z.object({
  answer: z.string().min(1),
  citations: z.array(CitationRefSchema),
  uncertain: z.boolean(),
  guardrailTriggered: z.enum([
    'none',
    'emergency_escalation',
    'medical_boundary',
    'off_topic_refusal',
    'prompt_injection_blocked',
    'unsupported_query',
  ]),
  mode: z.enum(['llm', 'template-fallback', 'guardrail']),
  modelUsed: z.string(),
  disclaimer: z.string().optional(),
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;

export const SmogDiaryEntrySchema = z.object({
  id: z.string().min(1),
  dateIso: z.string(),
  actionId: z.string().min(1),
  actionTitle: z.string().min(1),
  slot: ActionSlotSchema,
  exposureReductionPct: z.number().min(0).max(100),
  pm25AvoidedUg: z.number().min(0),
  co2eAvoidedGrams: z.number().min(0),
  pmEmittedAvoidedMg: z.number().min(0),
  costDeltaInr: z.number(),
});
export type SmogDiaryEntry = z.infer<typeof SmogDiaryEntrySchema>;
