import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';
import type {
  AqiSnapshot,
  DailyPlan,
  HouseholdProfile,
  Language,
  PlanAction,
  SmogDiaryEntry,
} from '../domain/schemas';
import { AppShell, type AppRouteTab } from './components/AppShell';
import { TodaySkeleton } from './components/Primitives';
import { useSpeech } from './hooks/useSpeech';
import { getTranslationDict } from './i18n/useTranslation';
import {
  appendDiaryEntry,
  clearDiaryEntries,
  deleteAllLocalData,
  loadCachedPlanBundle,
  loadDiaryEntries,
  loadProfile,
  loadUiPrefs,
  saveCachedPlanBundle,
  saveProfile,
  saveUiPrefs,
  type UiPrefs,
} from './storage/offlineCache';

const loadMotionFeatures = () => import('motion/react').then((m) => m.domAnimation);

const LandingView = lazy(() =>
  import('./components/LandingView').then((m) => ({ default: m.LandingView }))
);
const OnboardingWizard = lazy(() =>
  import('./components/OnboardingWizard').then((m) => ({ default: m.OnboardingWizard }))
);
const TodayView = lazy(() =>
  import('./components/TodayView').then((m) => ({ default: m.TodayView }))
);
const IndoorCoachView = lazy(() =>
  import('./components/IndoorCoachView').then((m) => ({ default: m.IndoorCoachView }))
);
const FamilySafetyView = lazy(() =>
  import('./components/FamilySafetyView').then((m) => ({ default: m.FamilySafetyView }))
);
const ChatView = lazy(() => import('./components/ChatView').then((m) => ({ default: m.ChatView })));
const CommunityView = lazy(() =>
  import('./components/CommunityView').then((m) => ({ default: m.CommunityView }))
);
const SourcesView = lazy(() =>
  import('./components/SourcesView').then((m) => ({ default: m.SourcesView }))
);
const MeView = lazy(() => import('./components/MeView').then((m) => ({ default: m.MeView })));

interface PlanBundleResponse {
  aqi: AqiSnapshot;
  plan: DailyPlan;
}

type RouteKind = { view: 'landing' } | { view: 'start' } | { view: 'app'; tab: AppRouteTab };

function resolveInitialRoute(hasProfile: boolean): RouteKind {
  if (typeof window === 'undefined') {
    return hasProfile ? { view: 'app', tab: 'today' } : { view: 'landing' };
  }
  const path = window.location.pathname.toLowerCase();
  if (path === '/start') return { view: 'start' };
  if (path === '/sources') return { view: 'app', tab: 'sources' };
  if (path === '/me') return { view: 'app', tab: 'me' };
  if (!hasProfile) return { view: 'landing' };
  if (path === '/indoor') return { view: 'app', tab: 'indoor' };
  if (path === '/ask') return { view: 'app', tab: 'ask' };
  if (path === '/diary') return { view: 'app', tab: 'diary' };
  if (path === '/family') return { view: 'app', tab: 'family' };
  return { view: 'app', tab: 'today' };
}

function routeToPath(route: RouteKind): string {
  if (route.view === 'landing') return '/';
  if (route.view === 'start') return '/start';
  if (route.tab === 'today') return '/today';
  return `/${route.tab}`;
}

export function App() {
  const [prefs, setPrefs] = useState<UiPrefs>(() => loadUiPrefs());
  const [profile, setProfile] = useState<HouseholdProfile | null>(() => loadProfile());
  const [route, setRoute] = useState<RouteKind>(() => resolveInitialRoute(loadProfile() !== null));
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string>('');

  const initialCache = useMemo(() => loadCachedPlanBundle(), []);
  const [aqi, setAqi] = useState<AqiSnapshot | null>(initialCache?.aqi ?? null);
  const [plan, setPlan] = useState<DailyPlan | null>(initialCache?.plan ?? null);
  const [savedAtIso, setSavedAtIso] = useState<string>(initialCache?.savedAtIso ?? '');

  const [diaryEntries, setDiaryEntries] = useState<SmogDiaryEntry[]>(() => loadDiaryEntries());
  const [isLoading, setIsLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [fetchError, setFetchError] = useState('');
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const { isSpeaking, speak, stopSpeaking } = useSpeech();
  const dict = useMemo(() => getTranslationDict(prefs.language), [prefs.language]);
  const isDarkActive =
    prefs.theme === 'dark' ||
    prefs.theme === 'black' ||
    (prefs.theme === 'system' && systemPrefersDark);

  const navigate = useCallback((nextRoute: RouteKind) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      const targetPath = routeToPath(nextRoute);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveInitialRoute(loadProfile() !== null));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = prefs.language;
    root.setAttribute('data-text-scale', prefs.textScale);
    if (prefs.theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', prefs.theme);
    }
    saveUiPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const fetchLatestPlan = useCallback(async (targetProfile: HouseholdProfile) => {
    setIsLoading(true);
    setFetchError('');
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: targetProfile }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as PlanBundleResponse;
      const nowIso = new Date().toISOString();
      setAqi(data.aqi);
      setPlan(data.plan);
      setSavedAtIso(nowIso);
      setIsOffline(false);
      saveCachedPlanBundle(data.aqi, data.plan, nowIso);
    } catch {
      setIsOffline(true);
      const cached = loadCachedPlanBundle();
      if (cached) {
        setAqi(cached.aqi);
        setPlan(cached.plan);
        setSavedAtIso(cached.savedAtIso);
      } else {
        setFetchError(
          targetProfile.language === 'hi'
            ? 'लाइव डेटा लोड नहीं हो सका। कृपया इंटरनेट जांचें और पुनः प्रयास करें।'
            : 'Unable to fetch live AQI plan while offline with no cached plan yet.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile && route.view === 'app') {
      void fetchLatestPlan(profile);
    }
  }, [profile, route.view, fetchLatestPlan]);

  function handleOnboardingComplete(newProfile: HouseholdProfile) {
    const synced: HouseholdProfile = { ...newProfile, language: prefs.language };
    saveProfile(synced);
    setProfile(synced);
    navigate({ view: 'app', tab: 'today' });
    void fetchLatestPlan(synced);
  }

  function handleLanguageChange(nextLang: Language) {
    setPrefs((prev) => ({ ...prev, language: nextLang }));
    if (profile) {
      const updated = { ...profile, language: nextLang };
      saveProfile(updated);
      setProfile(updated);
    }
  }

  function handleToggleTheme() {
    setPrefs((prev) => ({
      ...prev,
      theme: isDarkActive ? 'light' : 'dark',
    }));
  }

  function handleLogAction(action: PlanAction) {
    const entry: SmogDiaryEntry = {
      id: `${action.id}-${Date.now()}`,
      dateIso: new Date().toISOString(),
      actionId: action.id,
      actionTitle: action.title,
      slot: action.slot,
      exposureReductionPct: action.impact.exposureReductionPct,
      pm25AvoidedUg: action.impact.pm25AvoidedUg,
      co2eAvoidedGrams: action.impact.co2eAvoidedGrams,
      pmEmittedAvoidedMg: action.impact.pmEmittedAvoidedMg,
      costDeltaInr: action.impact.costDeltaInr,
    };
    setDiaryEntries(appendDiaryEntry(entry));
  }

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const loggedActionIdsToday = useMemo(
    () =>
      new Set(
        diaryEntries.filter((e) => e.dateIso.slice(0, 10) === todayPrefix).map((e) => e.actionId)
      ),
    [diaryEntries, todayPrefix]
  );

  function handleToggleSpeakPlan() {
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    if (!aqi || !plan) return;
    const summaryText =
      prefs.language === 'hi'
        ? `${aqi.location.cityName} में AQI ${aqi.aqi} है। आज के 3 कदम: ${plan.actions.map((a) => a.title).join('। ')}`
        : `AQI in ${aqi.location.cityName} is ${aqi.aqi}. Today's 3 actions: ${plan.actions.map((a) => `${a.slot}: ${a.title}`).join('. ')}`;
    speak(summaryText, prefs.language);
  }

  function handleDeleteAllData() {
    stopSpeaking();
    deleteAllLocalData();
    setProfile(null);
    setAqi(null);
    setPlan(null);
    setDiaryEntries([]);
    navigate({ view: 'landing' });
  }

  const renderMainContent = () => {
    if (route.view === 'start') {
      return (
        <Suspense fallback={<TodaySkeleton />}>
          <OnboardingWizard
            dict={dict}
            language={prefs.language}
            initialProfile={profile}
            isSubmitting={isLoading}
            onComplete={handleOnboardingComplete}
          />
        </Suspense>
      );
    }

    const activeTab: AppRouteTab = route.view === 'app' ? route.tab : 'today';

    if (activeTab === 'sources') {
      return (
        <Suspense fallback={<TodaySkeleton />}>
          <SourcesView dict={dict} />
        </Suspense>
      );
    }

    if (activeTab === 'me') {
      return (
        <Suspense fallback={<TodaySkeleton />}>
          <MeView
            dict={dict}
            prefs={prefs}
            hasProfile={profile !== null}
            onChangeLanguage={handleLanguageChange}
            onChangeTheme={(theme) => setPrefs((prev) => ({ ...prev, theme }))}
            onChangeTextScale={(textScale) => setPrefs((prev) => ({ ...prev, textScale }))}
            onEditProfile={() => navigate({ view: 'start' })}
            onRequestDeleteAll={() => setShowDeleteModal(true)}
            onOpenSources={() => navigate({ view: 'app', tab: 'sources' })}
          />
        </Suspense>
      );
    }

    if (!aqi || !plan || !profile) {
      // If the user navigates to the Ask tab, let them chat even without live AQI.
      if (activeTab === 'ask' && profile) {
        return (
          <Suspense fallback={<TodaySkeleton />}>
            <ChatView
              dict={dict}
              language={prefs.language}
              profile={profile}
              aqi={null}
              isOffline={isOffline}
              initialPrompt={pendingChatPrompt}
              onConsumedInitialPrompt={() => setPendingChatPrompt('')}
            />
          </Suspense>
        );
      }
      return fetchError ? (
        <div role="status" className="saans-card p-6 text-center">
          <p className="text-base font-medium">{fetchError}</p>
          {profile && (
            <button
              type="button"
              onClick={() => void fetchLatestPlan(profile)}
              className="saans-control mt-4 min-h-[44px] bg-[var(--saans-accent)] px-4 text-sm font-semibold text-[var(--saans-accent-fg)]"
            >
              {dict.offline.retry}
            </button>
          )}
        </div>
      ) : (
        <TodaySkeleton />
      );
    }

    return (
      <Suspense fallback={<TodaySkeleton />}>
        {activeTab === 'today' && (
          <TodayView
            dict={dict}
            language={prefs.language}
            profile={profile}
            aqi={aqi}
            plan={plan}
            savedAtIso={savedAtIso}
            isOffline={isOffline}
            isRefreshing={isLoading}
            loggedActionIdsToday={loggedActionIdsToday}
            isSpeaking={isSpeaking}
            onRefresh={() => void fetchLatestPlan(profile)}
            onLogAction={handleLogAction}
            onToggleSpeakPlan={handleToggleSpeakPlan}
            onNavigateTab={(tab) => navigate({ view: 'app', tab })}
            onQuickAsk={(q) => {
              setPendingChatPrompt(q);
              navigate({ view: 'app', tab: 'ask' });
            }}
          />
        )}
        {activeTab === 'indoor' && (
          <IndoorCoachView dict={dict} language={prefs.language} aqi={aqi} plan={plan} />
        )}
        {activeTab === 'family' && <FamilySafetyView dict={dict} plan={plan} />}
        {activeTab === 'ask' && (
          <ChatView
            dict={dict}
            language={prefs.language}
            profile={profile}
            aqi={aqi}
            isOffline={isOffline}
            initialPrompt={pendingChatPrompt}
            onConsumedInitialPrompt={() => setPendingChatPrompt('')}
          />
        )}
        {activeTab === 'diary' && (
          <CommunityView
            dict={dict}
            language={prefs.language}
            aqi={aqi}
            plan={plan}
            diaryEntries={diaryEntries}
            onClearDiary={() => {
              clearDiaryEntries();
              setDiaryEntries([]);
            }}
          />
        )}
      </Suspense>
    );
  };

  return (
    <LazyMotion features={loadMotionFeatures}>
      <MotionConfig reducedMotion="user">
        {route.view === 'landing' && !profile ? (
          <Suspense fallback={<TodaySkeleton />}>
            <LandingView
              dict={dict}
              language={prefs.language}
              isDark={isDarkActive}
              onChangeLanguage={handleLanguageChange}
              onToggleTheme={handleToggleTheme}
              onStartOnboarding={() => navigate({ view: 'start' })}
              onOpenSources={() => navigate({ view: 'app', tab: 'sources' })}
            />
          </Suspense>
        ) : (
          <AppShell
            dict={dict}
            prefs={prefs}
            isDarkActive={isDarkActive}
            hasProfile={profile !== null}
            activeTab={route.view === 'app' ? route.tab : 'today'}
            aqi={aqi}
            onSelectTab={(tab) => navigate({ view: 'app', tab })}
            onChangeLanguage={handleLanguageChange}
            onChangeTheme={(theme) => setPrefs((prev) => ({ ...prev, theme }))}
            onToggleTheme={handleToggleTheme}
            onChangeTextScale={(textScale) => setPrefs((prev) => ({ ...prev, textScale }))}
            onEditProfile={() => navigate({ view: 'start' })}
            showDeleteModal={showDeleteModal}
            onCloseDeleteModal={() => setShowDeleteModal(false)}
            onConfirmDeleteAll={handleDeleteAllData}
          >
            {renderMainContent()}
          </AppShell>
        )}
      </MotionConfig>
    </LazyMotion>
  );
}
