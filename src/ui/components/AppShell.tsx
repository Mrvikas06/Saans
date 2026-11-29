import { useEffect, useState, type ReactNode } from 'react';
import type { Language } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import type { UiPrefs } from '../storage/offlineCache';

export type AppTab = 'today' | 'indoor' | 'family' | 'chat' | 'community';

interface AppShellProps {
  dict: TranslationDict;
  prefs: UiPrefs;
  hasProfile: boolean;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onChangeTextScale: (scale: UiPrefs['textScale']) => void;
  onEditProfile: () => void;
  onConfirmDeleteAll: () => void;
  children: ReactNode;
}

export function AppShell({
  dict,
  prefs,
  hasProfile,
  activeTab,
  onSelectTab,
  onChangeLanguage,
  onToggleTheme,
  onChangeTextScale,
  onEditProfile,
  onConfirmDeleteAll,
  children,
}: AppShellProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    if (!showDeleteModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowDeleteModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDeleteModal]);

  const tabs: Array<{ id: AppTab; label: string }> = [
    { id: 'today', label: dict.nav.today },
    { id: 'indoor', label: dict.nav.indoor },
    { id: 'family', label: dict.nav.family },
    { id: 'chat', label: dict.nav.chat },
    { id: 'community', label: dict.nav.community },
  ];

  const isDarkActive = prefs.theme === 'dark';

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">
        {dict.skipToContent}
      </a>

      <header className="border-b border-[var(--saans-border)] bg-[var(--saans-surface)]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <span className="text-xl font-extrabold tracking-tight">{dict.appName}</span>
            <p className="text-xs text-[var(--saans-text-muted)]">{dict.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeLanguage(prefs.language === 'en' ? 'hi' : 'en')}
              aria-label={dict.header.languageLabel}
              className="min-h-[44px] rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-3 py-1.5 text-sm font-semibold hover:opacity-90"
            >
              {prefs.language === 'en' ? 'हिंदी' : 'English'}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={isDarkActive}
              className="min-h-[44px] rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-1.5 text-sm font-medium hover:bg-[var(--saans-surface-alt)]"
            >
              {isDarkActive ? dict.header.themeLight : dict.header.themeDark}
            </button>

            <label htmlFor="text-scale-select" className="sr-only">
              {dict.header.textSizeLabel}
            </label>
            <select
              id="text-scale-select"
              aria-label={dict.header.textSizeLabel}
              value={prefs.textScale}
              onChange={(e) => onChangeTextScale(e.target.value as UiPrefs['textScale'])}
              className="min-h-[44px] rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-2.5 py-1.5 text-sm font-medium"
            >
              <option value="100">100%</option>
              <option value="130">130%</option>
              <option value="165">165%</option>
              <option value="200">200%</option>
            </select>

            {hasProfile && (
              <>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="min-h-[44px] rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-1.5 text-sm font-medium hover:bg-[var(--saans-surface-alt)]"
                >
                  {dict.header.editProfile}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="min-h-[44px] rounded-lg border border-rose-500/50 px-3 py-1.5 text-sm font-medium text-rose-800 hover:bg-rose-50 dark:text-rose-200 dark:hover:bg-rose-950"
                >
                  {dict.header.deleteData}
                </button>
              </>
            )}
          </div>
        </div>

        {hasProfile && (
          <nav
            aria-label="Primary navigation"
            className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-4 pb-2"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectTab(tab.id)}
                  className={`min-h-[44px] shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                      : 'text-[var(--saans-text)] hover:bg-[var(--saans-surface-alt)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        {children}
      </main>

      <footer className="border-t border-[var(--saans-border)] bg-[var(--saans-surface)] px-4 py-4 text-center text-xs text-[var(--saans-text-muted)]">
        {dict.appName} · WHO / CPCB / GRAP / EPA grounded guidance · Zero third-party trackers
      </footer>

      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-6 shadow-xl">
            <h2 id="delete-modal-title" className="text-lg font-bold">
              {dict.header.deleteConfirmTitle}
            </h2>
            <p className="mt-2 text-sm text-[var(--saans-text-muted)]">
              {dict.header.deleteConfirmBody}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="min-h-[44px] rounded-xl border border-[var(--saans-border)] px-4 py-2 text-sm font-semibold"
              >
                {dict.header.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  onConfirmDeleteAll();
                }}
                className="min-h-[44px] rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800"
              >
                {dict.header.deleteConfirmYes}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
