import { useState, type ReactNode } from 'react';
import { getAqiBandMeta } from '../../domain/aqi';
import type { AqiSnapshot, Language } from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import type { UiPrefs } from '../storage/offlineCache';
import {
  AqiCategoryIcon,
  BookOpen,
  ChartBar,
  ChatCircleText,
  House,
  List,
  MapPin,
  Moon,
  ShieldCheck,
  Sun,
  UserCircle,
  UsersThree,
} from './Icons';
import { SheetModal } from './Primitives';

export type AppRouteTab = 'today' | 'indoor' | 'ask' | 'diary' | 'family' | 'sources' | 'me';

interface AppShellProps {
  dict: TranslationDict;
  prefs: UiPrefs;
  isDarkActive: boolean;
  hasProfile: boolean;
  activeTab: AppRouteTab;
  aqi: AqiSnapshot | null;
  onSelectTab: (tab: AppRouteTab) => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeTheme: (theme: UiPrefs['theme']) => void;
  onToggleTheme: () => void;
  onChangeTextScale: (scale: UiPrefs['textScale']) => void;
  onEditProfile: () => void;
  showDeleteModal: boolean;
  onCloseDeleteModal: () => void;
  onConfirmDeleteAll: () => void;
  children: ReactNode;
}

export function AppShell({
  dict,
  prefs,
  isDarkActive,
  hasProfile,
  activeTab,
  aqi,
  onSelectTab,
  onChangeLanguage,
  onChangeTheme,
  onToggleTheme,
  onChangeTextScale,
  onEditProfile,
  showDeleteModal,
  onCloseDeleteModal,
  onConfirmDeleteAll,
  children,
}: AppShellProps) {
  const [railExpanded, setRailExpanded] = useState(true);

  const mobileTabs: Array<{ id: AppRouteTab; label: string; icon: ReactNode; raised?: boolean }> = [
    { id: 'today', label: dict.nav.today, icon: <ShieldCheck size={22} aria-hidden="true" /> },
    { id: 'indoor', label: dict.nav.indoor, icon: <House size={22} aria-hidden="true" /> },
    {
      id: 'ask',
      label: dict.nav.ask,
      icon: <ChatCircleText size={22} aria-hidden="true" />,
      raised: true,
    },
    { id: 'diary', label: dict.nav.diary, icon: <ChartBar size={22} aria-hidden="true" /> },
    { id: 'me', label: dict.nav.me, icon: <UserCircle size={22} aria-hidden="true" /> },
  ];

  const desktopItems: Array<{ id: AppRouteTab; label: string; icon: ReactNode }> = [
    { id: 'today', label: dict.nav.today, icon: <ShieldCheck size={20} aria-hidden="true" /> },
    { id: 'indoor', label: dict.nav.indoor, icon: <House size={20} aria-hidden="true" /> },
    { id: 'ask', label: dict.nav.ask, icon: <ChatCircleText size={20} aria-hidden="true" /> },
    { id: 'diary', label: dict.nav.diary, icon: <ChartBar size={20} aria-hidden="true" /> },
    { id: 'family', label: dict.nav.family, icon: <UsersThree size={20} aria-hidden="true" /> },
    { id: 'sources', label: dict.nav.sources, icon: <BookOpen size={20} aria-hidden="true" /> },
    { id: 'me', label: dict.nav.me, icon: <UserCircle size={20} aria-hidden="true" /> },
  ];

  const bandMeta = aqi ? getAqiBandMeta(aqi.category) : null;
  const bandLabel = bandMeta ? (prefs.language === 'hi' ? bandMeta.labelHi : bandMeta.labelEn) : '';

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <a href="#main-content" className="skip-link">
        {dict.skipToContent}
      </a>

      {/* Desktop Left Sidebar (228px expanded by default on desktop, 84px collapsed) */}
      {hasProfile && (
        <aside
          aria-label="Sidebar navigation"
          className={`hidden lg:flex lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--saans-border)] lg:bg-[var(--saans-surface)] lg:p-3.5 ${
            railExpanded ? 'lg:w-[228px]' : 'lg:w-[84px]'
          }`}
        >
          <div
            className={`flex items-center gap-2 py-1 ${
              railExpanded ? 'justify-between px-1.5' : 'flex-col justify-center gap-2.5'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]">
                <ShieldCheck size={20} weight="regular" aria-hidden="true" />
              </span>
              {railExpanded && (
                <span className="font-display truncate text-lg font-bold tracking-tight">
                  {dict.appName}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              aria-expanded={railExpanded}
              aria-label={railExpanded ? dict.nav.collapseRail : dict.nav.expandRail}
              className="saans-control inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] hover:opacity-90"
            >
              <List size={18} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Primary navigation" className="mt-5 flex flex-1 flex-col gap-1.5">
            {desktopItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className={`saans-control flex min-h-[44px] items-center gap-3 px-3 py-2 text-sm font-semibold ${
                    railExpanded
                      ? 'justify-start'
                      : 'flex-col justify-center gap-1 px-1 text-[11px]'
                  } ${
                    active
                      ? 'bg-[var(--saans-accent)] text-[var(--saans-accent-fg)] shadow-sm'
                      : 'text-[var(--saans-text)] hover:bg-[var(--saans-surface-alt)]'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {railExpanded && (
            <div className="saans-card-nested mt-4 p-3 text-xs text-[var(--saans-text-muted)]">
              WHO · CPCB · GRAP · EPA
            </div>
          )}
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-0">
        {/* Desktop & Mobile Top Bar */}
        <header className="saans-glass-nav sticky top-0 z-30 border-b border-[var(--saans-border)]">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <div
                className={`flex items-center gap-2 ${hasProfile ? 'lg:hidden' : 'inline-flex'}`}
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]">
                  <ShieldCheck size={18} weight="regular" aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-bold tracking-tight">
                  {dict.appName}
                </span>
              </div>

              {aqi && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="saans-control inline-flex min-h-[40px] max-w-full items-center gap-1.5 border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-3 text-xs font-semibold sm:text-sm"
                >
                  <MapPin size={16} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {aqi.location.wardName
                      ? `${aqi.location.cityName} · ${aqi.location.wardName}`
                      : aqi.location.cityName}
                  </span>
                </button>
              )}

              {aqi && (
                <span
                  data-aqi-band={aqi.category}
                  className="aqi-band-badge hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums sm:inline-flex"
                >
                  <AqiCategoryIcon category={aqi.category} size={16} />
                  <span>
                    AQI {aqi.aqi} · {bandLabel}
                  </span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeLanguage(prefs.language === 'en' ? 'hi' : 'en')}
                className="saans-control min-h-[40px] border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 text-xs font-semibold sm:text-sm"
              >
                {prefs.language === 'en' ? 'Language: हिंदी' : 'भाषा: English'}
              </button>

              <label htmlFor="header-theme-select" className="sr-only">
                {dict.me.themeLabel}
              </label>
              <select
                id="header-theme-select"
                aria-label={dict.me.themeLabel}
                value={prefs.theme}
                onChange={(e) => onChangeTheme(e.target.value as UiPrefs['theme'])}
                className="saans-control hidden min-h-[40px] border border-[var(--saans-border)] bg-[var(--saans-surface)] px-2.5 text-xs font-semibold md:block"
              >
                <option value="system">{dict.header.themeSystem}</option>
                <option value="light">{dict.header.themeLight}</option>
                <option value="dark">{dict.header.themeDark}</option>
                <option value="black">{dict.header.themeBlack}</option>
              </select>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-pressed={isDarkActive}
                aria-label={isDarkActive ? dict.header.themeLight : dict.header.themeDark}
                className="saans-control inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-[var(--saans-border)] bg-[var(--saans-surface)]"
              >
                {isDarkActive ? (
                  <Sun size={18} weight="regular" aria-hidden="true" />
                ) : (
                  <Moon size={18} weight="regular" aria-hidden="true" />
                )}
              </button>

              <label htmlFor="text-scale-select" className="sr-only">
                {dict.header.textSizeLabel}
              </label>
              <select
                id="text-scale-select"
                aria-label={dict.header.textSizeLabel}
                value={prefs.textScale}
                onChange={(e) => onChangeTextScale(e.target.value as UiPrefs['textScale'])}
                className="saans-control hidden min-h-[40px] border border-[var(--saans-border)] bg-[var(--saans-surface)] px-2 text-xs font-semibold sm:block"
              >
                <option value="100">100%</option>
                <option value="130">130%</option>
                <option value="165">165%</option>
                <option value="200">200%</option>
              </select>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>

        <footer className="border-t border-[var(--saans-border)] px-4 py-4 text-center text-xs text-[var(--saans-text-muted)]">
          {dict.appName} · {dict.landing.disclaimerLine} · WHO / CPCB / GRAP / EPA
        </footer>
      </div>

      {/* Mobile Bottom Tab Bar (under 1024px) */}
      {hasProfile && (
        <nav
          aria-label="Mobile navigation"
          className="saans-glass-nav fixed inset-x-0 bottom-0 z-40 grid h-[68px] grid-cols-5 items-center gap-1 border-t border-[var(--saans-border)] px-2 lg:hidden"
        >
          {mobileTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(tab.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[11px] font-semibold ${
                  tab.raised
                    ? active
                      ? 'bg-[var(--saans-accent)] text-[var(--saans-accent-fg)] shadow-md'
                      : 'border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] text-[var(--saans-accent)]'
                    : active
                      ? 'text-[var(--saans-accent)]'
                      : 'text-[var(--saans-text-muted)]'
                }`}
              >
                {tab.icon}
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <SheetModal
        open={showDeleteModal}
        title={dict.header.deleteConfirmTitle}
        onClose={onCloseDeleteModal}
        closeLabel={dict.header.cancel}
      >
        <p className="text-sm text-[var(--saans-text-secondary)]">
          {dict.header.deleteConfirmBody}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCloseDeleteModal}
            className="saans-control min-h-[44px] border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-4 text-sm font-semibold"
          >
            {dict.header.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onCloseDeleteModal();
              onConfirmDeleteAll();
            }}
            className="saans-control saans-danger-surface min-h-[44px] px-4 text-sm font-semibold"
          >
            {dict.header.deleteConfirmYes}
          </button>
        </div>
      </SheetModal>
    </div>
  );
}
