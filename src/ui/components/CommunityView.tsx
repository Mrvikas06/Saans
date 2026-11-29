import { useMemo, useState } from 'react';
import { getAqiBandMeta } from '../../domain/aqi';
import { formatGrapLabel } from '../../domain/grap';
import type { AqiSnapshot, DailyPlan, Language, SmogDiaryEntry } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import { summarizeWeeklyDiary } from '../storage/offlineCache';

interface CommunityViewProps {
  dict: TranslationDict;
  language: Language;
  aqi: AqiSnapshot;
  plan: DailyPlan;
  diaryEntries: readonly SmogDiaryEntry[];
  onClearDiary: () => void;
}

export function CommunityView({
  dict,
  language,
  aqi,
  plan,
  diaryEntries,
  onClearDiary,
}: CommunityViewProps) {
  const [copied, setCopied] = useState(false);

  const summary = useMemo(() => summarizeWeeklyDiary(diaryEntries), [diaryEntries]);
  const maxBarUg = Math.max(100, ...summary.dailyBars.map((b) => b.pm25AvoidedUg));

  const shareableText = useMemo(() => {
    const area = aqi.location.wardName
      ? `${aqi.location.cityName} (${aqi.location.wardName})`
      : aqi.location.cityName;
    const band = getAqiBandMeta(aqi.category);
    const bandName = language === 'hi' ? band.labelHi : band.labelEn;
    const grap = formatGrapLabel(aqi.grapStage, language);
    const topTips = plan.actions
      .map((a, idx) => `${idx + 1}. [${a.slot.toUpperCase()}] ${a.title}`)
      .join('\n');

    if (language === 'hi') {
      return [
        `Saans सामुदायिक वायु अपडेट — ${area}`,
        `AQI: ${aqi.aqi} (${bandName}) | ${grap} | PM2.5: ${Math.round(aqi.pollutants.pm25)} ug/m3`,
        '',
        'आज के प्रमुख कदम:',
        topTips,
        '',
        `7-दिन का सामुदायिक प्रभाव (${summary.actionsLogged} कदम): ~${summary.totalPm25AvoidedUg} ug PM2.5 सांस से बचाया, ${(summary.totalCo2eAvoidedGrams / 1000).toFixed(1)} kg CO2e कम किया।`,
      ].join('\n');
    }

    return [
      `Saans Neighborhood Clean-Air Update — ${area}`,
      `AQI: ${aqi.aqi} (${bandName}) | ${grap} | PM2.5: ${Math.round(aqi.pollutants.pm25)} ug/m3`,
      '',
      'Top 3 family actions today:',
      topTips,
      '',
      `7-day Smog Diary (${summary.actionsLogged} actions): ~${summary.totalPm25AvoidedUg} ug PM2.5 inhaled avoided, ${(summary.totalCo2eAvoidedGrams / 1000).toFixed(1)} kg CO2e emissions cut.`,
    ].join('\n');
  }, [aqi, plan, summary, language]);

  async function handleCopy() {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareableText);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">{dict.community.heading}</h1>
        <p className="mt-1 text-sm text-[var(--saans-text-muted)]">{dict.community.subheading}</p>
      </header>

      <section
        aria-labelledby="weekly-totals-heading"
        className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm"
      >
        <h2 id="weekly-totals-heading" className="text-lg font-bold">
          {dict.community.weeklyTotalsHeading}
        </h2>

        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[var(--saans-surface-alt)] p-3">
            <dt className="text-xs text-[var(--saans-text-muted)]">
              {dict.community.totalPmAvoided}
            </dt>
            <dd className="mt-1 text-xl font-extrabold tabular-nums">
              {summary.totalPm25AvoidedUg} µg
            </dd>
          </div>
          <div className="rounded-xl bg-[var(--saans-surface-alt)] p-3">
            <dt className="text-xs text-[var(--saans-text-muted)]">
              {dict.community.totalCo2Avoided}
            </dt>
            <dd className="mt-1 text-xl font-extrabold tabular-nums">
              {summary.totalCo2eAvoidedGrams >= 1000
                ? `${(summary.totalCo2eAvoidedGrams / 1000).toFixed(1)} kg`
                : `${summary.totalCo2eAvoidedGrams} g`}
            </dd>
          </div>
          <div className="rounded-xl bg-[var(--saans-surface-alt)] p-3">
            <dt className="text-xs text-[var(--saans-text-muted)]">
              {dict.community.totalCostDelta}
            </dt>
            <dd className="mt-1 text-xl font-extrabold tabular-nums">
              {summary.netCostDeltaInr <= 0
                ? `-₹${Math.abs(summary.netCostDeltaInr)}`
                : `+₹${summary.netCostDeltaInr}`}
            </dd>
          </div>
          <div className="rounded-xl bg-[var(--saans-surface-alt)] p-3">
            <dt className="text-xs text-[var(--saans-text-muted)]">
              {dict.community.actionsLogged}
            </dt>
            <dd className="mt-1 text-xl font-extrabold tabular-nums">{summary.actionsLogged}</dd>
          </div>
        </dl>

        <div className="mt-5">
          <svg
            viewBox="0 0 350 110"
            role="img"
            aria-label={dict.community.weeklyTotalsHeading}
            className="h-28 w-full text-[var(--saans-accent)]"
          >
            <title>{dict.community.weeklyTotalsHeading}</title>
            {summary.dailyBars.map((bar, idx) => {
              const barH = Math.max(4, Math.round((bar.pm25AvoidedUg / maxBarUg) * 72));
              const x = idx * 48 + 14;
              const y = 84 - barH;
              return (
                <g key={`${bar.dayLabel}-${idx}`}>
                  <rect
                    x={x}
                    y={y}
                    width={28}
                    height={barH}
                    rx={4}
                    fill="currentColor"
                    opacity={bar.pm25AvoidedUg > 0 ? 0.9 : 0.2}
                  />
                  <text
                    x={x + 14}
                    y={102}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--saans-text-muted)"
                  >
                    {bar.dayLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <section
        aria-labelledby="share-summary-heading"
        className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm"
      >
        <h2 id="share-summary-heading" className="text-lg font-bold">
          {dict.community.shareHeading}
        </h2>
        <p className="mt-1 text-sm text-[var(--saans-text-muted)]">
          {dict.community.shareDescription}
        </p>

        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] p-3.5 text-xs sm:text-sm">
          {shareableText}
        </pre>

        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[44px] rounded-xl bg-[var(--saans-accent)] px-4 py-2 text-sm font-semibold text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)]"
          >
            {copied ? dict.community.copied : dict.community.copySummary}
          </button>
          <span role="status" aria-live="polite" className="text-sm font-medium">
            {copied ? dict.community.copied : ''}
          </span>
        </div>
      </section>

      <section
        aria-labelledby="recent-logs-heading"
        className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="recent-logs-heading" className="text-lg font-bold">
            {dict.community.recentLogs}
          </h2>
          {diaryEntries.length > 0 && (
            <button
              type="button"
              onClick={onClearDiary}
              className="min-h-[44px] rounded-lg border border-[var(--saans-border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--saans-surface-alt)]"
            >
              {dict.community.clearDiary}
            </button>
          )}
        </div>

        {diaryEntries.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--saans-text-muted)]">{dict.community.emptyDiary}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {diaryEntries.slice(0, 14).map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3.5 py-2.5 text-sm"
              >
                <div>
                  <span className="font-semibold">{entry.actionTitle}</span>
                  <div className="text-xs text-[var(--saans-text-muted)]">
                    {entry.dateIso.slice(0, 10)} · {entry.slot.toUpperCase()}
                  </div>
                </div>
                <span className="text-xs font-bold">
                  ~{entry.pm25AvoidedUg} µg PM2.5 · {entry.co2eAvoidedGrams} g CO2e
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
