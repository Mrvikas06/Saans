# Saans UI — Clear Dawn Design System

Calm, trust-first React 19 + Tailwind v4 UI following **Clear Dawn** (light), **Night Haze** (dark), and **Black OLED** (`black`) themes.

## Structure

- `tokens/clearDawn.ts`: Palette, CPCB AQI tint/text/stripe tokens, and Phosphor glyph mapping.
- `styles/index.css`: CSS custom properties (including semantic warning/danger tokens and `data-theme="black"`), `@custom-variant dark`, concentric radii (`24px`/`16px`/`14px`), frosted-glass nav (`prefers-reduced-transparency` fallback), `6s` breathing ring (`prefers-reduced-motion` disabled), and `100%–200%` text scaling.
- `components/Icons.tsx`: Exclusively `@phosphor-icons/react` direct icon imports + custom `<SaansLogo />` emblem + `<HazeSkylineVector />` decorative skyline (<2 KB).
- `components/Primitives.tsx`: `ActionVerbChip`, `SegmentedAqiGauge`, `SheetModal` (Escape + focus restore), and `TodaySkeleton`.
- `components/`: Lazy-loaded route screens (`LandingView`, `OnboardingWizard`, `TodayView`, `IndoorCoachView`, `ChatView`, `FamilySafetyView`, `CommunityView`, `SourcesView`, `MeView`, `AppShell`).
- `i18n/`: Full English (`en.ts`) and Hindi (`hi.ts`) dictionaries with automated key-parity tests.
- `storage/offlineCache.ts`: Local-only Zod-validated profile, cached AQI/plan, staleness formatting, 7-day Smog Diary aggregator, and one-tap data deletion.

## Self-Hosted Fonts & Performance

- Variable Latin fonts (`Bricolage Grotesque Variable`, `Figtree Variable`) and subset Devanagari (`Noto Sans Devanagari`) are self-hosted via `@fontsource` so zero third-party font links exist under strict CSP (`font-src 'self'`).
- Initial entry bundle stays under `150 KB` gzipped via `React.lazy` route splitting and async `LazyMotion` (`domAnimation`).
