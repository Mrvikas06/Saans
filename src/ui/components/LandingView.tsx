import { useMemo, useState } from 'react';
import { m } from 'motion/react';
import { getAqiBandMeta } from '../../domain/aqi';
import { computeActionImpact } from '../../domain/impactEngine';
import type { AqiSnapshot, HouseholdProfile, Language } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import {
  AqiCategoryIcon,
  ArrowsLeftRight,
  CheckCircle,
  FirstAidKit,
  HazeSkylineVector,
  House,
  LandingBentoIcon,
  Moon,
  ShieldCheck,
  Sun,
  UsersThree,
} from './Icons';
import { SegmentedAqiGauge } from './Primitives';

interface LandingViewProps {
  dict: TranslationDict;
  language: Language;
  isDark: boolean;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onStartOnboarding: () => void;
  onOpenSources: () => void;
}

const SAMPLE_DEMO_SNAPSHOT: AqiSnapshot = {
  location: {
    cityId: 'delhi-anand-vihar',
    cityName: 'Delhi',
    wardName: 'Anand Vihar (Sample)',
    lat: 28.65,
    lon: 77.32,
    countryCode: 'IN',
  },
  aqi: 342,
  category: 'very_poor',
  dominantPollutant: 'pm25',
  pollutants: { pm25: 174, pm10: 298, no2: 58, so2: 14, co: 1.6, o3: 32 },
  weather: {
    tempC: 14,
    humidityPct: 72,
    windSpeedKmh: 4.5,
    inversionRisk: 'high',
    season: 'winter_smog',
  },
  hourly: [],
  grapStage: 2,
  fetchedAtIso: '2026-11-29T07:00:00Z',
  provider: 'baseline-estimate',
  isStale: false,
  isEstimated: true,
};

const SAMPLE_PROFILE: HouseholdProfile = {
  language: 'en',
  location: SAMPLE_DEMO_SNAPSHOT.location,
  consentAccepted: true,
  members: { adults: 2, children: 1, elderly: 1, hasRespiratorySensitive: true },
  commuteMode: 'two_wheeler',
  commuteMinutesOneWay: 30,
  homeType: 'apartment',
  purifierStatus: 'none',
  cookingFuel: 'biomass_wood',
  heatingMode: 'none',
  budgetTier: 'moderate',
  outdoorExerciseMinutes: 30,
};

export function LandingView({
  dict,
  language,
  isDark,
  onChangeLanguage,
  onToggleTheme,
  onStartOnboarding,
  onOpenSources,
}: LandingViewProps) {
  const [swapMode, setSwapMode] = useState<'commute' | 'cooking'>('commute');

  const demoImpact = useMemo(() => {
    const actionId =
      swapMode === 'commute'
        ? 'swap_commute_to_metro_carpool'
        : 'swap_biomass_cooking_to_lpg_induction';
    return computeActionImpact(actionId, SAMPLE_PROFILE, SAMPLE_DEMO_SNAPSHOT);
  }, [swapMode]);

  const demoBand = getAqiBandMeta(SAMPLE_DEMO_SNAPSHOT.category);
  const demoBandLabel = language === 'hi' ? demoBand.labelHi : demoBand.labelEn;

  return (
    <div className="min-h-screen pb-24 sm:pb-12">
      <a href="#landing-main" className="skip-link">
        {dict.skipToContent}
      </a>

      <header className="saans-glass-nav sticky top-0 z-30 border-b border-[var(--saans-border)]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]">
              <ShieldCheck size={20} weight="regular" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight">{dict.appName}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeLanguage(language === 'en' ? 'hi' : 'en')}
              className="saans-control min-h-[44px] border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 text-sm font-semibold"
            >
              {language === 'en' ? 'Language: हिंदी' : 'भाषा: English'}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? dict.header.themeLight : dict.header.themeDark}
              className="saans-control inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--saans-border)] bg-[var(--saans-surface)]"
            >
              {isDark ? (
                <Sun size={20} weight="regular" aria-hidden="true" />
              ) : (
                <Moon size={20} weight="regular" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onStartOnboarding}
              className="saans-control hidden min-h-[44px] bg-[var(--saans-accent)] px-4 text-sm font-semibold text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)] sm:inline-flex sm:items-center"
            >
              {dict.landing.startCta}
            </button>
          </div>
        </div>
      </header>

      <main id="landing-main" className="mx-auto max-w-[1200px] space-y-20 px-4 pt-8 sm:pt-14">
        {/* Hero 7/5 Split */}
        <section
          aria-labelledby="landing-hero-title"
          className="grid items-center gap-8 lg:grid-cols-12"
        >
          <div className="space-y-5 lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full bg-[var(--saans-teal-100)] px-3.5 py-1 text-xs font-semibold text-[var(--saans-accent)]">
              <CheckCircle size={16} weight="regular" aria-hidden="true" />
              {dict.landing.sampleCityBadge}
            </p>
            <h1
              id="landing-hero-title"
              className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl"
            >
              {dict.landing.heroHeadline}
            </h1>
            <p className="max-w-xl text-base text-[var(--saans-text-secondary)] sm:text-lg">
              {dict.landing.heroSubcopy}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onStartOnboarding}
                className="saans-control min-h-[48px] bg-[var(--saans-accent)] px-6 py-3 text-base font-semibold text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)]"
              >
                {dict.landing.startCta}
              </button>
              <span className="text-sm text-[var(--saans-text-muted)]">
                {dict.landing.disclaimerLine}
              </span>
            </div>
          </div>

          <m.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="saans-card saans-haze-wash p-6 lg:col-span-5"
            data-aqi-band={SAMPLE_DEMO_SNAPSHOT.category}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--saans-text-muted)]">
              <span>{SAMPLE_DEMO_SNAPSHOT.location.wardName}</span>
              <span className="rounded-full bg-[var(--saans-saffron)] px-2.5 py-0.5 text-[var(--saans-saffron-fg)]">
                {dict.today.estimateTag}
              </span>
            </div>

            <div className="mt-5 flex flex-col items-center text-center">
              <div className="saans-breathing-ring flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 border-[var(--saans-accent)]/30 bg-[var(--saans-surface)] shadow-inner sm:h-48 sm:w-48">
                <span className="font-display text-5xl font-bold tabular-nums sm:text-6xl">
                  {SAMPLE_DEMO_SNAPSHOT.aqi}
                </span>
                <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold">
                  <AqiCategoryIcon category={SAMPLE_DEMO_SNAPSHOT.category} size={18} />
                  {demoBandLabel}
                </span>
              </div>
              <div className="mt-4 w-full">
                <SegmentedAqiGauge
                  activeCategory={SAMPLE_DEMO_SNAPSHOT.category}
                  ariaLabel={`Sample AQI ${SAMPLE_DEMO_SNAPSHOT.aqi} ${demoBandLabel}`}
                />
              </div>
              <div className="mt-4 w-full text-[var(--saans-text-muted)]">
                <HazeSkylineVector className="h-16 w-full" />
              </div>
            </div>
          </m.div>
        </section>

        {/* Honest proof strip */}
        <section aria-label="Evidence sources" className="saans-card-nested px-5 py-4 text-center">
          <p className="text-sm font-medium text-[var(--saans-text-secondary)]">
            {dict.landing.proofLine}
          </p>
        </section>

        {/* Asymmetric 3-tile Bento (8/4 + full span) */}
        <section aria-labelledby="how-works-title" className="space-y-6">
          <h2 id="how-works-title" className="text-2xl font-bold sm:text-3xl">
            {dict.landing.howItWorksTitle}
          </h2>

          <div className="grid gap-5 lg:grid-cols-12">
            <article className="saans-card p-6 lg:col-span-7">
              <LandingBentoIcon kind="home" />
              <h3 className="mt-3 text-xl font-bold">{dict.landing.bento1Title}</h3>
              <p className="mt-2 text-base text-[var(--saans-text-secondary)]">
                {dict.landing.bento1Body}
              </p>
            </article>

            <article className="saans-card p-6 lg:col-span-5">
              <LandingBentoIcon kind="actions" />
              <h3 className="mt-3 text-xl font-bold">{dict.landing.bento2Title}</h3>
              <p className="mt-2 text-base text-[var(--saans-text-secondary)]">
                {dict.landing.bento2Body}
              </p>
            </article>

            <article className="saans-card p-6 lg:col-span-12">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <LandingBentoIcon kind="impact" />
                  <h3 className="mt-3 text-xl font-bold">{dict.landing.bento3Title}</h3>
                  <p className="mt-1.5 max-w-2xl text-base text-[var(--saans-text-secondary)]">
                    {dict.landing.bento3Body}
                  </p>
                </div>
                <span className="self-start rounded-full bg-[var(--saans-saffron)] px-3.5 py-1.5 text-sm font-semibold text-[var(--saans-saffron-fg)]">
                  {dict.today.estimateTag}: EPA / WHO / CEA
                </span>
              </div>
            </article>
          </div>
        </section>

        {/* Interactive Swap Showcase */}
        <section aria-labelledby="showcase-title" className="saans-card p-6 sm:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 id="showcase-title" className="text-2xl font-bold">
                {dict.landing.showcaseTitle}
              </h2>
              <p className="mt-1 text-sm text-[var(--saans-text-secondary)]">
                {dict.landing.showcaseSub}
              </p>
            </div>

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label={dict.landing.showcaseTitle}
            >
              <button
                type="button"
                aria-pressed={swapMode === 'commute'}
                onClick={() => setSwapMode('commute')}
                className={`saans-control inline-flex min-h-[44px] items-center gap-2 px-4 text-sm font-semibold ${
                  swapMode === 'commute'
                    ? 'bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                    : 'bg-[var(--saans-surface-alt)]'
                }`}
              >
                <ArrowsLeftRight size={18} aria-hidden="true" />
                {dict.landing.showcaseToggleCommute}
              </button>

              <button
                type="button"
                aria-pressed={swapMode === 'cooking'}
                onClick={() => setSwapMode('cooking')}
                className={`saans-control inline-flex min-h-[44px] items-center gap-2 px-4 text-sm font-semibold ${
                  swapMode === 'cooking'
                    ? 'bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                    : 'bg-[var(--saans-surface-alt)]'
                }`}
              >
                <ArrowsLeftRight size={18} aria-hidden="true" />
                {dict.landing.showcaseToggleCooking}
              </button>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="saans-card-nested p-4">
              <dt className="text-sm text-[var(--saans-text-muted)]">
                {dict.today.exposureLabel} ({dict.today.estimateTag})
              </dt>
              <dd className="mt-1 font-display text-3xl font-bold tabular-nums">
                -{demoImpact.exposureReductionPct}%
              </dd>
              <dd className="text-sm text-[var(--saans-text-secondary)] tabular-nums">
                {demoImpact.pm25AvoidedUg} µg PM2.5 / {language === 'hi' ? 'दिन' : 'day'}
              </dd>
            </div>

            <div className="saans-card-nested p-4">
              <dt className="text-sm text-[var(--saans-text-muted)]">
                {dict.today.emissionsLabel}
              </dt>
              <dd className="mt-1 font-display text-3xl font-bold tabular-nums">
                {demoImpact.co2eAvoidedGrams} g
              </dd>
              <dd className="text-sm text-[var(--saans-text-secondary)] tabular-nums">
                CO2e · {demoImpact.pmEmittedAvoidedMg} mg PM
              </dd>
            </div>

            <div className="saans-card-nested p-4">
              <dt className="text-sm text-[var(--saans-text-muted)]">{dict.today.costTimeLabel}</dt>
              <dd className="mt-1 font-display text-3xl font-bold tabular-nums">
                {demoImpact.costDeltaInr <= 0
                  ? `-₹${Math.abs(demoImpact.costDeltaInr)}`
                  : `+₹${demoImpact.costDeltaInr}`}
              </dd>
              <dd className="text-sm text-[var(--saans-text-secondary)] tabular-nums">
                {demoImpact.timeDeltaMinutes} min / {language === 'hi' ? 'दिन' : 'day'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Family Safety + Indoor Coach + Community previews */}
        <section className="grid gap-6 lg:grid-cols-12">
          <article className="saans-card p-6 lg:col-span-7">
            <div className="flex items-center gap-2 text-[var(--saans-accent)]">
              <FirstAidKit size={22} weight="regular" aria-hidden="true" />
              <span className="text-sm font-semibold">{dict.nav.family}</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold">{dict.landing.familyPreviewTitle}</h2>
            <p className="mt-2 text-base text-[var(--saans-text-secondary)]">
              {dict.landing.familyPreviewBody}
            </p>
            <p className="mt-4 rounded-[16px] bg-[#F9C9C0] px-4 py-3 text-sm font-semibold text-[#8A1F13]">
              {dict.family.doctorBanner}
            </p>
          </article>

          <div className="space-y-6 lg:col-span-5">
            <article className="saans-card p-6">
              <div className="flex items-center gap-2 text-[var(--saans-accent)]">
                <House size={22} weight="regular" aria-hidden="true" />
                <span className="text-sm font-semibold">{dict.nav.indoor}</span>
              </div>
              <h3 className="mt-2 text-xl font-bold">{dict.landing.indoorPreviewTitle}</h3>
              <p className="mt-1.5 text-sm text-[var(--saans-text-secondary)]">
                {dict.landing.indoorPreviewBody}
              </p>
            </article>

            <article className="saans-card p-6">
              <div className="flex items-center gap-2 text-[var(--saans-accent)]">
                <UsersThree size={22} weight="regular" aria-hidden="true" />
                <span className="text-sm font-semibold">{dict.nav.diary}</span>
              </div>
              <h3 className="mt-2 text-xl font-bold">{dict.landing.communityPreviewTitle}</h3>
              <p className="mt-1.5 text-sm text-[var(--saans-text-secondary)]">
                {dict.landing.communityPreviewBody}
              </p>
            </article>
          </div>
        </section>

        {/* Privacy & Trust */}
        <section aria-labelledby="privacy-title" className="saans-card p-6 sm:p-8">
          <h2 id="privacy-title" className="text-2xl font-bold">
            {dict.landing.privacyTitle}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {dict.landing.privacyPoints.map((pt) => (
              <li key={pt} className="saans-card-nested p-4 text-sm">
                {pt}
              </li>
            ))}
          </ul>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--saans-border)] py-6 text-sm text-[var(--saans-text-muted)]">
          <span>
            {dict.appName} · {dict.landing.disclaimerLine}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenSources}
              className="saans-control min-h-[44px] px-3 font-semibold text-[var(--saans-accent)] underline"
            >
              {dict.landing.sourcesLinkLabel}
            </button>
            <button
              type="button"
              onClick={onStartOnboarding}
              className="saans-control min-h-[44px] bg-[var(--saans-accent)] px-4 font-semibold text-[var(--saans-accent-fg)]"
            >
              {dict.landing.startCta}
            </button>
          </div>
        </footer>
      </main>

      {/* Sticky mobile bottom CTA */}
      <div className="saans-glass-nav fixed inset-x-0 bottom-0 z-30 border-t border-[var(--saans-border)] p-3 sm:hidden">
        <button
          type="button"
          onClick={onStartOnboarding}
          className="saans-control min-h-[48px] w-full bg-[var(--saans-accent)] px-5 text-base font-semibold text-[var(--saans-accent-fg)]"
        >
          {dict.landing.startCta}
        </button>
      </div>
    </div>
  );
}
