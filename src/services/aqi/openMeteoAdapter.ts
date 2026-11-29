import { z } from 'zod';
import { computeCpcbAqi } from '../../domain/aqi';
import { resolveGrapStage } from '../../domain/grap';
import type {
  AqiSnapshot,
  CoarseLocation,
  HourlyForecastPoint,
  InversionRisk,
  PollutantReadings,
  Season,
} from '../../domain/schemas';

const openMeteoAqResponseSchema = z.object({
  current: z
    .object({
      pm2_5: z.number().nullable().optional(),
      pm10: z.number().nullable().optional(),
      nitrogen_dioxide: z.number().nullable().optional(),
      sulphur_dioxide: z.number().nullable().optional(),
      carbon_monoxide: z.number().nullable().optional(),
      ozone: z.number().nullable().optional(),
    })
    .optional(),
  hourly: z.object({
    time: z.array(z.string()),
    pm2_5: z.array(z.number().nullable()),
    pm10: z.array(z.number().nullable()),
    nitrogen_dioxide: z.array(z.number().nullable()).optional(),
    ozone: z.array(z.number().nullable()).optional(),
  }),
});

const openMeteoWeatherResponseSchema = z.object({
  current: z
    .object({
      temperature_2m: z.number().nullable().optional(),
      relative_humidity_2m: z.number().nullable().optional(),
      wind_speed_10m: z.number().nullable().optional(),
    })
    .optional(),
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: z.array(z.number().nullable()),
    wind_speed_10m: z.array(z.number().nullable()),
  }),
});

export function inferSeason(date: Date, tempC: number): Season {
  const month = date.getUTCMonth() + 1;
  if (month === 11 || month === 12 || month === 1 || (month === 2 && tempC <= 20)) {
    return 'winter_smog';
  }
  if (month === 10) return 'post_monsoon';
  if (month >= 6 && month <= 9) return 'monsoon';
  return 'summer';
}

export function inferInversionRisk(
  windSpeedKmh: number,
  tempC: number,
  hourUtc?: number
): InversionRisk {
  if (
    windSpeedKmh < 6 &&
    (tempC <= 18 || (hourUtc !== undefined && (hourUtc <= 4 || hourUtc >= 14)))
  ) {
    return 'high';
  }
  if (windSpeedKmh < 10) return 'moderate';
  return 'low';
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export async function fetchOpenMeteoSnapshot(
  location: CoarseLocation,
  options: { fetchFn?: FetchLike; timeoutMs?: number; now?: Date } = {}
): Promise<AqiSnapshot> {
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? 6000;
  const now = options.now ?? new Date();

  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${location.lat}&longitude=${location.lon}` +
    `&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
    `&hourly=pm10,pm2_5,nitrogen_dioxide,ozone&forecast_days=2&timezone=auto`;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${location.lat}&longitude=${location.lon}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m` +
    `&hourly=temperature_2m,wind_speed_10m&forecast_days=2&timezone=auto`;

  const signal = AbortSignal.timeout(timeoutMs);
  const [aqRes, wxRes] = await Promise.all([
    fetchFn(aqUrl, { signal, headers: { Accept: 'application/json' } }),
    fetchFn(weatherUrl, { signal, headers: { Accept: 'application/json' } }),
  ]);

  if (!aqRes.ok || !wxRes.ok) {
    throw new Error(`Open-Meteo HTTP error: aq=${aqRes.status}, wx=${wxRes.status}`);
  }

  const [aqJson, wxJson] = await Promise.all([aqRes.json(), wxRes.json()]);
  const aq = openMeteoAqResponseSchema.parse(aqJson);
  const wx = openMeteoWeatherResponseSchema.parse(wxJson);

  const pollutants: PollutantReadings = {
    pm25: Math.max(0, aq.current?.pm2_5 ?? aq.hourly.pm2_5[0] ?? 0),
    pm10: Math.max(0, aq.current?.pm10 ?? aq.hourly.pm10[0] ?? 0),
    no2: Math.max(0, aq.current?.nitrogen_dioxide ?? aq.hourly.nitrogen_dioxide?.[0] ?? 0),
    so2: Math.max(0, aq.current?.sulphur_dioxide ?? 0),
    // Open-Meteo CO is in ug/m3; CPCB CO sub-index expects mg/m3.
    co: Math.max(0, (aq.current?.carbon_monoxide ?? 0) / 1000),
    o3: Math.max(0, aq.current?.ozone ?? aq.hourly.ozone?.[0] ?? 0),
  };

  const cpcb = computeCpcbAqi(pollutants);
  const tempC = wx.current?.temperature_2m ?? wx.hourly.temperature_2m[0] ?? 15;
  const humidityPct = Math.min(100, Math.max(0, wx.current?.relative_humidity_2m ?? 65));
  const windSpeedKmh = Math.max(0, wx.current?.wind_speed_10m ?? wx.hourly.wind_speed_10m[0] ?? 5);

  const hourly: HourlyForecastPoint[] = [];
  const limit = Math.min(24, aq.hourly.time.length, wx.hourly.time.length);
  for (let i = 0; i < limit; i++) {
    const timeIso = aq.hourly.time[i]!;
    const hPm25 = Math.max(0, aq.hourly.pm2_5[i] ?? pollutants.pm25);
    const hPm10 = Math.max(0, aq.hourly.pm10[i] ?? pollutants.pm10);
    const hNo2 = Math.max(0, aq.hourly.nitrogen_dioxide?.[i] ?? pollutants.no2);
    const hO3 = Math.max(0, aq.hourly.ozone?.[i] ?? pollutants.o3);
    const hWind = Math.max(0, wx.hourly.wind_speed_10m[i] ?? windSpeedKmh);
    const hTemp = wx.hourly.temperature_2m[i] ?? tempC;

    const hCpcb = computeCpcbAqi({
      pm25: hPm25,
      pm10: hPm10,
      no2: hNo2,
      so2: pollutants.so2,
      co: pollutants.co,
      o3: hO3,
    });

    hourly.push({
      timeIso,
      pm25: Math.round(hPm25 * 10) / 10,
      pm10: Math.round(hPm10 * 10) / 10,
      aqi: hCpcb.aqi,
      windSpeedKmh: Math.round(hWind * 10) / 10,
      tempC: Math.round(hTemp * 10) / 10,
      boundaryLayerRisk: inferInversionRisk(hWind, hTemp),
    });
  }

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
    hourly,
    grapStage: resolveGrapStage(cpcb.aqi),
    fetchedAtIso: now.toISOString(),
    provider: 'open-meteo',
    isStale: false,
    isEstimated: false,
  };
}
