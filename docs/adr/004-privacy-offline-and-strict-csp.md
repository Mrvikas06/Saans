# ADR 004: Privacy-by-Design Local Persistence, Offline Resilience, and Strict CSP

## Status

Accepted

## Context

Families sharing sensitive household profiles (presence of children, elderly, asthma sensitivity, location) deserve strict privacy without mandatory sign-ups or cloud tracking, while still enjoying instant offline resilience on patchy mobile networks.

## Decision

- **Minimal Coarse Data**: `roundCoarseCoord` in `src/domain/schemas.ts` rounds coordinates to 2 decimal places (~1.1 km ward level) on both client onboarding and `/api/aqi`. Explicit consent (`consentAccepted === true`) is enforced via Zod before saving or requesting personalized plans.
- **Local-Only Persistence**: Household profile, cached AQI + daily plan, and 7-day Smog Diary live exclusively in browser `localStorage` (`src/ui/storage/offlineCache.ts`), paired with a single-click `"Delete my data"` action (`deleteAllLocalData`). Server logs record only anonymized token/latency metrics and SHA-256 hashed actor keys—no raw IPs or user prompts.
- **Offline Tolerance**: `public/sw.js` caches the static app shell while `offlineCache.ts` surfaces the last valid AQI reading and daily plan with explicit age banners (`formatStalenessLabel`) when offline.
- **Strict CSP without `unsafe-inline`**: We chose Vite + React + Hono (`src/api/middleware/security.ts`) over SSR frameworks that inject inline hydration scripts, and eliminated inline `style={{...}}` attributes across all React views (using CSS data-attributes for AQI badges, text scaling, and SVG attributes for charts). This enables `"script-src 'self'; style-src 'self'"` with zero `'unsafe-inline'` or `'unsafe-eval'`.

## Consequences

- Initial client JS stays ~118 KB gzipped with lazy-loaded route chunks (0.7–2.5 KB each), supporting fast loads on low-end mobile devices and strict browser CSP enforcement.
