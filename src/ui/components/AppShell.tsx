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
  onToggleTheme,
  onChangeTextScale,
  onEditProfile,
  showDeleteModal,
  onCloseDeleteModal,
  onConfirmDeleteAll,
  children,
}: AppShellProps) {
  const [railExpanded, setRailExpanded] = useState(false);

  const mobileTabs: Array<{ id: AppRouteTab; label: string; icon: ReactNode; raised?: boolean }> = [
    { id: 'today', label: dict.nav.today, icon: <ShieldCheck size={22} aria-hidden="true" /> },
    { id: 'indoor', label: dict.nav.indoor, icon: <House size={22} aria-hidden="true" /> },
    {
      id: 'ask',
      label: dict.nav.ask,
      icon: <ChatCircleText size={24} aria-hidden="true" />,
      raised: true,
    },
    { id: 'diary', label: dict.nav.diary, icon: <ChartBar size={22} aria-hidden="true" /> },
    { id: 'me', label: dict.nav.me, icon: <UserCircle size={22} aria-hidden="true" /> },
  ];

  const desktopItems: Array<{ id: AppRouteTab; label: string; icon: ReactNode }> = [
    { id: 'today', label: dict.nav.today, icon: <ShieldCheck size={22} aria-hidden="true" /> },
    { id: 'indoor', label: dict.nav.indoor, icon: <House size={22} aria-hidden="true" /> },
    { id: 'ask', label: dict.nav.ask, icon: <ChatCircleText size={22} aria-hidden="true" /> },
    { id: 'diary', label: dict.nav.diary, icon: <ChartBar size={22} aria-hidden="true" /> },
    { id: 'family', label: dict.nav.family, icon: <UsersThree size={22} aria-hidden="true" /> },
    { id: 'sources', label: dict.nav.sources, icon: <BookOpen size={22} aria-hidden="true" /> },
    { id: 'me', label: dict.nav.me, icon: <UserCircle size={22} aria-hidden="true" /> },
  ];

  const bandMeta = aqi ? getAqiBandMeta(aqi.category) : null;
  const bandLabel = bandMeta ? (prefs.language === 'hi' ? bandMeta.labelHi : bandMeta.labelEn) : '';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <a href="#main-content" className="skip-link">
        {dict.skipToContent}
      </a>

      {/* Desktop Left Rail (88px collapsed, 240px pinned/expanded) */}
      {hasProfile && (
        <aside
          aria-label="Sidebar navigation"
          className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:border-r lg:border-[var(--saans-border)] lg:bg-[var(--saans-surface)] lg:p-3 ${
            railExpanded ? 'lg:w-[240px]' : 'lg:w-[88px]'
          }`}
        >
          <div className="flex items-center justify-between px-2 py-2">
            <span className="font-display text-lg font-bold tracking-tight">
              {railExpanded ? dict.appName : 'S'}
            </span>
            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              aria-expanded={railExpanded}
              aria-label={railExpanded ? dict.nav.collapseRail : dict.nav.expandRail}
              className="saans-control inline-flex min-h-[40px] min-w-[40px] items-center justify-center bg-[var(--saans-surface-alt)]"
            >
              <List size={20} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Primary navigation" className="mt-4 flex flex-1 flex-col gap-1.5">
            {desktopItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className={`saans-control flex min-h-[44px] items-center gap-3 px-3 py-2 text-sm font-semibold ${
                    railExpanded ? 'justify-start' : 'flex-col justify-center gap-0.5 text-[11px]'
                  } ${
                    active
                      ? 'bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                      : 'text-[var(--saans-text)] hover:bg-[var(--saans-surface-alt)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Slim frosted top bar (approximates frosted glass via CSS backdrop-filter with solid fallback) */}
        <header className="saans-glass-nav sticky top-0 z-30 border-b border-[var(--saans-border)]">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight lg:hidden">
                {dict.appName}
              </span>
              {aqi && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--saans-surface-alt)] px-3 text-xs font-semibold"
                >
                  <MapPin size={16} aria-hidden="true" />
                  <span>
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
                  AQI {aqi.aqi} · {bandLabel}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeLanguage(prefs.language === 'en' ? 'hi' : 'en')}
                className="saans-control min-h-[44px] border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 text-xs font-semibold sm:text-sm"
              >
                {prefs.language === 'en' ? 'Language: हिंदी' : 'भाषा: English'}
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-pressed={isDarkActive}
                aria-label={isDarkActive ? dict.header.themeLight : dict.header.themeDark}
                className="saans-control inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--saans-border)] bg-[var(--saans-surface)]"
              >
                {isDarkActive ? (
                  <Sun size={20} weight="regular" aria-hidden="true" />
                ) : (
                  <Moon size={20} weight="regular" aria-hidden="true" />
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
                className="saans-control hidden min-h-[44px] border border-[var(--saans-border)] bg-[var(--saans-surface)] px-2 text-xs font-semibold sm:block"
              >
                <option value="100">100%</option>
                <option value="130">130%</option>
                <option value="165">165%</option>
                <option value="200">200%</option>
              </select>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6">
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
          className="saans-glass-nav fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 items-center border-t border-[var(--saans-border)] px-2 lg:hidden"
        >
          {mobileTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(tab.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold ${
                  tab.raised
                    ? active
                      ? '-mt-4 bg-[var(--saans-accent)] text-[var(--saans-accent-fg)] shadow-lg py-1.5'
                      : '-mt-4 bg-[var(--saans-surface)] text-[var(--saans-accent)] shadow-md border border-[var(--saans-border)] py-1.5'
                    : active
                      ? 'text-[var(--saans-accent)]'
                      : 'text-[var(--saans-text-muted)]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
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
            className="saans-control min-h-[44px] bg-[var(--saans-surface-alt)] px-4 text-sm font-semibold"
          >
            {dict.header.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onCloseDeleteModal();
              onConfirmDeleteAll();
            }}
            className="saans-control min-h-[44px] bg-[#8A1F13] px-4 text-sm font-semibold text-white"
          >
            {dict.header.deleteConfirmYes}
          </button>
        </div>
      </SheetModal>
    </div>
  );
}
