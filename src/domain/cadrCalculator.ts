import { FUEL_AND_DEVICE_FACTORS } from '../data/emissionFactors';

export interface CadrInput {
  lengthMeters: number;
  widthMeters: number;
  ceilingMeters: number;
  outdoorAqi: number;
  targetAch?: number;
}

export interface CadrResult {
  areaSqM: number;
  areaSqFt: number;
  volumeM3: number;
  recommendedAch: number;
  requiredCadrM3h: number;
  requiredCadrCfm: number;
  estimatedWatts: number;
  estimatedDailyElectricityInr: number;
  diyBoxFansNeeded: number;
  filterChangeMonths: number;
}

export function calculatePurifierCadr(input: CadrInput): CadrResult {
  const length = Math.max(1.5, Math.min(20, input.lengthMeters));
  const width = Math.max(1.5, Math.min(20, input.widthMeters));
  const ceiling = Math.max(2.0, Math.min(6.0, input.ceilingMeters));

  const recommendedAch =
    input.targetAch ?? (input.outdoorAqi > 300 ? 5 : input.outdoorAqi > 150 ? 4 : 3);

  const areaSqM = Math.round(length * width * 10) / 10;
  const areaSqFt = Math.round(areaSqM * 10.7639);
  const volumeM3 = Math.round(areaSqM * ceiling * 10) / 10;
  const requiredCadrM3h = Math.round(volumeM3 * recommendedAch);
  const requiredCadrCfm = Math.round(requiredCadrM3h / 1.699);

  // Typical DC HEPA purifier draws ~0.12 W per m3/h CADR at high/medium setting.
  const estimatedWatts = Math.max(18, Math.round(requiredCadrM3h * 0.12));
  const dailyKwh = (estimatedWatts / 1000) * 16;
  const estimatedDailyElectricityInr = Math.max(
    2,
    Math.round(dailyKwh * FUEL_AND_DEVICE_FACTORS.electricityInrPerKwh)
  );

  // EPA DIY testing: a sealed MERV-13 box-fan filter delivers ~420 m3/h (~250 CFM) real CADR.
  const diyBoxFansNeeded = Math.max(1, Math.ceil(requiredCadrM3h / 420));
  const filterChangeMonths = input.outdoorAqi > 300 ? 4 : input.outdoorAqi > 150 ? 6 : 9;

  return {
    areaSqM,
    areaSqFt,
    volumeM3,
    recommendedAch,
    requiredCadrM3h,
    requiredCadrCfm,
    estimatedWatts,
    estimatedDailyElectricityInr,
    diyBoxFansNeeded,
    filterChangeMonths,
  };
}
