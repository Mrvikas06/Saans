import { useMemo, useState } from 'react';
import { getAqiCategoryFromValue } from '../../domain/aqi';
import { calculatePurifierCadr } from '../../domain/cadrCalculator';
import type { AqiSnapshot, DailyPlan, Language } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import { AqiCategoryIcon, CheckCircle, Plant, Prohibit, SlidersHorizontal, Wind } from './Icons';

interface IndoorCoachViewProps {
  dict: TranslationDict;
  language: Language;
  aqi: AqiSnapshot;
  plan: DailyPlan;
}

function formatHourShort(iso: string, language: Language): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(11, 16) || iso;
  return dt.toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: 'numeric',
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
        <h1 className="text-3xl font-bold">{dict.indoor.heading}</h1>
        <p className="mt-1 text-base text-[var(--saans-text-secondary)]">
          {dict.indoor.subheading}
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Window Timing Forecast + Room-by-Room Guide */}
        <div className="space-y-6 lg:col-span-7">
          <section aria-labelledby="ventilation-heading" className="saans-card p-6">
            <div className="flex items-center gap-2 text-[var(--saans-accent)]">
              <Wind size={22} weight="regular" aria-hidden="true" />
              <h2 id="ventilation-heading" className="text-xl font-bold text-[var(--saans-text)]">
                {dict.indoor.ventilationHeading}
              </h2>
            </div>

            {primaryWindow && (
              <div className="saans-card-nested mt-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-base font-bold">
                    {primaryWindow.recommendation === 'keep_sealed' ? (
                      <Prohibit size={18} aria-hidden="true" />
                    ) : (
                      <CheckCircle size={18} aria-hidden="true" />
                    )}
                    {recommendationLabel(primaryWindow.recommendation)}
                  </span>
                  <span className="rounded-full border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-1 text-xs font-semibold tabular-nums">
                    {formatHourShort(primaryWindow.startIso, language)} –{' '}
                    {formatHourShort(primaryWindow.endIso, language)} · Min AQI{' '}
                    {primaryWindow.minAqi}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[var(--saans-text-secondary)]">
                  {primaryWindow.reason}
                </p>
              </div>
            )}

            {/* Responsive labelled grid (zero horizontal clip even at 200%) */}
            {hourlySample.length > 0 && (
              <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(4.75rem,1fr))] gap-2">
                {hourlySample.map((pt) => {
                  const cat = getAqiCategoryFromValue(pt.aqi);
                  const isSafeBrief = pt.aqi <= 180;
                  return (
                    <div
                      key={pt.timeIso}
                      data-aqi-band={cat}
                      className="aqi-band-badge flex min-w-0 flex-col items-center justify-center gap-1 rounded-[14px] px-2 py-2.5 text-center text-xs"
                    >
                      <span className="truncate font-medium">
                        {formatHourShort(pt.timeIso, language)}
                      </span>
                      <AqiCategoryIcon category={cat} size={16} />
                      <span className="font-bold tabular-nums">{pt.aqi}</span>
                      <span className="text-[11px] font-semibold">
                        {isSafeBrief
                          ? language === 'hi'
                            ? 'खोलें'
                            : 'Open'
                          : language === 'hi'
                            ? 'बंद'
                            : 'Shut'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="room-tips-heading" className="space-y-3">
            <h2 id="room-tips-heading" className="text-xl font-bold">
              {dict.indoor.roomTipsHeading}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {plan.roomTips.map((room) => (
                <article key={room.room} className="saans-card p-5">
                  <h3 className="text-lg font-bold">{room.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--saans-text-secondary)]">
                    {room.tip}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* Right: CADR Calculator + Plants vs Purifier Fact Check */}
        <aside className="space-y-6 lg:col-span-5">
          <section aria-labelledby="cadr-heading" className="saans-card p-6">
            <div className="flex items-center gap-2 text-[var(--saans-accent)]">
              <SlidersHorizontal size={22} weight="regular" aria-hidden="true" />
              <h2 id="cadr-heading" className="text-xl font-bold text-[var(--saans-text)]">
                {dict.indoor.cadrHeading}
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex flex-col justify-between gap-1.5">
                <label htmlFor="cadr-length" className="block text-xs font-semibold">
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
                  className="saans-control min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-base tabular-nums"
                />
              </div>

              <div className="flex flex-col justify-between gap-1.5">
                <label htmlFor="cadr-width" className="block text-xs font-semibold">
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
                  className="saans-control min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-base tabular-nums"
                />
              </div>

              <div className="flex flex-col justify-between gap-1.5">
                <label htmlFor="cadr-ceiling" className="block text-xs font-semibold">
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
                  className="saans-control min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-base tabular-nums"
                />
              </div>
            </div>

            <div className="saans-card-nested mt-5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-[var(--saans-text-muted)]">
                  {dict.indoor.requiredCadr}
                </span>
                <span className="rounded-full bg-[var(--saans-saffron)] px-2.5 py-0.5 text-xs font-semibold text-[var(--saans-saffron-fg)]">
                  {dict.today.estimateTag}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
                <p className="font-display text-2xl font-bold tabular-nums sm:text-3xl">
                  {cadr.requiredCadrM3h} m³/h
                </p>
                <span className="rounded-full border border-[var(--saans-border)] bg-[var(--saans-surface)] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--saans-text-secondary)]">
                  {cadr.requiredCadrCfm} CFM
                </span>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="min-w-0">
                  <dt className="text-xs text-[var(--saans-text-muted)]">
                    {dict.indoor.recommendedAch}
                  </dt>
                  <dd className="break-words font-semibold tabular-nums">
                    {cadr.recommendedAch} ACH · {cadr.areaSqM} m²
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[var(--saans-text-muted)]">
                    {dict.indoor.diyEquivalent}
                  </dt>
                  <dd className="break-words font-semibold tabular-nums">
                    {cadr.diyBoxFansNeeded} × MERV-13 {language === 'hi' ? 'फैन' : 'fan(s)'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[var(--saans-text-muted)]">
                    {dict.indoor.runningCost}
                  </dt>
                  <dd className="break-words font-semibold tabular-nums">
                    ~{cadr.estimatedWatts}W · ₹{cadr.estimatedDailyElectricityInr}/
                    {language === 'hi' ? 'दिन' : 'd'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[var(--saans-text-muted)]">
                    {dict.indoor.filterCadence}
                  </dt>
                  <dd className="break-words font-semibold tabular-nums">
                    {language === 'hi'
                      ? `हर ${cadr.filterChangeMonths} माह`
                      : `Every ${cadr.filterChangeMonths} mo`}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <section aria-labelledby="plants-myth-heading" className="saans-card p-6">
            <div className="flex items-center gap-2 text-[var(--saans-accent)]">
              <Plant size={22} weight="regular" aria-hidden="true" />
              <h2 id="plants-myth-heading" className="text-lg font-bold text-[var(--saans-text)]">
                {dict.indoor.plantsMythHeading}
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--saans-text-secondary)]">
              {dict.indoor.plantsMythBody}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
