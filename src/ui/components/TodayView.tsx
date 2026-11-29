import { getAqiBandMeta, getPollutantLabel } from '../../domain/aqi';
import { formatGrapLabel } from '../../domain/grap';
import type { AqiSnapshot, DailyPlan, Language, PlanAction } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import { formatStalenessLabel } from '../storage/offlineCache';
import { AqiStatusIcon, SpeakerIcon } from './Icons';

interface TodayViewProps {
  dict: TranslationDict;
  language: Language;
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
  onNavigateTab: (tab: 'indoor' | 'family' | 'chat') => void;
}

function formatCostAndTime(
  costDeltaInr: number,
  timeDeltaMinutes: number,
  language: Language
): string {
  const hi = language === 'hi';
  let costPart: string;
  if (costDeltaInr < 0) {
    costPart = hi ? `₹${Math.abs(costDeltaInr)} बचत/दिन` : `Saves ₹${Math.abs(costDeltaInr)}/day`;
  } else if (costDeltaInr === 0) {
    costPart = hi ? '₹0 अतिरिक्त' : '₹0 cost';
  } else {
    costPart = `+₹${costDeltaInr}/${hi ? 'दिन' : 'day'}`;
  }

  let timePart: string;
  if (timeDeltaMinutes < 0) {
    timePart = hi
      ? `${Math.abs(timeDeltaMinutes)} मिनट बचत`
      : `Saves ${Math.abs(timeDeltaMinutes)} min`;
  } else if (timeDeltaMinutes === 0) {
    timePart = hi ? '0 मिनट अंतर' : '0 min delta';
  } else {
    timePart = `+${timeDeltaMinutes} ${hi ? 'मिनट' : 'min'}`;
  }

  return `${costPart} · ${timePart}`;
}

function formatEmissions(co2eGrams: number, pmMg: number, language: Language): string {
  const hi = language === 'hi';
  if (co2eGrams === 0 && pmMg === 0) {
    return hi ? '0g प्रत्यक्ष उत्सर्जन (फिल्ट्रेशन)' : '0g tailpipe (filtration)';
  }
  const co2Label =
    co2eGrams >= 1000 ? `${(co2eGrams / 1000).toFixed(1)} kg CO2e` : `${co2eGrams} g CO2e`;
  const pmLabel = pmMg >= 1000 ? `${(pmMg / 1000).toFixed(1)} g PM` : `${pmMg} mg PM`;
  return `${co2Label} · ${pmLabel}`;
}

export function TodayView({
  dict,
  language,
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
}: TodayViewProps) {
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

  function slotLabel(slot: PlanAction['slot']): string {
    if (slot === 'do') return dict.today.slotDo;
    if (slot === 'avoid') return dict.today.slotAvoid;
    return dict.today.slotSwap;
  }

  function slotBadgeClasses(slot: PlanAction['slot']): string {
    if (slot === 'do') {
      return 'bg-emerald-900 text-white dark:bg-emerald-300 dark:text-emerald-950';
    }
    if (slot === 'avoid') {
      return 'bg-rose-900 text-white dark:bg-rose-300 dark:text-rose-950';
    }
    return 'bg-sky-900 text-white dark:bg-sky-300 dark:text-sky-950';
  }

  return (
    <div className="space-y-6">
      {(isOffline || aqi.isStale || aqi.isEstimated || staleness.isAged) && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/60 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950/60 dark:text-amber-100"
        >
          <div>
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
            className="min-h-[44px] rounded-lg border border-amber-700 px-3 py-1.5 text-sm font-semibold hover:bg-amber-100 dark:border-amber-300 dark:hover:bg-amber-900"
          >
            {dict.offline.retry}
          </button>
        </div>
      )}

      <section
        aria-labelledby="aqi-hero-heading"
        aria-live="polite"
        className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1
              id="aqi-hero-heading"
              className="text-sm font-semibold uppercase tracking-wide text-[var(--saans-text-muted)]"
            >
              {dict.today.aqiHeading} · {aqi.location.cityName}
              {aqi.location.wardName ? ` (${aqi.location.wardName})` : ''}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span
                data-aqi-band={aqi.category}
                className="aqi-band-badge inline-flex items-center gap-2 rounded-xl px-4 py-2"
              >
                <AqiStatusIcon iconKey={bandMeta.iconKey} className="h-7 w-7" />
                <span className="text-3xl font-extrabold tabular-nums">{aqi.aqi}</span>
                <span className="text-base font-bold">{bandLabel}</span>
              </span>

              <span className="rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-3 py-1.5 text-sm font-semibold">
                {grapLabel}
              </span>

              {plan.familySafetyActive && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('family')}
                  className="min-h-[44px] rounded-lg border border-[var(--saans-accent)] px-3 py-1.5 text-sm font-semibold text-[var(--saans-accent)] hover:bg-[var(--saans-surface-alt)]"
                >
                  {dict.nav.family} ✓
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleSpeakPlan}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-3 py-2 text-sm font-medium hover:opacity-90"
            >
              <SpeakerIcon className="h-4 w-4" />
              {isSpeaking ? dict.today.stopAudio : dict.today.readAloud}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="min-h-[44px] rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2 text-sm font-medium hover:bg-[var(--saans-surface-alt)] disabled:opacity-50"
            >
              {dict.today.refreshPlan}
            </button>
          </div>
        </div>

        <p className="mt-3 text-base">{bandAdvisory}</p>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--saans-border)] pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">{dict.today.dominantLabel}</dt>
            <dd className="font-semibold">
              {getPollutantLabel(aqi.dominantPollutant)} ({Math.round(aqi.pollutants.pm25)} µg/m³
              PM2.5)
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">{dict.today.weatherTemp}</dt>
            <dd className="font-semibold">
              {aqi.weather.tempC}°C · {dict.today.weatherHumidity} {aqi.weather.humidityPct}%
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">{dict.today.weatherWind}</dt>
            <dd className="font-semibold">{aqi.weather.windSpeedKmh} km/h</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">
              {dict.offline.lastUpdatedPrefix}
            </dt>
            <dd className="font-semibold">
              {staleness.label} · {inversionLabel}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="plan-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="plan-heading" className="text-xl font-bold">
              {dict.today.planHeading}
            </h2>
            <p className="text-sm text-[var(--saans-text-muted)]">{dict.today.planSubheading}</p>
          </div>
          <span className="text-xs text-[var(--saans-text-muted)]">{dict.today.estimatedNote}</span>
        </div>

        <ol className="space-y-4">
          {plan.actions.map((action) => {
            const isLogged = loggedActionIdsToday.has(action.id);
            return (
              <li
                key={action.id}
                className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span
                      className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-bold tracking-wider ${slotBadgeClasses(action.slot)}`}
                    >
                      {slotLabel(action.slot)}
                    </span>
                    <h3 className="text-lg font-bold leading-snug">{action.title}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLogAction(action)}
                    disabled={isLogged}
                    className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                      isLogged
                        ? 'border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] text-[var(--saans-text-muted)]'
                        : 'bg-[var(--saans-accent)] text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)]'
                    }`}
                  >
                    {isLogged ? `✓ ${dict.today.markedDone}` : dict.today.markDone}
                  </button>
                </div>

                <p className="mt-2 text-sm sm:text-base">{action.summary}</p>

                <dl className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-[var(--saans-surface-alt)] p-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-medium text-[var(--saans-text-muted)]">
                      {dict.today.exposureLabel}
                    </dt>
                    <dd className="font-bold">
                      ~{action.impact.exposureReductionPct}% ({action.impact.pm25AvoidedUg} µg/day)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[var(--saans-text-muted)]">
                      {dict.today.emissionsLabel}
                    </dt>
                    <dd className="font-bold">
                      {formatEmissions(
                        action.impact.co2eAvoidedGrams,
                        action.impact.pmEmittedAvoidedMg,
                        language
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[var(--saans-text-muted)]">
                      {dict.today.costTimeLabel}
                    </dt>
                    <dd className="font-bold">
                      {formatCostAndTime(
                        action.impact.costDeltaInr,
                        action.impact.timeDeltaMinutes,
                        language
                      )}
                    </dd>
                  </div>
                </dl>

                <details className="mt-3 rounded-lg border border-[var(--saans-border)] px-3 py-2 text-sm">
                  <summary className="cursor-pointer py-1 font-semibold">
                    {dict.today.whyAdvice}
                  </summary>
                  <div className="mt-2 space-y-2 border-t border-[var(--saans-border)] pt-2">
                    <p>{action.whyAdvice}</p>
                    <div>
                      <p className="text-xs font-semibold text-[var(--saans-text-muted)]">
                        {dict.today.assumptionsLabel} ({action.impact.formulaId}):
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-[var(--saans-text-muted)]">
                        {action.impact.assumptions.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[var(--saans-text-muted)]">
                        {dict.today.sourcesLabel}:
                      </p>
                      <ul className="mt-1 flex flex-wrap gap-2">
                        {action.citations.map((cite) => (
                          <li key={cite.chunkId}>
                            <a
                              href={cite.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block rounded border border-[var(--saans-border)] px-2 py-0.5 text-xs underline hover:bg-[var(--saans-surface-alt)]"
                            >
                              {cite.sourceName} — {cite.section}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('indoor')}
          className="min-h-[44px] rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface)] px-4 py-2 text-sm font-semibold hover:bg-[var(--saans-surface-alt)]"
        >
          {dict.nav.indoor} →
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('chat')}
          className="min-h-[44px] rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface)] px-4 py-2 text-sm font-semibold hover:bg-[var(--saans-surface-alt)]"
        >
          {dict.nav.chat} →
        </button>
      </div>

      <p className="rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] p-3 text-xs text-[var(--saans-text-muted)]">
        {plan.disclaimer}
      </p>
    </div>
  );
}
