# ADR 005 — PWA Offline Strategy and Service Worker Design

**Date:** 2026-11-29
**Status:** Accepted
**Deciders:** Engineering, Product

---

## Context

Saans targets families in North Indian urban areas during winter smog season. During GRAP Stage III–IV events, network connectivity is unreliable (users often walk indoors or move between mobile data zones). Families need their last-known AQI and 3-action plan to remain readable even when the backend is unreachable.

Additionally, Saans is a Progressive Web App (PWA): it should install to the home screen, appear in the app switcher, and load from cache when the user opens it on a low-signal commute.

---

## Decision

### 1. App Shell Cache Strategy (Cache-First for Static Assets)

The Service Worker (`public/sw.js`) pre-caches the app shell on `install`:

- `index.html` (SPA entry point)
- `manifest.webmanifest`
- `favicon.svg`

All Vite-emitted assets (`/assets/**`) are content-hash-named, so they never expire and are served cache-first with `Cache-Control: public, max-age=31536000, immutable` from the Hono server. This eliminates flicker on repeat visits.

### 2. API Responses — Network-First, Stale Fallback in localStorage

We deliberately **do not** cache `/api/plan` or `/api/aqi` responses in the Service Worker. Instead:

- `App.tsx` calls `saveCachedPlanBundle()` after every successful fetch, writing `aqi`, `plan`, and `savedAtIso` to `localStorage`.
- On network failure, `loadCachedPlanBundle()` returns the last good data, and the UI displays a yellow `⏱ Stale data — X hours ago` banner.
- `TodayView` renders a `isStale` or `isOffline` badge so users always know the freshness of their data.

**Why localStorage instead of Cache API for API responses?** The plan contains personalised household data. Using the Cache API would make it visible to the Service Worker scope and potentially other pages on the same origin. `localStorage` is scoped to the page and invisible to the SW, reducing the blast radius of any future SW misconfiguration.

### 3. Staleness Thresholds

| Age of cached data | UI indicator                                                             |
| ------------------ | ------------------------------------------------------------------------ |
| < 10 min           | None (fresh)                                                             |
| 10 min – 2 h       | Blue `Refreshing…` spinner on manual refresh                             |
| 2 h – 12 h         | Yellow `⏱ Stale — Xh ago` banner                                         |
| > 12 h             | Orange `⚠ Very stale — Xh ago. Data may not reflect current conditions.` |
| Offline + no cache | Error card with retry button                                             |

Thresholds are defined in `src/ui/storage/offlineCache.ts` and rendered by `AppShell.tsx`.

### 4. Service Worker Versioning

The SW uses a named cache: `saans-shell-v2`. On `activate`, old caches (e.g. `saans-shell-v1`) are deleted. Version bumping is manual at build time — a CI script could automate this in a future iteration.

The SW does **not** intercept API requests. This avoids complexity around streaming SSE responses (the chat route uses `text/event-stream` which Service Workers handle poorly across browsers) and prevents stale AI responses from being served.

### 5. PWA Manifest

`manifest.webmanifest` declares:

- `display: standalone` — full-screen app feel
- `theme_color: #0E6B63` (Saans teal-700)
- `background_color: #F7F5F0` (haze-50)
- Icon set: 192 × 512 PNG + SVG favicon (Safari, Chrome, Android)
- `start_url: /`

---

## Consequences

**Positive:**

- App shell loads instantly from cache on second visit, even offline.
- Last-known AQI plan always available during network outages.
- No stale AI recommendations served from SW cache.
- SSE chat streaming unaffected by SW interception.

**Negative:**

- API responses are not cached by the SW, so the first load always requires a network round-trip.
- `localStorage` has a 5–10 MB quota; the plan bundle is well under 50 KB so this is not a concern.
- Manual SW version bumping requires discipline; a future ADR should cover automated cache busting.

---

## Alternatives Considered

| Option                                    | Rejected reason                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Cache API for API responses               | Personalised data exposure in SW scope; SSE streaming incompatibility                                               |
| Workbox                                   | Adds ~40 KB to the SW bundle for minimal benefit given the simple two-tier strategy; can adopt later                |
| Background Sync for offline plan requests | Increases SW complexity; plan TTL is short (10 min) so queuing offline requests would yield stale data on reconnect |
