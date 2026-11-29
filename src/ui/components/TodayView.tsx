import { useMemo, useState, type FormEvent } from 'react';
import { m } from 'motion/react';
import { getAqiBandMeta, getAqiCategoryFromValue, getPollutantLabel } from '../../domain/aqi';
import { formatGrapLabel } from '../../domain/grap';
import type {
  AqiSnapshot,
  DailyPlan,
  HouseholdProfile,
  Language,
  PlanAction,
} from '../../domain/schemas';
import { useSpeech } from '../hooks/useSpeech';
import type { TranslationDict } from '../i18n/types';
import { formatStalenessLabel } from '../storage/offlineCache';
import {
  AqiCategoryIcon,
  CaretDown,
  ChatCircleText,
  Check,
  Microphone,
  PaperPlaneTilt,
  SpeakerHigh,
  Stop,
  UsersThree,
  Wind,
} from './Icons';
import { ActionVerbChip, SegmentedAqiGauge, SheetModal } from './Primitives';

interface TodayViewProps {
  dict: TranslationDict;
  language: Language;
  profile: HouseholdProfile;
  aqi: AqiSnapshot;
  plan: DailyPlan;
  savedAtIso: string;
  isOffline: boolean;
  isRefreshing: boolean;
  loggedActionIdsToday: ReadonlySet<string>;
  isSpeaking: boolean;
  onRefresh: () => void;
  onLogAction: (action: PlanAction) => void;
  onToggleSpeakPlan: () => void;
  onNavigateTab: (tab: 'indoor' | 'family' | 'ask') => void;
  onQuickAsk: (query: string) => void;
}

function formatCostAndTime(
  costDeltaInr: number,
  timeDeltaMinutes: number,
  language: Language
): string {
  const hi = language === 'hi';
  let costPart: string;
  if (costDeltaInr < 0) {
    costPart = hi ? `₹${Math.abs(costDeltaInr)} बचत` : `Saves ₹${Math.abs(costDeltaInr)}/d`;
  } else if (costDeltaInr === 0) {
    costPart = '₹0';
  } else {
    costPart = `+₹${costDeltaInr}/${hi ? 'दिन' : 'd'}`;
  }

  let timePart: string;
  if (timeDeltaMinutes < 0) {
    timePart = `-${Math.abs(timeDeltaMinutes)} min`;
  } else if (timeDeltaMinutes === 0) {
    timePart = '0 min';
  } else {
    timePart = `+${timeDeltaMinutes} min`;
  }

  return `${costPart} · ${timePart}`;
}

function formatEmissions(co2eGrams: number, pmMg: number, language: Language): string {
  const hi = language === 'hi';
  if (co2eGrams === 0 && pmMg === 0) {
    return hi ? '0g प्रत्यक्ष धुआं (फ़िल्टर)' : '0g tailpipe (filtration)';
  }
  const co2Label =
    co2eGrams >= 1000 ? `${(co2eGrams / 1000).toFixed(1)} kg CO2e` : `${co2eGrams} g CO2e`;
  const pmLabel = pmMg >= 1000 ? `${(pmMg / 1000).toFixed(1)} g PM` : `${pmMg} mg PM`;
  return `${co2Label} · ${pmLabel}`;
}

export function TodayView({
  dict,
  language,
  profile,
  aqi,
  plan,
  savedAtIso,
  isOffline,
  isRefreshing,
  loggedActionIdsToday,
  isSpeaking,
  onRefresh,
  onLogAction,
  onToggleSpeakPlan,
  onNavigateTab,
  onQuickAsk,
}: TodayViewProps) {
  const [selectedWhyAction, setSelectedWhyAction] = useState<PlanAction | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [activeMemberKey, setActiveMemberKey] = useState<
    'adults' | 'children' | 'elderly' | 'sensitive'
  >(
    profile.members.children > 0
      ? 'children'
      : profile.members.elderly > 0
        ? 'elderly'
        : profile.members.hasRespiratorySensitive
          ? 'sensitive'
          : 'adults'
  );
  const [quickInput, setQuickInput] = useState('');
  const { isListening, startListening, stopListening } = useSpeech();

  const bandMeta = getAqiBandMeta(aqi.category);
  const bandLabel = language === 'hi' ? bandMeta.labelHi : bandMeta.labelEn;
  const bandAdvisory = language === 'hi' ? bandMeta.advisoryHi : bandMeta.advisoryEn;
  const grapLabel = formatGrapLabel(aqi.grapStage, language);
  const staleness = formatStalenessLabel(savedAtIso || aqi.fetchedAtIso, language);

  const inversionLabel =
    aqi.weather.inversionRisk === 'high'
      ? dict.today.inversionHigh
      : aqi.weather.inversionRisk === 'moderate'
        ? dict.today.inversionModerate
        : dict.today.inversionLow;

  const visibleActions = useMemo(
    () => plan.actions.filter((a) => !dismissedIds.includes(a.id)),
    [plan.actions, dismissedIds]
  );

  const memberChips = useMemo(() => {
    const chips: Array<{
      key: 'adults' | 'children' | 'elderly' | 'sensitive';
      initials: string;
      label: string;
      status: string;
    }> = [];
    if (profile.members.children > 0) {
      chips.push({
        key: 'children',
        initials: language === 'hi' ? 'ब' : 'CH',
        label: `${profile.members.children} ${dict.onboarding.children}`,
        status:
          aqi.aqi > 150
            ? language === 'hi'
              ? 'बाहरी खेल बंद रखें (सीमा >150)'
              : 'Indoor play recommended (>150)'
            : language === 'hi'
              ? 'दोपहर में हल्का खेल ठीक'
              : 'Light afternoon play okay',
      });
    }
    if (profile.members.elderly > 0) {
      chips.push({
        key: 'elderly',
        initials: language === 'hi' ? 'बु' : 'SR',
        label: `${profile.members.elderly} ${dict.onboarding.elderly}`,
        status:
          aqi.aqi > 150
            ? language === 'hi'
              ? 'सुबह-शाम की सैर टालें'
              : 'Skip cold morning/evening walks'
            : language === 'hi'
              ? 'दोपहर की धूप में टहलें'
              : 'Prefer midday walks',
      });
    }
    if (profile.members.hasRespiratorySensitive) {
      chips.push({
        key: 'sensitive',
        initials: language === 'hi' ? 'सं' : 'AS',
        label: language === 'hi' ? 'अस्थमा संवेदनशील' : 'Sensitive lungs',
        status:
          aqi.aqi > 100
            ? language === 'hi'
              ? 'क्लीन ज़ोन कमरे व N95 पास रखें'
              : 'Stay in clean-air room; keep N95 handy'
            : language === 'hi'
              ? 'सामान्य सतर्कता'
              : 'Normal precautions',
      });
    }
    chips.push({
      key: 'adults',
      initials: language === 'hi' ? 'व' : 'AD',
      label: `${profile.members.adults} ${dict.onboarding.adults}`,
      status:
        aqi.aqi > 200
          ? language === 'hi'
            ? 'बाहर सही फिट N95 मास्क पहनें'
            : 'Wear sealed N95 outdoors'
          : language === 'hi'
            ? 'कम उत्सर्जन यात्रा चुनें'
            : 'Use low-emission commute',
    });
    return chips;
  }, [profile.members, aqi.aqi, dict.onboarding, language]);

  const activeChip = memberChips.find((c) => c.key === activeMemberKey) ?? memberChips[0]!;
  const bestWindow = plan.ventilationWindows[0];

  function slotLabel(slot: PlanAction['slot']): string {
    if (slot === 'do') return dict.today.slotDo;
    if (slot === 'avoid') return dict.today.slotAvoid;
    return dict.today.slotSwap;
  }

  function handleQuickAskSubmit(e: FormEvent) {
    e.preventDefault();
    if (!quickInput.trim()) return;
    onQuickAsk(quickInput.trim());
    setQuickInput('');
  }

  return (
    <div className="space-y-6">
      {(isOffline || aqi.isStale || aqi.isEstimated || staleness.isAged) && (
        <div
          role="status"
          aria-live="polite"
          className="saans-warn-surface flex flex-wrap items-center justify-between gap-3 rounded-[16px] px-4 py-3 text-sm"
        >
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {isOffline
                ? dict.offline.offlineBanner
                : aqi.isStale
                  ? dict.offline.staleBanner
                  : dict.offline.estimatedBanner}
            </p>
            <p className="text-xs opacity-90">
              {dict.offline.lastUpdatedPrefix}: {staleness.label}
              {aqi.staleReason ? ` — ${aqi.staleReason}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="saans-control min-h-[40px] shrink-0 border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3.5 py-1.5 text-sm font-semibold text-[var(--saans-text)]"
          >
            {dict.offline.retry}
          </button>
        </div>
      )}

      {/* Desktop 12-column Today layout */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* AQI Hero (Cols 1-5) */}
        <section
          aria-labelledby="aqi-hero-heading"
          aria-live="polite"
          data-aqi-band={aqi.category}
          className="saans-card saans-haze-wash p-6 lg:col-span-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1
                id="aqi-hero-heading"
                className="text-sm font-semibold text-[var(--saans-text-secondary)]"
              >
                {aqi.location.cityName}
                {aqi.location.wardName ? ` · ${aqi.location.wardName}` : ''}
              </h1>
              <p className="text-xs text-[var(--saans-text-muted)]">
                {dict.today.aqiHeading} · {dict.offline.lastUpdatedPrefix} {staleness.label}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleSpeakPlan}
                aria-label={isSpeaking ? dict.today.stopAudio : dict.today.readAloud}
                className="saans-control inline-flex min-h-[40px] items-center gap-1.5 border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 text-xs font-semibold"
              >
                {isSpeaking ? (
                  <Stop size={16} weight="regular" aria-hidden="true" />
                ) : (
                  <SpeakerHigh size={16} weight="regular" aria-hidden="true" />
                )}
                <span>{isSpeaking ? dict.today.stopAudio : dict.today.readAloud}</span>
              </button>

              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="saans-control min-h-[40px] border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 text-xs font-semibold disabled:opacity-50"
              >
                {dict.today.refreshPlan}
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center text-center">
            <div
              style={{ containerType: 'inline-size' }}
              className="saans-breathing-ring flex aspect-square w-full max-w-[13.5rem] flex-col items-center justify-center overflow-hidden rounded-full border-4 border-[var(--saans-accent)]/35 bg-[var(--saans-surface)] px-4 shadow-md sm:max-w-[14.5rem]"
            >
              <span className="font-display max-w-full text-[28cqi] font-bold leading-none tabular-nums">
                {aqi.aqi}
              </span>
              <span className="mt-2 text-xs font-bold uppercase tracking-widest text-[var(--saans-text-muted)]">
                AQI
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span
                data-aqi-band={aqi.category}
                className="aqi-band-badge inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm font-bold"
              >
                <AqiCategoryIcon category={aqi.category} size={18} />
                {bandLabel}
              </span>

              <span className="rounded-full border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-1 text-xs font-semibold tabular-nums">
                {getPollutantLabel(aqi.dominantPollutant)} · {Math.round(aqi.pollutants.pm25)} µg/m³
              </span>

              <span className="rounded-full border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-1 text-xs font-semibold">
                {grapLabel}
              </span>
            </div>

            <div className="mt-4 w-full">
              <SegmentedAqiGauge
                activeCategory={aqi.category}
                ariaLabel={`AQI ${aqi.aqi} ${bandLabel}`}
              />
            </div>
          </div>

          <p className="mt-4 text-sm text-[var(--saans-text-secondary)]">{bandAdvisory}</p>

          {/* Weather & pollutant conditions grid */}
          <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4 lg:grid-cols-2">
            <div className="saans-card-nested min-w-0 p-3">
              <dt className="text-[var(--saans-text-muted)]">{dict.today.dominantLabel}</dt>
              <dd className="mt-0.5 break-words text-sm font-bold tabular-nums">
                PM2.5 {Math.round(aqi.pollutants.pm25)} · PM10 {Math.round(aqi.pollutants.pm10)}
              </dd>
            </div>
            <div className="saans-card-nested min-w-0 p-3">
              <dt className="text-[var(--saans-text-muted)]">{dict.today.weatherWind}</dt>
              <dd className="mt-0.5 break-words text-sm font-bold tabular-nums">
                {Math.round(aqi.weather.windSpeedKmh)} km/h · {inversionLabel}
              </dd>
            </div>
            <div className="saans-card-nested min-w-0 p-3">
              <dt className="text-[var(--saans-text-muted)]">{dict.today.weatherTemp}</dt>
              <dd className="mt-0.5 break-words text-sm font-bold tabular-nums">
                {Math.round(aqi.weather.tempC)}°C
              </dd>
            </div>
            <div className="saans-card-nested min-w-0 p-3">
              <dt className="text-[var(--saans-text-muted)]">{dict.today.weatherHumidity}</dt>
              <dd className="mt-0.5 break-words text-sm font-bold tabular-nums">
                {Math.round(aqi.weather.humidityPct)}%
              </dd>
            </div>
          </dl>

          {/* Family member switcher chips */}
          <div className="mt-4 border-t border-[var(--saans-border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--saans-text-muted)]">
                <UsersThree size={16} aria-hidden="true" />
                {dict.today.familyCheckHeading}
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('family')}
                className="min-h-[36px] px-2 text-xs font-semibold text-[var(--saans-accent)] underline"
              >
                {dict.nav.family} →
              </button>
            </div>

            <div
              className="mt-2 flex flex-wrap gap-2"
              role="group"
              aria-label={dict.today.familyCheckHeading}
            >
              {memberChips.map((chip) => {
                const selected = chip.key === activeChip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveMemberKey(chip.key)}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                      selected
                        ? 'border-transparent bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                        : 'border-[var(--saans-border)] bg-[var(--saans-surface)] text-[var(--saans-text)]'
                    }`}
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--saans-saffron)] text-[10px] font-bold text-[var(--saans-saffron-fg)]">
                      {chip.initials}
                    </span>
                    <span className="truncate">{chip.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs font-medium text-[var(--saans-text-secondary)]">
              {activeChip.status}
            </p>
          </div>
        </section>

        {/* Ranked 3 Action Cards (Cols 6-12) */}
        <section aria-labelledby="plan-heading" className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 id="plan-heading" className="text-2xl font-bold">
                {dict.today.planHeading}
              </h2>
              <p className="text-sm text-[var(--saans-text-muted)]">{dict.today.planSubheading}</p>
            </div>
            <span className="shrink-0 rounded-full bg-[var(--saans-saffron)] px-3 py-1 text-xs font-semibold text-[var(--saans-saffron-fg)]">
              {dict.today.estimateTag}: {dict.today.estimatedNote}
            </span>
          </div>

          {dismissedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setDismissedIds([])}
              className="saans-control min-h-[40px] border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-3.5 text-xs font-semibold"
            >
              {dict.today.restoreSkipped} ({dismissedIds.length})
            </button>
          )}

          <ol className="space-y-4">
            {visibleActions.map((action, index) => {
              const isLogged = loggedActionIdsToday.has(action.id);
              return (
                <m.li
                  key={action.id}
                  initial={{ y: 8 }}
                  animate={{ y: 0 }}
                  transition={{
                    duration: 0.25,
                    delay: index * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  data-aqi-band={aqi.category}
                  className="saans-card saans-aqi-stripe p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <ActionVerbChip slot={action.slot} label={slotLabel(action.slot)} />
                      <h3 className="text-lg font-semibold leading-snug">{action.title}</h3>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLogAction(action)}
                        disabled={isLogged}
                        className={`saans-control inline-flex min-h-[42px] items-center gap-1.5 px-4 text-sm font-semibold ${
                          isLogged
                            ? 'border border-[var(--saans-accent)]/40 bg-[var(--saans-teal-100)] text-[var(--saans-accent)]'
                            : 'bg-[var(--saans-accent)] text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)]'
                        }`}
                      >
                        <Check size={16} weight="bold" aria-hidden="true" />
                        {isLogged ? dict.today.markedDone : dict.today.markDone}
                      </button>

                      {!isLogged && (
                        <button
                          type="button"
                          onClick={() => setDismissedIds((prev) => [...prev, action.id])}
                          className="saans-control min-h-[42px] border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-3 text-xs font-medium text-[var(--saans-text-muted)]"
                        >
                          {dict.today.notForMe}
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--saans-text-secondary)] sm:text-base">
                    {action.summary}
                  </p>

                  <dl className="saans-card-nested mt-4 grid grid-cols-1 gap-3 p-3.5 text-sm sm:grid-cols-3">
                    <div className="min-w-0">
                      <dt className="text-xs text-[var(--saans-text-muted)]">
                        {dict.today.exposureLabel}
                      </dt>
                      <dd className="mt-0.5 break-words font-bold tabular-nums">
                        −{action.impact.exposureReductionPct}% ({action.impact.pm25AvoidedUg} µg)
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-[var(--saans-text-muted)]">
                        {dict.today.emissionsLabel}
                      </dt>
                      <dd className="mt-0.5 break-words font-bold tabular-nums">
                        {formatEmissions(
                          action.impact.co2eAvoidedGrams,
                          action.impact.pmEmittedAvoidedMg,
                          language
                        )}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-[var(--saans-text-muted)]">
                        {dict.today.costTimeLabel}
                      </dt>
                      <dd className="mt-0.5 break-words font-bold tabular-nums">
                        {formatCostAndTime(
                          action.impact.costDeltaInr,
                          action.impact.timeDeltaMinutes,
                          language
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedWhyAction(action)}
                      className="saans-control inline-flex min-h-[40px] items-center gap-1.5 border border-[var(--saans-border)] bg-[var(--saans-teal-50)] px-3.5 text-sm font-semibold text-[var(--saans-accent)]"
                    >
                      {dict.today.whyAdvice}
                      <CaretDown size={16} weight="regular" aria-hidden="true" />
                    </button>

                    <span className="text-xs font-medium text-[var(--saans-text-muted)]">
                      {action.citations[0]?.sourceName}
                    </span>
                  </div>
                </m.li>
              );
            })}
          </ol>
        </section>
      </div>

      {/* Desktop Bottom Companion Grid: Hourly Outlook (8 cols) + Quick Ask (4 cols) */}
      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        <section
          aria-label={dict.indoor.ventilationHeading}
          className="saans-card flex flex-col justify-between p-5 lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Wind
                size={22}
                weight="regular"
                className="shrink-0 text-[var(--saans-accent)]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h2 className="text-lg font-bold">{dict.indoor.ventilationHeading}</h2>
                {bestWindow && (
                  <p className="text-sm text-[var(--saans-text-secondary)]">{bestWindow.reason}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('indoor')}
              className="saans-control min-h-[40px] shrink-0 border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-4 text-sm font-semibold"
            >
              {dict.nav.indoor} →
            </button>
          </div>

          {aqi.hourly.length > 0 && (
            <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(4.75rem,1fr))] gap-2">
              {aqi.hourly.slice(0, 12).map((pt) => {
                const cat = getAqiCategoryFromValue(pt.aqi);
                const hourStr = new Date(pt.timeIso).toLocaleTimeString(
                  language === 'hi' ? 'hi-IN' : 'en-IN',
                  { hour: 'numeric' }
                );
                return (
                  <div
                    key={pt.timeIso}
                    data-aqi-band={cat}
                    className="aqi-band-badge flex min-w-0 flex-col items-center justify-center gap-1 rounded-[14px] p-2 text-center text-xs"
                  >
                    <span className="font-medium">{hourStr}</span>
                    <AqiCategoryIcon category={cat} size={16} />
                    <span className="font-bold tabular-nums">{pt.aqi}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="saans-card flex flex-col justify-between p-5 lg:col-span-4">
          <div className="flex items-center gap-2 text-[var(--saans-accent)]">
            <ChatCircleText size={20} weight="regular" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[var(--saans-text)]">{dict.chat.heading}</h2>
          </div>
          <p className="mt-1 text-xs text-[var(--saans-text-muted)]">{dict.chat.subheading}</p>

          <form onSubmit={handleQuickAskSubmit} className="mt-4 space-y-2.5">
            <label htmlFor="today-quick-ask" className="sr-only">
              {dict.today.quickAskPlaceholder}
            </label>
            <input
              id="today-quick-ask"
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder={dict.today.quickAskPlaceholder}
              className="saans-control min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-3.5 text-sm"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isListening) stopListening();
                  else startListening(language, (text) => setQuickInput(text));
                }}
                aria-label={isListening ? dict.chat.voiceStop : dict.chat.voiceStart}
                className="saans-control inline-flex min-h-[42px] min-w-[42px] items-center justify-center border border-[var(--saans-border)] bg-[var(--saans-surface-alt)]"
              >
                <Microphone size={18} weight="regular" aria-hidden="true" />
              </button>

              <button
                type="submit"
                aria-label={dict.chat.send}
                className="saans-control inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 bg-[var(--saans-accent)] px-4 text-sm font-semibold text-[var(--saans-accent-fg)]"
              >
                <PaperPlaneTilt size={18} weight="regular" aria-hidden="true" />
                {dict.chat.send}
              </button>
            </div>
          </form>
        </section>
      </div>

      <p className="text-center text-xs text-[var(--saans-text-muted)]">{plan.disclaimer}</p>

      {/* Why this advice? SheetModal */}
      <SheetModal
        open={selectedWhyAction !== null}
        title={selectedWhyAction?.title ?? dict.today.whyAdvice}
        onClose={() => setSelectedWhyAction(null)}
        closeLabel={dict.header.close}
      >
        {selectedWhyAction && (
          <div className="space-y-4 text-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--saans-saffron)] px-3 py-1 text-xs font-semibold text-[var(--saans-saffron-fg)]">
              {dict.today.estimateTag} · {selectedWhyAction.impact.formulaId}
            </div>
            <p className="text-base leading-relaxed">{selectedWhyAction.whyAdvice}</p>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--saans-text-muted)]">
                {dict.today.assumptionsLabel}
              </h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-[var(--saans-text-secondary)]">
                {selectedWhyAction.impact.assumptions.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--saans-text-muted)]">
                {dict.today.sourcesLabel}
              </h3>
              <ul className="mt-2 space-y-1.5">
                {selectedWhyAction.citations.map((cite) => (
                  <li key={cite.chunkId}>
                    <a
                      href={cite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block rounded-[14px] border border-[var(--saans-border)] bg-[var(--saans-teal-50)] px-3 py-1.5 text-xs font-semibold text-[var(--saans-accent)] underline"
                    >
                      {cite.sourceName} — {cite.section}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </SheetModal>
    </div>
  );
}
