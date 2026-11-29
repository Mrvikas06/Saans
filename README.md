# Saans (साँस) — GenAI Urban Air Quality Assistant

[![CI](https://github.com/Mrvikas06/Saans/actions/workflows/ci.yml/badge.svg)](https://github.com/Mrvikas06/Saans/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/badge/coverage-92.47%25-brightgreen)](https://github.com/Mrvikas06/Saans/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-ready-blueviolet)](https://web.dev/progressive-web-apps/)

**Saans** is a calm, bilingual (English + Hindi), offline-tolerant air quality assistant built for families and communities facing severe winter smog. Every recommendation pairs **deterministic impact math** (PM2.5 inhalation avoided, CO2e/PM emissions cut, INR/time delta) with **grounded WHO, CPCB, CAQM GRAP, and US EPA explanations**.

> **Non-medical disclaimer:** Saans provides environmental exposure guidance grounded in public health guidelines (WHO, CPCB, EPA). It does **not** diagnose conditions, recommend medications or inhaler dosages, or substitute for clinical care.

---

## The Problem

During North Indian and South Asian winter thermal inversions, urban PM2.5 frequently crosses 150–350+ µg/m³ (CPCB _Poor_ to _Severe_ / GRAP Stages I–IV). Families struggle with:

- **Generic AQI numbers** without clear daily actions personalized to children, elderly relatives, commute mode, cooking fuel, or tight budgets.
- **Unquantified advice & indoor myths** (e.g., relying on houseplants for PM2.5, burning coal/wood indoors in an _angithi_, or opening windows during morning inversion peaks).
- **Unsafe AI chatbots** that invent health stats, leak unverified claims, or lack emergency boundaries.

Saans solves all four non-negotiables:

1. **Low-emission daily routines** (commute swaps, clean cooking/heating, morning vs. afternoon exercise timing)
2. **Indoor air quality coaching** (24h ventilation windows, EPA CADR/ACH room calculator, DIY MERV-13 box-fan option, wet mopping vs. dry sweeping, plants-vs-purifier fact check)
3. **Sustainable alternatives** (metro/bus/carpool, LPG/induction over biomass, no-burn heating)
4. **Quantified impact & transparent sources** (`Why this advice?` expander showing cited sources + exact deterministic formula inputs on every card)

---

## Architecture

```mermaid
flowchart LR
    UI["React 19 + Tailwind v4 UI<br/>(EN/HI, Dark, 200% Text, Offline Cache)"]
    API["Hono API Server<br/>(Strict CSP, CORS Allowlist, Rate Limit, Zod)"]
    AQI["AQI & Weather Adapter<br/>(Open-Meteo -> WAQI -> Stale Cache -> Baseline)"]
    RULES["Rule Engine<br/>(Routine + Indoor + Family Safety)"]
    IMPACT["Deterministic Impact Engine<br/>(Exposure %, CO2e/PM, INR/min, CADR)"]
    KB["Curated KB (WHO / CPCB / GRAP / EPA)<br/>+ Bilingual Retriever + Injection Sanitizer"]
    LLM["Tiered LLM Client<br/>(Small: Plan Wording | Large: Chat SSE)"]
    FALLBACK["Verified Bilingual Templates<br/>(Zero-Key & Failure Degradation)"]

    UI -->|"/api/aqi, /api/plan, /api/chat"| API
    API --> AQI
    API --> RULES
    RULES --> IMPACT
    API --> KB
    IMPACT --> LLM
    KB --> LLM
    LLM -->|"Schema & Citation Validator"| UI
    LLM -.->|"Timeout / Unconfigured / Validation Reject"| FALLBACK
    FALLBACK --> UI
```

---

## Quickstart (Single Command)

**Prerequisites:** Node.js `>= 20.0.0` and npm.

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API (Hono): `http://localhost:3000`
- Works **out of the box with zero API keys**: Open-Meteo provides live AQI + weather without a key, and if no LLM key is set (`LLM_PROVIDER=auto` with empty keys), Saans runs smoothly via verified bilingual rule templates.

### Production Build & Start

```bash
npm run build
npm start
```

### Verification Commands

| Command                        | Purpose                                                               |
| :----------------------------- | :-------------------------------------------------------------------- |
| `npm run lint`                 | ESLint (`typescript-eslint` + `jsx-a11y`)                             |
| `npm run format:check`         | Prettier check                                                        |
| `npm run typecheck`            | TypeScript strict mode (`noUncheckedIndexedAccess`, `noUnusedLocals`) |
| `npm run test:coverage`        | Unit + integration + 36-case AI eval suite with >=80% coverage gate   |
| `npm run test:eval`            | 36-case AI evaluation harness (pass rate & hallucination rate)        |
| `npm run test:e2e`             | Playwright end-to-end flow + `@axe-core/playwright` WCAG 2.2 AA audit |
| `npm audit --audit-level=high` | Dependency vulnerability audit against pinned `package-lock.json`     |

---

## Environment Variables

Copy `.env.example` to `.env` if you want to customize ports, CORS origins, or enable an LLM/WAQI provider (never commit `.env`):

| Variable                  | Default                                       | Description                                                                         |
| :------------------------ | :-------------------------------------------- | :---------------------------------------------------------------------------------- |
| `NODE_ENV`                | `development`                                 | `development \| production \| test`                                                 |
| `PORT`                    | `3000`                                        | Server port                                                                         |
| `CLIENT_ORIGIN`           | `http://localhost:5173,http://localhost:3000` | Comma-separated CORS allowlist                                                      |
| `ENABLE_LIVE_APIS`        | `true`                                        | Enables live Open-Meteo / WAQI HTTP calls (`false` forces local seasonal baselines) |
| `WAQI_API_TOKEN`          | `""`                                          | Optional server-side WAQI fallback token                                            |
| `AQI_CACHE_TTL_SECONDS`   | `600`                                         | Live AQI cache TTL (seconds)                                                        |
| `RAG_CACHE_TTL_SECONDS`   | `1800`                                        | KB retrieval cache TTL (seconds)                                                    |
| `LLM_PROVIDER`            | `auto`                                        | `auto \| none \| gemini \| openai`                                                  |
| `GEMINI_API_KEY`          | `""`                                          | Optional server-side Gemini API key                                                 |
| `OPENAI_API_KEY`          | `""`                                          | Optional server-side OpenAI-compatible API key                                      |
| `OPENAI_BASE_URL`         | `https://api.openai.com/v1`                   | Custom OpenAI-compatible endpoint base URL                                          |
| `LLM_SMALL_MODEL`         | `gemini-2.5-flash-lite` / `gpt-4o-mini`       | Routine daily plan wording model                                                    |
| `LLM_LARGE_MODEL`         | `gemini-2.5-flash` / `gpt-4o`                 | Complex grounded chat streaming model                                               |
| `LLM_TIMEOUT_MS`          | `12000`                                       | Upstream LLM timeout (ms)                                                           |
| `DAILY_USER_BUDGET_USD`   | `0.15`                                        | Per-actor daily USD token spend cap                                                 |
| `DAILY_USER_MAX_REQUESTS` | `60`                                          | Per-actor daily LLM request cap                                                     |
| `RATE_LIMIT_API_PER_MIN`  | `60`                                          | Per-IP sliding-window limit for `/api/*`                                            |
| `RATE_LIMIT_CHAT_PER_MIN` | `12`                                          | Stricter per-IP sliding-window limit for `/api/chat`                                |

---

## How Impact Engine Numbers Are Derived

All impact numbers are **deterministic estimates** (`isEstimated: true`) computed in `src/domain/impact/` and `src/domain/cadrCalculator.ts`—never invented by an LLM.

### 1. Baseline Daily PM2.5 Inhalation Dose (`µg/day`)

Using age-weighted resting inhalation rates from the **US EPA Exposure Factors Handbook (2011)** (`adult = 0.54 m³/h`, `child = 0.38 m³/h`, `elderly = 0.48 m³/h`):

$$\text{Dose}_{\text{base}} = (H_{\text{in}} \cdot R_{\text{rest}} \cdot C_{\text{amb}} \cdot F_{\text{home}}) + \text{Dose}_{\text{indoor\_fuel}} + (H_{\text{comm}} \cdot 0.85 \cdot C_{\text{amb}} \cdot F_{\text{mode}}) + (H_{\text{ex}} \cdot 1.90 \cdot C_{\text{amb}})$$

Where:

- $C_{\text{amb}}$ = ambient PM2.5 (µg/m³)
- $F_{\text{home}}$ = indoor/outdoor infiltration ratio (`apartment = 0.65`, `independent_house = 0.72`, `ground_floor_roadside = 0.82`, `semi_open = 0.85`)
- $F_{\text{mode}}$ = commuter micro-environment factor (`two_wheeler = 1.80`, `auto_rickshaw = 1.60`, `car = 0.85`, `metro_bus = 0.38`)
- Solid-fuel additions (`WHO Indoor Air Quality Guidelines, 2014`): `+240 µg/m³` for 2.5h solid-fuel cooking; `+320 µg/m³` for 4h coal/wood _angithi_ heating.

**Worked Example** (2 adults in a Delhi apartment, $C_{\text{amb}} = 200\text{ µg/m}^3$, 60 min/day two-wheeler commute, 30 min/day outdoor exercise):

- $\text{Indoor} = 22.5\text{h} \times 0.54 \times (200 \times 0.65) = 1579.5\text{ µg}$
- $\text{Commute} = 1.0\text{h} \times 0.85 \times 200 \times 1.80 = 306.0\text{ µg}$
- $\text{Exercise} = 0.5\text{h} \times 1.90 \times 200 = 190.0\text{ µg}$
- **Baseline Total** $= 2075.5\text{ µg/day}$
- **Swapping two-wheeler to Metro** drops $F_{\text{mode}}$ from `1.80` to `0.38`:
  $$\text{Avoided} = 1.0 \times 0.85 \times 200 \times (1.80 - 0.38) = \mathbf{241.4\text{ µg/day}} \quad (\mathbf{11.6\%\text{ cut}})$$

### 2. Emissions (`g CO2e`, `mg PM`) & Cost/Time Deltas (`INR`, `min`)

- **Transport**: Round-trip distance from `(2 * commuteMinutesOneWay / 60) * modeSpeedKmh` multiplied by mode emission/cost factors (`car = 171 g CO2e/km, ₹9.5/km`; `two_wheeler = 42 g/km, ₹2.8/km`; `metro_bus = 28 g/km, ₹2.5/km`).
- **Grid Electricity**: **CEA India CO2 Baseline v19** (`716 g CO2/kWh`) at `₹7/kWh`.
- **Cooking & Heating**: Compares daily biomass stove (`6,200 g CO2e`, `18,000 mg PM`) vs. LPG/induction (`1,350 g CO2e`, `140 mg PM`), and coal/wood brazier (`5,400 g CO2e`, `14,000 mg PM`) vs. warm layering + thermostat-controlled oil heater (`1,720 g CO2e`, `0 mg` indoor PM).

### 3. Purifier CADR Sizing (`src/domain/cadrCalculator.ts`)

Per **US EPA Guide to Air Cleaners**:
$$\text{CADR}_{\text{m}^3/\text{h}} = \text{Length} \times \text{Width} \times \text{Height} \times \text{ACH}_{\text{target}}$$
with $\text{ACH}_{\text{target}} = 5$ above AQI 300, $4$ for AQI 151–300, and $3$ below 150 (`CFM = CADR_m3h / 1.699`), plus DIY MERV-13 box-fan count (`~420 m³/h` each).

---

## Limitations & Scope

- **Estimates, not personal dosimeters:** Exposure reduction percentages use published population breathing rates and typical indoor infiltration ratios; real exposure varies by building tightness, mask seal, and micro-traffic plumes.
- **Seasonal baseline fallback:** If both Open-Meteo and WAQI are unreachable and no stale reading is cached, Saans displays a regional winter baseline clearly badged as an estimate—never as a live sensor reading.
- **Browser speech APIs:** Web Speech API voice input (`SpeechRecognition`) depends on browser support (Chrome/Edge); text input and TTS (`speechSynthesis`) remain available everywhere, with clear inline status when voice input is unsupported.
- **Non-medical scope:** Saans intentionally refuses medical diagnosis or prescription dosing and escalates severe respiratory symptoms to immediate emergency medical care.

---

## Project Structure

```
saans/
├── public/              # Static assets (SW, favicons, PWA manifest)
├── docs/
│   ├── adr/             # 5 Architecture Decision Records
│   ├── DEMO_SCRIPT.md   # 3-minute walkthrough script
│   └── JUDGING_MAP.md   # Criterion → code traceability map
├── scripts/             # Build helpers (dev.mjs, build-server.mjs)
├── src/
│   ├── ai/              # LLM client, RAG retriever, pipelines, validator, sanitizer
│   ├── api/             # Hono app, middleware (CSP/rate-limit), route handlers
│   ├── data/            # KB chunks (WHO/CPCB/GRAP/EPA) + emission factors + cities
│   ├── domain/          # AQI/GRAP/CADR/Impact/Rule engine + Zod schemas + env loader
│   ├── services/        # TTL cache, in-flight deduper, AQI adapters, budget tracker
│   └── ui/
│       ├── components/  # All React views + AppShell + Primitives + Icons
│       ├── hooks/       # useSpeech (voice input + TTS)
│       ├── i18n/        # EN + HI translation dicts + useTranslation hook
│       ├── storage/     # offlineCache (localStorage plan bundle + UiPrefs)
│       ├── styles/      # index.css — full Clear Dawn design system CSS vars
│       ├── tokens/      # clearDawn.ts — typed design token constants
│       ├── App.tsx      # Root component, routing, state orchestration
│       └── main.tsx     # Vite entry point
└── tests/
    ├── e2e/             # Playwright user flow + axe WCAG 2.2 AA
    ├── eval/            # 36-case AI evaluation harness
    ├── integration/     # API route tests (mocked AQI + LLM)
    └── unit/            # Domain logic, impact math, rule engine, i18n, offline cache
```

---

## Documentation Index

| Document                                                                                       | Purpose                                                           |
| :--------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| [ADR 001 — Deterministic Impact Engine](docs/adr/001-deterministic-impact-engine.md)           | Why the LLM never invents numbers; EPA/CEA formula derivations    |
| [ADR 002 — Multi-Provider AQI Fallback](docs/adr/002-multi-provider-aqi-fallback.md)           | Open-Meteo → WAQI → stale cache → seasonal baseline cascade       |
| [ADR 003 — RAG Safety and Template Fallback](docs/adr/003-rag-safety-and-template-fallback.md) | Prompt-injection defenses, KB isolation, zero-key degradation     |
| [ADR 004 — Privacy, Offline, and Strict CSP](docs/adr/004-privacy-offline-and-strict-csp.md)   | Coarse-coord rounding, localStorage-only PII, CSP `self` policy   |
| [ADR 005 — PWA Offline and Service Worker](docs/adr/005-pwa-offline-and-service-worker.md)     | Cache-first shell, localStorage plan bundle, staleness thresholds |
| [3-Minute Demo Script](docs/DEMO_SCRIPT.md)                                                    | Walkthrough for recording/live demos                              |
| [Criterion-to-Code Judging Map](docs/JUDGING_MAP.md)                                           | Requirement → exact file + line traceability                      |

---

## Deployment

### Self-Hosted (Node.js)

```bash
npm ci --omit=dev
npm run build
PORT=3000 NODE_ENV=production node dist/server/server.mjs
```

The server serves both the API (`/api/*`) and the pre-built React client from `dist/client`. No separate static hosting needed.

### Docker (single-stage)

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["node", "dist/server/server.mjs"]
```

### Environment Checklist (Production)

- [ ] Copy `.env.example` → `.env`; never commit `.env`
- [ ] Set `CLIENT_ORIGIN` to your production domain(s) (comma-separated)
- [ ] Set `NODE_ENV=production`
- [ ] Optionally set `GEMINI_API_KEY` or `OPENAI_API_KEY` for LLM-powered responses (app works without them)
- [ ] Set `WAQI_API_TOKEN` for more precise city-level AQI (open-meteo works without it)
- [ ] Set `DAILY_USER_BUDGET_USD` and `DAILY_USER_MAX_REQUESTS` appropriate for your usage
- [ ] Run `npm audit --audit-level=high` before deploying; zero high/critical vulnerabilities expected

---

## Contributing

1. **Fork** the repo and create a feature branch from `main`
2. Run `npm install` and `npm run dev` to start the local dev server
3. Write or update tests in `tests/unit/`, `tests/integration/`, or `tests/e2e/`
4. Ensure `npm run lint`, `npm run typecheck`, `npm run test:coverage`, and `npm run test:e2e` all pass
5. Open a pull request — the CI pipeline runs all checks automatically

**Code style:** TypeScript strict mode, ESLint (`typescript-eslint` + `jsx-a11y`), Prettier. Pre-commit hooks enforce formatting automatically via `simple-git-hooks` + `lint-staged`.

**Non-negotiables for all PRs:**

- No diagnosis, medication, or clinical advice — escalate to emergency services only
- No external CDN links (strict CSP `self`)
- Every new recommendation must have a cited source and deterministic impact math
- WCAG 2.2 AA accessibility on all UI changes (axe-core E2E must stay green)

---

## License

MIT © 2026 Saans Contributors
