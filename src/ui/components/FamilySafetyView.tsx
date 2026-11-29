import type { DailyPlan } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';

interface FamilySafetyViewProps {
  dict: TranslationDict;
  plan: DailyPlan;
}

export function FamilySafetyView({ dict, plan }: FamilySafetyViewProps) {
  const { familyAdvisory } = plan;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">{dict.family.heading}</h1>
          {familyAdvisory.active && (
            <span className="rounded-full bg-[var(--saans-accent)] px-3 py-0.5 text-xs font-bold text-[var(--saans-accent-fg)]">
              ACTIVE
            </span>
          )}
        </div>
        <p className="mt-2 text-base font-medium">{familyAdvisory.headline}</p>
        <p className="mt-2 text-sm text-[var(--saans-text-muted)]">{dict.family.stricterNote}</p>
      </header>

      <section aria-labelledby="family-groups-heading" className="space-y-3">
        <h2 id="family-groups-heading" className="text-lg font-bold">
          {dict.family.groupTipsHeading}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {familyAdvisory.groupTips.map((item) => (
            <article
              key={item.group}
              className="rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-4 shadow-sm"
            >
              <h3 className="text-base font-bold">{item.group}</h3>
              <p className="mt-1.5 text-sm leading-relaxed">{item.advice}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="doctor-redflags-heading"
        className="rounded-2xl border border-rose-500/60 bg-rose-50 p-5 text-rose-950 dark:bg-rose-950/60 dark:text-rose-100"
      >
        <h2 id="doctor-redflags-heading" className="text-lg font-bold">
          {dict.family.doctorHeading}
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">
          {familyAdvisory.whenToSeeDoctor.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="medical-disclaimer-heading"
        className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] p-4"
      >
        <h2 id="medical-disclaimer-heading" className="text-sm font-bold">
          {dict.family.disclaimerHeading}
        </h2>
        <p className="mt-1 text-sm text-[var(--saans-text-muted)]">{familyAdvisory.disclaimer}</p>
      </section>
    </div>
  );
}
