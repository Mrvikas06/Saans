# ADR 002: Multi-Provider Server-Side AQI Adapter with Caching and Explicit Fallback

## Status

Accepted

## Context

Client browsers must never hold upstream API tokens or call third-party AQI/weather APIs directly (CORS limits, token exposure, redundant traffic). At the same time, public air quality feeds experience rate limits, timeouts, or temporary station outages during severe winter smog episodes.

## Decision

All AQI and weather lookups execute exclusively server-side behind `/api/aqi` and `/api/plan` via `src/services/aqi/aqiService.ts`:

1. **Primary live feed**: `openMeteoAdapter.ts` fetches Open-Meteo Air Quality + Forecast APIs (requires no secret key, returns hourly PM2.5/PM10/NO2/SO2/CO/O3 + wind/temp/humidity) and converts concentrations into official CPCB NAQI categories (`src/domain/aqi.ts`) and CAQM GRAP stages (`src/domain/grap.ts`).
2. **Secondary live fallback**: `waqiAdapter.ts` queries WAQI geo-feed when `WAQI_API_TOKEN` is configured.
3. **Graceful stale & baseline degradation**: When all live providers fail, `AqiService` serves expired entries from `TtlCache` marked `provider: 'stale-cache', isStale: true`, or falls back to a nearest-ward winter baseline (`src/data/cities.ts`) marked `provider: 'baseline-estimate', isEstimated: true`.
4. **Efficiency**: `TtlCache` (10-minute default TTL) and `InFlightDeduper` (`src/services/cache.ts`) deduplicate simultaneous requests for the same coarse 2-decimal ward coordinate.

## Consequences

- Fake or baseline readings are never mislabeled as live data (`isStale` and `isEstimated` drive explicit UI banners).
- Zero API credentials ever reach the client bundle.
