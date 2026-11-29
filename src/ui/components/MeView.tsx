import type { Language } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import type { UiPrefs } from '../storage/offlineCache';
import { BookOpen, ShieldCheck, Trash } from './Icons';

interface MeViewProps {
  dict: TranslationDict;
  prefs: UiPrefs;
  hasProfile: boolean;
  onChangeLanguage: (lang: Language) => void;
  onChangeTheme: (theme: UiPrefs['theme']) => void;
  onChangeTextScale: (scale: UiPrefs['textScale']) => void;
  onEditProfile: () => void;
  onRequestDeleteAll: () => void;
  onOpenSources: () => void;
}

const SCALE_STEPS: readonly UiPrefs['textScale'][] = ['100', '130', '165', '200'];

export function MeView({
  dict,
  prefs,
  hasProfile,
  onChangeLanguage,
  onChangeTheme,
  onChangeTextScale,
  onEditProfile,
  onRequestDeleteAll,
  onOpenSources,
}: MeViewProps) {
  const scaleIdx = Math.max(0, SCALE_STEPS.indexOf(prefs.textScale));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">{dict.me.heading}</h1>
        <p className="mt-1 text-base text-[var(--saans-text-secondary)]">{dict.me.subheading}</p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="appearance-heading"
          className="saans-card space-y-5 p-6 lg:col-span-7"
        >
          <h2 id="appearance-heading" className="text-xl font-bold">
            {dict.me.appearanceHeading}
          </h2>

          <div>
            <p className="text-sm font-semibold">{dict.header.languageLabel}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={prefs.language === 'en'}
                onClick={() => onChangeLanguage('en')}
                className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold ${
                  prefs.language === 'en'
                    ? 'border-transparent bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                    : 'border-[var(--saans-border)] bg-[var(--saans-surface-alt)]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={prefs.language === 'hi'}
                onClick={() => onChangeLanguage('hi')}
                className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold ${
                  prefs.language === 'hi'
                    ? 'border-transparent bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                    : 'border-[var(--saans-border)] bg-[var(--saans-surface-alt)]'
                }`}
              >
                हिंदी (Hindi)
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold">{dict.me.themeLabel}</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={dict.me.themeLabel}>
              {(
                [
                  ['system', dict.header.themeSystem],
                  ['light', dict.header.themeLight],
                  ['dark', dict.header.themeDark],
                  ['black', dict.header.themeBlack],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={prefs.theme === id}
                  onClick={() => onChangeTheme(id)}
                  className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold ${
                    prefs.theme === id
                      ? 'border-transparent bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                      : 'border-[var(--saans-border)] bg-[var(--saans-surface-alt)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="me-text-scale" className="text-sm font-semibold">
                {dict.header.textSizeLabel}
              </label>
              <span className="text-sm font-bold tabular-nums">{prefs.textScale}%</span>
            </div>
            <input
              id="me-text-scale"
              type="range"
              min={0}
              max={3}
              step={1}
              value={scaleIdx}
              onChange={(e) => {
                const next = SCALE_STEPS[Number(e.target.value)] ?? '100';
                onChangeTextScale(next);
              }}
              className="mt-2 h-3 w-full cursor-pointer accent-[var(--saans-accent)]"
            />
            <div className="mt-1 flex justify-between text-xs text-[var(--saans-text-muted)]">
              <span>100%</span>
              <span>130%</span>
              <span>165%</span>
              <span>200%</span>
            </div>
          </div>
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section aria-labelledby="voice-a11y-heading" className="saans-card p-6">
            <h2 id="voice-a11y-heading" className="text-xl font-bold">
              {dict.me.voiceHeading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--saans-text-secondary)]">
              {dict.me.voiceNote}
            </p>
          </section>

          <section aria-labelledby="me-privacy-heading" className="saans-card space-y-4 p-6">
            <div className="flex items-center gap-2 text-[var(--saans-accent)]">
              <ShieldCheck size={22} aria-hidden="true" />
              <h2 id="me-privacy-heading" className="text-xl font-bold text-[var(--saans-text)]">
                {dict.me.privacyHeading}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[var(--saans-text-secondary)]">
              {dict.me.privacySummary}
            </p>

            <div className="flex flex-wrap gap-3">
              {hasProfile && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="saans-control min-h-[44px] border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-4 text-sm font-semibold"
                >
                  {dict.header.editProfile}
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSources}
                className="saans-control inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--saans-border)] bg-[var(--saans-teal-50)] px-4 text-sm font-semibold text-[var(--saans-accent)]"
              >
                <BookOpen size={18} aria-hidden="true" />
                {dict.nav.sources}
              </button>

              <button
                type="button"
                onClick={onRequestDeleteAll}
                className="saans-control saans-danger-surface inline-flex min-h-[44px] items-center gap-1.5 px-4 text-sm font-semibold"
              >
                <Trash size={18} aria-hidden="true" />
                {dict.header.deleteData}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
