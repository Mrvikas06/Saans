/**
 * Cited exposure, emission, and cost constants used by the deterministic Impact Engine.
 * Sources:
 *  - US EPA Exposure Factors Handbook (2011): Inhalation rates by age & activity
 *  - US EPA Guide to Air Cleaners (EPA 402-F-08-004) & DIY Air Cleaner Studies (2023)
 *  - WHO Indoor Air Quality Guidelines: Household Fuel Combustion (2014)
 *  - CEA India CO2 Baseline Database v19 (0.716 kg CO2/kWh grid intensity)
 *  - CPCB / ARAI / IPCC Mobile & Household Combustion Emission Factors
 */

export const INHALATION_M3_PER_HOUR = {
  adultResting: 0.54,
  childResting: 0.38,
  elderlyResting: 0.48,
  lightCommute: 0.85,
  vigorousExercise: 1.9,
} as const;

export const HOME_INFILTRATION_FACTOR = {
  apartment: 0.65,
  independent_house: 0.72,
  semi_open: 0.85,
  ground_floor_roadside: 0.82,
} as const;

export const EXPOSURE_MULTIPLIERS = {
  hepaPurifierResidual: 0.22, // 78% reduction in sealed room at 4-5 ACH (EPA)
  diyBoxFanResidual: 0.48, // 52% reduction (EPA DIY MERV-13 studies)
  sealGapsWetMopResidual: 0.82, // 18% reduction from draft sealing + wet cleaning
  fittedN95Residual: 0.2, // 80% real-world protection factor (95% filter media w/ fit margin)
  roadsideTwoWheelerFactor: 1.8, // 1.8x ambient PM2.5 in open traffic micro-environment
  autoRickshawFactor: 1.6,
  carCabinFactor: 0.85,
  metroCabinFactor: 0.38,
  biomassCookingSpikeUgM3: 240, // Daily indoor excess PM2.5 during solid-fuel cooking
  angithiHeatingSpikeUgM3: 320, // Daily indoor excess PM2.5 during solid-fuel brazier heating
  incenseAndFryingSpikeUgM3: 35, // Excess indoor PM2.5 from agarbatti / coils / unvented frying
} as const;

export const TRANSPORT_FACTORS = {
  car: {
    speedKmh: 24,
    co2eGramsPerKm: 171,
    pmMgPerKm: 18,
    costInrPerKm: 9.5,
  },
  two_wheeler: {
    speedKmh: 26,
    co2eGramsPerKm: 42,
    pmMgPerKm: 11,
    costInrPerKm: 2.8,
  },
  auto_rickshaw: {
    speedKmh: 22,
    co2eGramsPerKm: 78,
    pmMgPerKm: 8,
    costInrPerKm: 12,
  },
  metro_bus: {
    speedKmh: 30,
    co2eGramsPerKm: 28,
    pmMgPerKm: 1.2,
    costInrPerKm: 2.5,
  },
} as const;

export const FUEL_AND_DEVICE_FACTORS = {
  indiaGridCo2eGramsPerKwh: 716, // CEA v19
  electricityInrPerKwh: 7,
  biomassCookingDay: {
    co2eGrams: 6200,
    pmMg: 18000,
    costInr: 36,
    prepMinutes: 35,
  },
  lpgOrInductionCookingDay: {
    co2eGrams: 1350,
    pmMg: 140,
    costInr: 24,
    prepMinutes: 10,
  },
  woodCoalHeatingEvening: {
    co2eGrams: 5400,
    pmMg: 14000,
    costInr: 45,
  },
  noBurnElectricOrLayeringEvening: {
    co2eGrams: 1720, // Mix of thermal layering + 2.4 kWh thermostat-controlled oil heater
    pmMg: 0, // Zero indoor particulate combustion
    costInr: 17,
  },
  hepaOperatingDay: {
    kwhPerDay: 0.72,
    amortizedFilterInrPerDay: 12,
  },
  diyBoxFanDay: {
    kwhPerDay: 0.9,
    amortizedFilterInrPerDay: 4,
  },
} as const;
