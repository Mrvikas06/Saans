import { useMemo, useState } from 'react';
import { getAqiCategoryFromValue } from '../../domain/aqi';
import { calculatePurifierCadr } from '../../domain/cadrCalculator';
import type { AqiSnapshot, DailyPlan, Language } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';

interface IndoorCoachViewProps {
  dict: TranslationDict;
  language: Language;
  aqi: AqiSnapshot;
  plan: DailyPlan;
}

function formatHourLabel(iso: string, language: Language): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(11, 16) || iso;
  return dt.toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function IndoorCoachView({ dict, language, aqi, plan }: IndoorCoachViewProps) {
  const [lengthM, setLengthM] = useState(4.0);
  const [widthM, setWidthM] = useState(3.5);
  const [ceilingM, setCeilingM] = useState(3.0);

  const cadr = useMemo(
    () =>
      calculatePurifierCadr({
        lengthMeters: lengthM,
        widthMeters: widthM,
        ceilingMeters: ceilingM,
        outdoorAqi: aqi.aqi,
      }),
    [lengthM, widthM, ceilingM, aqi.aqi]
  );

  const primaryWindow = plan.ventilationWindows[0];
  const hourlySample = aqi.hourly.slice(0, 12);

  function recommendationLabel(rec: 'open_briefly' | 'cross_ventilate' | 'keep_sealed'): string {
    if (rec === 'cross_ventilate') return dict.indoor.ventCross;
    if (rec === 'open_briefly') return dict.indoor.ventBrief;
    return dict.indoor.ventSeal;
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">{dict.indoor.heading}</h1>
        <p className="mt-1 text-sm text-[var(--saans-text-muted)]">{dict.indoor.subheading}</p>
      </header>

      <section
        aria-labelledby="ventilation-heading"
        className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm"
      >
        <h2 id="ventilation-heading" className="text-lg font-bold">
          {dict.indoor.ventilationHeading}
        </h2>

        {primaryWindow && (
          <div className="mt-3 rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-base font-bold">
                {recommendationLabel(primaryWindow.recommendation)}
              </span>
              <span className="rounded-md border border-[var(--saans-border)] bg-[var(--saans-surface)] px-2.5 py-0.5 text-xs font-semibold">
                {formatHourLabel(primaryWindow.startIso, language)} –{' '}
                {formatHourLabel(primaryWindow.endIso, language)} · Min AQI {primaryWindow.minAqi}
              </span>
            </div>
            <p className="mt-2 text-sm">{primaryWindow.reason}</p>
          </div>
        )}

        {hourlySample.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--saans-border)] text-[var(--saans-text-muted)]">
                  <th className="py-2 pr-3 font-semibold">{language === 'hi' ? 'समय' : 'Time'}</th>
                  <th className="py-2 pr-3 font-semibold">AQI</th>
                  <th className="py-2 pr-3 font-semibold">PM2.5</th>
                  <th className="py-2 font-semibold">{dict.today.weatherWind}</th>
                </tr>
              </thead>
              <tbody>
                {hourlySample.map((pt) => {
                  const cat = getAqiCategoryFromValue(pt.aqi);
                  return (
                    <tr key={pt.timeIso} className="border-b border-[var(--saans-border)]/60">
                      <td className="py-2 pr-3 font-medium">
                        {formatHourLabel(pt.timeIso, language)}
                      </td>
                      <td className="py-2 pr-3">
                        <span
                          data-aqi-band={cat}
                          className="aqi-band-badge inline-block rounded px-2 py-0.5 text-xs font-bold tabular-nums"
                        >
                          {pt.aqi}
                        </span>
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{pt.pm25} µg/m³</td>
                      <td className="py-2 tabular-nums">{pt.windSpeedKmh} km/h</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section
        aria-labelledby="cadr-heading"
        className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm"
      >
        <h2 id="cadr-heading" className="text-lg font-bold">
          {dict.indoor.cadrHeading}
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="cadr-length" className="block text-sm font-medium">
              {dict.indoor.roomLengthM}
            </label>
            <input
              id="cadr-length"
              type="number"
              step="0.5"
              min={1.5}
              max={20}
              value={lengthM}
              onChange={(e) => setLengthM(Math.max(1.5, Number(e.target.value) || 3))}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2 text-base"
            />
          </div>

          <div>
            <label htmlFor="cadr-width" className="block text-sm font-medium">
              {dict.indoor.roomWidthM}
            </label>
            <input
              id="cadr-width"
              type="number"
              step="0.5"
              min={1.5}
              max={20}
              value={widthM}
              onChange={(e) => setWidthM(Math.max(1.5, Number(e.target.value) || 3))}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2 text-base"
            />
          </div>

          <div>
            <label htmlFor="cadr-ceiling" className="block text-sm font-medium">
              {dict.indoor.ceilingM}
            </label>
            <input
              id="cadr-ceiling"
              type="number"
              step="0.2"
              min={2}
              max={6}
              value={ceilingM}
              onChange={(e) => setCeilingM(Math.max(2, Number(e.target.value) || 3))}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2 text-base"
            />
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[var(--saans-surface-alt)] p-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">{dict.indoor.requiredCadr}</dt>
            <dd className="text-lg font-extrabold tabular-nums">
              {cadr.requiredCadrM3h} m³/h ({cadr.requiredCadrCfm} CFM)
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">{dict.indoor.recommendedAch}</dt>
            <dd className="font-bold">
              {cadr.recommendedAch} ACH · {cadr.areaSqM} m² ({cadr.areaSqFt} sq ft)
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">{dict.indoor.diyEquivalent}</dt>
            <dd className="font-bold">
              {cadr.diyBoxFansNeeded} × MERV-13 {language === 'hi' ? 'बॉक्स-फैन' : 'box fan(s)'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">{dict.indoor.runningCost}</dt>
            <dd className="font-bold">
              ~{cadr.estimatedWatts}W · ₹{cadr.estimatedDailyElectricityInr}/
              {language === 'hi' ? 'दिन' : 'day'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--saans-text-muted)]">{dict.indoor.filterCadence}</dt>
            <dd className="font-bold">
              {language === 'hi'
                ? `हर ${cadr.filterChangeMonths} माह`
                : `Every ${cadr.filterChangeMonths} months`}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="room-tips-heading" className="space-y-3">
        <h2 id="room-tips-heading" className="text-lg font-bold">
          {dict.indoor.roomTipsHeading}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {plan.roomTips.map((room) => (
            <article
              key={room.room}
              className="rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-4 shadow-sm"
            >
              <h3 className="text-base font-bold">{room.title}</h3>
              <p className="mt-1.5 text-sm">{room.tip}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="plants-myth-heading"
        className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] p-5"
      >
        <h2 id="plants-myth-heading" className="text-base font-bold">
          {dict.indoor.plantsMythHeading}
        </h2>
        <p className="mt-1.5 text-sm">{dict.indoor.plantsMythBody}</p>
      </section>
    </div>
  );
}
