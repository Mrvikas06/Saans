import { findNearestCityPreset } from '../../data/cities';
import { computeCpcbAqi } from '../../domain/aqi';
import type { AppEnv } from '../../domain/env';
import { resolveGrapStage } from '../../domain/grap';
import {
  roundCoarseCoord,
  type AqiSnapshot,
  type CoarseLocation,
  type HourlyForecastPoint,
  type PollutantReadings,
} from '../../domain/schemas';
import { InFlightDeduper, TtlCache } from '../cache';
import {
  fetchOpenMeteoSnapshot,
  inferInversionRisk,
  inferSeason,
  type FetchLike,
} from './openMeteoAdapter';
import { fetchWaqiSnapshot } from './waqiAdapter';

export interface AqiServiceDeps {
  env: Pick<AppEnv, 'aqiCacheTtlMs' | 'enableLiveApis' | 'waqiApiToken'>;
  fetchFn?: FetchLike;
  nowFn?: () => Date;
}

export class AqiService {
  private readonly cache: TtlCache<AqiSnapshot>;
  private readonly deduper = new InFlightDeduper();

  constructor(private readonly deps: AqiServiceDeps) {
    this.cache = new TtlCache<AqiSnapshot>(deps.env.aqiCacheTtlMs, 300, () =>
      (deps.nowFn ? deps.nowFn() : new Date()).getTime()
    );
  }

  private cacheKey(location: CoarseLocation): string {
    return `${roundCoarseCoord(location.lat)},${roundCoarseCoord(location.lon)}`;
  }

  buildBaselineEstimate(location: CoarseLocation, reason: string): AqiSnapshot {
    const now = this.deps.nowFn ? this.deps.nowFn() : new Date();
    const preset = findNearestCityPreset(location.lat, location.lon);
    const pollutants: PollutantReadings = {
      pm25: preset.winterBaselinePm25,
      pm10: preset.winterBaselinePm10,
      no2: 52,
      so2: 14,
      co: 1.5,
      o3: 32,
    };
    const cpcb = computeCpcbAqi(pollutants);
    const diurnal = [
      1.15, 1.18, 1.2, 1.22, 1.25, 1.25, 1.2, 1.12, 1.0, 0.9, 0.8, 0.72, 0.65, 0.64, 0.68, 0.76,
      0.88, 1.0, 1.1, 1.15, 1.18, 1.16, 1.15, 1.14,
    ];
    const hourly: HourlyForecastPoint[] = diurnal.map((factor, idx) => {
      const dt = new Date(now.getTime() + idx * 3600_000);
      const pm25 = Math.round(preset.winterBaselinePm25 * factor);
      const pm10 = Math.round(preset.winterBaselinePm10 * factor);
      const wind = dt.getHours() >= 12 && dt.getHours() <= 16 ? 8.5 : preset.typicalWindKmh;
      const temp =
        dt.getHours() >= 12 && dt.getHours() <= 16 ? preset.typicalTempC + 5 : preset.typicalTempC;
      const hCpcb = computeCpcbAqi({ ...pollutants, pm25, pm10 });
      return {
        timeIso: dt.toISOString(),
        pm25,
        pm10,
        aqi: hCpcb.aqi,
        windSpeedKmh: wind,
        tempC: temp,
        boundaryLayerRisk: inferInversionRisk(wind, temp),
      };
    });

    return {
      location: {
        ...location,
        lat: roundCoarseCoord(location.lat),
        lon: roundCoarseCoord(location.lon),
      },
      aqi: cpcb.aqi,
      category: cpcb.category,
      dominantPollutant: cpcb.dominantPollutant,
      pollutants,
      weather: {
        tempC: preset.typicalTempC,
        humidityPct: preset.typicalHumidityPct,
        windSpeedKmh: preset.typicalWindKmh,
        inversionRisk: inferInversionRisk(preset.typicalWindKmh, preset.typicalTempC),
        season: inferSeason(now, preset.typicalTempC),
      },
      hourly,
      grapStage: resolveGrapStage(cpcb.aqi),
      fetchedAtIso: now.toISOString(),
      provider: 'baseline-estimate',
      isStale: false,
      isEstimated: true,
      staleReason: reason,
    };
  }

  async getSnapshot(rawLocation: CoarseLocation): Promise<AqiSnapshot> {
    const location: CoarseLocation = {
      ...rawLocation,
      lat: roundCoarseCoord(rawLocation.lat),
      lon: roundCoarseCoord(rawLocation.lon),
    };
    const key = this.cacheKey(location);

    const fresh = this.cache.get(key);
    if (fresh) {
      return fresh;
    }

    return this.deduper.run(key, async () => {
      const now = this.deps.nowFn ? this.deps.nowFn() : new Date();
      if (this.deps.env.enableLiveApis) {
        try {
          const live = await fetchOpenMeteoSnapshot(location, {
            fetchFn: this.deps.fetchFn,
            now,
          });
          this.cache.set(key, live);
          return live;
        } catch {
          if (this.deps.env.waqiApiToken) {
            try {
              const waqi = await fetchWaqiSnapshot(location, this.deps.env.waqiApiToken, {
                fetchFn: this.deps.fetchFn,
                now,
              });
              this.cache.set(key, waqi);
              return waqi;
            } catch {
              // Fall through to stale cache or seasonal baseline estimate.
            }
          }
        }
      }

      const stale = this.cache.getWithStale(key);
      if (stale) {
        const ageMins = Math.max(1, Math.round(stale.ageMs / 60_000));
        return {
          ...stale.value,
          provider: 'stale-cache',
          isStale: true,
          staleReason: `Live AQI unavailable; showing cached reading from ${ageMins} min ago.`,
        };
      }

      return this.buildBaselineEstimate(
        location,
        this.deps.env.enableLiveApis
          ? 'Live AQI providers unreachable; showing seasonal winter baseline estimate for nearest ward.'
          : 'Live AQI disabled; showing seasonal winter baseline estimate for nearest ward.'
      );
    });
  }
}
