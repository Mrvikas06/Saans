import { z } from 'zod';
import { computeCpcbAqi } from '../../domain/aqi';
import { resolveGrapStage } from '../../domain/grap';
import type {
  AqiSnapshot,
  CoarseLocation,
  HourlyForecastPoint,
  PollutantReadings,
} from '../../domain/schemas';
import { inferInversionRisk, inferSeason, type FetchLike } from './openMeteoAdapter';

const waqiValSchema = z.object({ v: z.number() }).optional();

const waqiResponseSchema = z.object({
  status: z.string(),
  data: z
    .object({
      aqi: z.number().optional(),
      iaqi: z
        .object({
          pm25: waqiValSchema,
          pm10: waqiValSchema,
          no2: waqiValSchema,
          so2: waqiValSchema,
          co: waqiValSchema,
          o3: waqiValSchema,
          t: waqiValSchema,
          h: waqiValSchema,
          w: waqiValSchema,
        })
        .optional(),
    })
    .optional(),
});

function buildSynthesizedHourly(
  basePm25: number,
  basePm10: number,
  baseTemp: number,
  baseWind: number,
  now: Date
): HourlyForecastPoint[] {
  const points: HourlyForecastPoint[] = [];
  // Diurnal curve based on typical boundary-layer mixing (lower PM in afternoon 12-16h).
  const factors = [
    1.12, 1.15, 1.18, 1.2, 1.22, 1.24, 1.25, 1.18, 1.05, 0.92, 0.82, 0.74, 0.68, 0.66, 0.68, 0.75,
    0.85, 0.98, 1.08, 1.14, 1.16, 1.15, 1.13, 1.12,
  ];
  for (let i = 0; i < 24; i++) {
    const dt = new Date(now.getTime() + i * 3600_000);
    const h = dt.getHours();
    const factor = factors[h] ?? 1;
    const pm25 = Math.max(5, Math.round(basePm25 * factor));
    const pm10 = Math.max(10, Math.round(basePm10 * factor));
    const wind = h >= 11 && h <= 16 ? Math.max(baseWind, 8.5) : baseWind;
    const temp = h >= 11 && h <= 16 ? baseTemp + 5 : baseTemp;
    const cpcb = computeCpcbAqi({
      pm25,
      pm10,
      no2: 45,
      so2: 12,
      co: 1.2,
      o3: 35,
    });
    points.push({
      timeIso: dt.toISOString(),
      pm25,
      pm10,
      aqi: cpcb.aqi,
      windSpeedKmh: Math.round(wind * 10) / 10,
      tempC: Math.round(temp * 10) / 10,
      boundaryLayerRisk: inferInversionRisk(wind, temp),
    });
  }
  return points;
}

export async function fetchWaqiSnapshot(
  location: CoarseLocation,
  token: string,
  options: { fetchFn?: FetchLike; timeoutMs?: number; now?: Date } = {}
): Promise<AqiSnapshot> {
  if (!token) {
    throw new Error('WAQI token is not configured');
  }
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? 6000;
  const now = options.now ?? new Date();

  const url = `https://api.waqi.info/feed/geo:${location.lat};${location.lon}/?token=${encodeURIComponent(token)}`;
  const res = await fetchFn(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`WAQI HTTP error: ${res.status}`);
  }

  const parsed = waqiResponseSchema.parse(await res.json());
  if (parsed.status !== 'ok' || !parsed.data) {
    throw new Error(`WAQI returned status=${parsed.status}`);
  }

  const iaqi = parsed.data.iaqi ?? {};
  // WAQI iaqi.pm25.v is US-AQI sub-index on many stations; treat safely as approximate concentration proxy if raw missing.
  const pm25 = Math.max(0, iaqi.pm25?.v ?? (parsed.data.aqi ? parsed.data.aqi * 0.45 : 85));
  const pm10 = Math.max(0, iaqi.pm10?.v ?? pm25 * 1.65);

  const pollutants: PollutantReadings = {
    pm25: Math.round(pm25 * 10) / 10,
    pm10: Math.round(pm10 * 10) / 10,
    no2: Math.max(0, iaqi.no2?.v ?? 42),
    so2: Math.max(0, iaqi.so2?.v ?? 14),
    co: Math.max(0, (iaqi.co?.v ?? 10) / 10),
    o3: Math.max(0, iaqi.o3?.v ?? 35),
  };

  const cpcb = computeCpcbAqi(pollutants);
  const tempC = iaqi.t?.v ?? 15;
  const humidityPct = Math.min(100, Math.max(0, iaqi.h?.v ?? 68));
  const windSpeedKmh = Math.max(0, (iaqi.w?.v ?? 1.4) * 3.6);

  return {
    location,
    aqi: cpcb.aqi,
    category: cpcb.category,
    dominantPollutant: cpcb.dominantPollutant,
    pollutants,
    weather: {
      tempC: Math.round(tempC * 10) / 10,
      humidityPct: Math.round(humidityPct),
      windSpeedKmh: Math.round(windSpeedKmh * 10) / 10,
      inversionRisk: inferInversionRisk(windSpeedKmh, tempC),
      season: inferSeason(now, tempC),
    },
    hourly: buildSynthesizedHourly(pm25, pm10, tempC, windSpeedKmh, now),
    grapStage: resolveGrapStage(cpcb.aqi),
    fetchedAtIso: now.toISOString(),
    provider: 'waqi',
    isStale: false,
    isEstimated: true,
    staleReason: 'WAQI hourly trend estimated from current station reading.',
  };
}
