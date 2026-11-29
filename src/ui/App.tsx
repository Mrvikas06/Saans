import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AqiSnapshot,
  DailyPlan,
  HouseholdProfile,
  Language,
  PlanAction,
  SmogDiaryEntry,
} from '../domain/schemas';
import { AppShell, type AppTab } from './components/AppShell';
import { OnboardingWizard } from './components/OnboardingWizard';
import { TodayView } from './components/TodayView';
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

interface PlanBundleResponse {
  aqi: AqiSnapshot;
  plan: DailyPlan;
}

export function App() {
  const [prefs, setPrefs] = useState<UiPrefs>(() => loadUiPrefs());
  const [profile, setProfile] = useState<HouseholdProfile | null>(() => loadProfile());
  const [editingProfile, setEditingProfile] = useState(false);

  const initialCache = useMemo(() => loadCachedPlanBundle(), []);
  const [aqi, setAqi] = useState<AqiSnapshot | null>(initialCache?.aqi ?? null);
  const [plan, setPlan] = useState<DailyPlan | null>(initialCache?.plan ?? null);
  const [savedAtIso, setSavedAtIso] = useState<string>(initialCache?.savedAtIso ?? '');

  const [diaryEntries, setDiaryEntries] = useState<SmogDiaryEntry[]>(() => loadDiaryEntries());
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [isLoading, setIsLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [fetchError, setFetchError] = useState('');

  const { isSpeaking, speak, stopSpeaking } = useSpeech();
  const dict = useMemo(() => getTranslationDict(prefs.language), [prefs.language]);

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
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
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
    if (profile && !editingProfile) {
      void fetchLatestPlan(profile);
    }
  }, [profile, editingProfile, fetchLatestPlan]);

  function handleOnboardingComplete(newProfile: HouseholdProfile) {
    const synced: HouseholdProfile = { ...newProfile, language: prefs.language };
    saveProfile(synced);
    setProfile(synced);
    setEditingProfile(false);
    setActiveTab('today');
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
      theme: prev.theme === 'dark' ? 'light' : 'dark',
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
    const next = appendDiaryEntry(entry);
    setDiaryEntries(next);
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
    setEditingProfile(false);
    setAqi(null);
    setPlan(null);
    setDiaryEntries([]);
    setActiveTab('today');
  }

  const showOnboarding = !profile || editingProfile;

  return (
    <AppShell
      dict={dict}
      prefs={prefs}
      hasProfile={!showOnboarding}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onChangeLanguage={handleLanguageChange}
      onToggleTheme={handleToggleTheme}
      onChangeTextScale={(textScale) => setPrefs((prev) => ({ ...prev, textScale }))}
      onEditProfile={() => setEditingProfile(true)}
      onConfirmDeleteAll={handleDeleteAllData}
    >
      {showOnboarding ? (
        <OnboardingWizard
          dict={dict}
          language={prefs.language}
          initialProfile={profile}
          isSubmitting={isLoading}
          onComplete={handleOnboardingComplete}
        />
      ) : !aqi || !plan ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-6 text-center"
        >
          <p className="text-base font-medium">{fetchError || dict.onboarding.submitting}</p>
          {fetchError && profile && (
            <button
              type="button"
              onClick={() => void fetchLatestPlan(profile)}
              className="mt-4 min-h-[44px] rounded-xl bg-[var(--saans-accent)] px-4 py-2 text-sm font-semibold text-[var(--saans-accent-fg)]"
            >
              {dict.offline.retry}
            </button>
          )}
        </div>
      ) : (
        <Suspense
          fallback={
            <div role="status" className="p-6 text-center text-sm text-[var(--saans-text-muted)]">
              Loading...
            </div>
          }
        >
          {activeTab === 'today' && (
            <TodayView
              dict={dict}
              language={prefs.language}
              aqi={aqi}
              plan={plan}
              savedAtIso={savedAtIso}
              isOffline={isOffline}
              isRefreshing={isLoading}
              loggedActionIdsToday={loggedActionIdsToday}
              isSpeaking={isSpeaking}
              onRefresh={() => {
                if (profile) void fetchLatestPlan(profile);
              }}
              onLogAction={handleLogAction}
              onToggleSpeakPlan={handleToggleSpeakPlan}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}
          {activeTab === 'indoor' && (
            <IndoorCoachView dict={dict} language={prefs.language} aqi={aqi} plan={plan} />
          )}
          {activeTab === 'family' && <FamilySafetyView dict={dict} plan={plan} />}
          {activeTab === 'chat' && profile && (
            <ChatView
              dict={dict}
              language={prefs.language}
              profile={profile}
              aqi={aqi}
              isOffline={isOffline}
            />
          )}
          {activeTab === 'community' && (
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
      )}
    </AppShell>
  );
}
