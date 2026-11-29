import type { DailyPlan } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import { FirstAidKit, ShieldCheck } from './Icons';

interface FamilySafetyViewProps {
  dict: TranslationDict;
  plan: DailyPlan;
}

export function FamilySafetyView({ dict, plan }: FamilySafetyViewProps) {
  const { familyAdvisory } = plan;

  return (
    <div className="space-y-6">
      <header className="saans-card p-6">
        <div className="flex flex-wrap items-center gap-3">
          <ShieldCheck
            size={28}
            weight="regular"
            className="text-[var(--saans-accent)]"
            aria-hidden="true"
          />
          <h1 className="text-3xl font-bold">{dict.family.heading}</h1>
          {familyAdvisory.active && (
            <span className="rounded-full bg-[var(--saans-saffron)] px-3 py-1 text-xs font-bold text-[var(--saans-saffron-fg)]">
              ACTIVE
            </span>
          )}
        </div>
        <p className="mt-2 text-lg font-medium">{familyAdvisory.headline}</p>
        <p className="mt-1.5 text-sm text-[var(--saans-text-secondary)]">
          {dict.family.stricterNote}
        </p>
        <p className="mt-4 rounded-[14px] bg-[#F9C9C0] px-4 py-3 text-sm font-semibold text-[#8A1F13]">
          {dict.family.doctorBanner}
        </p>
      </header>

      <section aria-labelledby="family-groups-heading" className="space-y-3">
        <h2 id="family-groups-heading" className="text-xl font-bold">
          {dict.family.groupTipsHeading}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {familyAdvisory.groupTips.map((item) => (
            <article key={item.group} className="saans-card p-5">
              <h3 className="text-lg font-bold">{item.group}</h3>
              <p className="mt-2 text-base leading-relaxed text-[var(--saans-text-secondary)]">
                {item.advice}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="doctor-redflags-heading"
        className="rounded-[28px] bg-[#F9C9C0] p-6 text-[#8A1F13]"
      >
        <div className="flex items-center gap-2">
          <FirstAidKit size={22} weight="regular" aria-hidden="true" />
          <h2 id="doctor-redflags-heading" className="text-xl font-bold">
            {dict.family.doctorHeading}
          </h2>
        </div>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm font-medium">
          {familyAdvisory.whenToSeeDoctor.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="medical-disclaimer-heading" className="saans-card-nested p-5">
        <h2 id="medical-disclaimer-heading" className="text-sm font-bold">
          {dict.family.disclaimerHeading}
        </h2>
        <p className="mt-1 text-sm text-[var(--saans-text-secondary)]">
          {familyAdvisory.disclaimer}
        </p>
      </section>
    </div>
  );
}
