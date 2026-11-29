import { useMemo, useState, type FormEvent } from 'react';
import {
  cityPresetToCoarseLocation,
  findNearestCityPreset,
  searchCityPresets,
} from '../../data/cities';
import {
  HouseholdProfileSchema,
  roundCoarseCoord,
  type BudgetTier,
  type CoarseLocation,
  type CommuteMode,
  type CookingFuel,
  type HeatingMode,
  type HomeType,
  type HouseholdProfile,
  type Language,
  type PurifierStatus,
} from '../../domain/schemas';
import type { TranslationDict } from '../i18n/types';
import { PinIcon } from './Icons';

interface OnboardingWizardProps {
  dict: TranslationDict;
  language: Language;
  initialProfile: HouseholdProfile | null;
  isSubmitting: boolean;
  onComplete: (profile: HouseholdProfile) => void;
}

export function OnboardingWizard({
  dict,
  language,
  initialProfile,
  isSubmitting,
  onComplete,
}: OnboardingWizardProps) {
  const defaultLoc: CoarseLocation = initialProfile?.location ?? {
    cityId: 'delhi-anand-vihar',
    cityName: 'Delhi',
    wardName: 'Anand Vihar',
    lat: 28.65,
    lon: 77.32,
    countryCode: 'IN',
  };

  const [citySearch, setCitySearch] = useState('');
  const [location, setLocation] = useState<CoarseLocation>(defaultLoc);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  const [adults, setAdults] = useState(initialProfile?.members.adults ?? 2);
  const [children, setChildren] = useState(initialProfile?.members.children ?? 1);
  const [elderly, setElderly] = useState(initialProfile?.members.elderly ?? 0);
  const [sensitive, setSensitive] = useState(
    initialProfile?.members.hasRespiratorySensitive ?? false
  );

  const [commuteMode, setCommuteMode] = useState<CommuteMode>(
    initialProfile?.commuteMode ?? 'metro_bus'
  );
  const [commuteMinutes, setCommuteMinutes] = useState(initialProfile?.commuteMinutesOneWay ?? 30);
  const [homeType, setHomeType] = useState<HomeType>(initialProfile?.homeType ?? 'apartment');
  const [purifierStatus, setPurifierStatus] = useState<PurifierStatus>(
    initialProfile?.purifierStatus ?? 'none'
  );
  const [cookingFuel, setCookingFuel] = useState<CookingFuel>(initialProfile?.cookingFuel ?? 'lpg');
  const [heatingMode, setHeatingMode] = useState<HeatingMode>(
    initialProfile?.heatingMode ?? 'none'
  );
  const [budgetTier, setBudgetTier] = useState<BudgetTier>(
    initialProfile?.budgetTier ?? 'moderate'
  );
  const [exerciseMinutes, setExerciseMinutes] = useState(
    initialProfile?.outdoorExerciseMinutes ?? 30
  );

  const [consentAccepted, setConsentAccepted] = useState(initialProfile?.consentAccepted ?? false);
  const [errorMsg, setErrorMsg] = useState('');

  const filteredPresets = useMemo(() => searchCityPresets(citySearch).slice(0, 8), [citySearch]);

  function handleUseGps() {
    if (!('geolocation' in navigator)) {
      setGpsStatus('error');
      return;
    }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coarseLat = roundCoarseCoord(pos.coords.latitude);
        const coarseLon = roundCoarseCoord(pos.coords.longitude);
        const nearest = findNearestCityPreset(coarseLat, coarseLon);
        setLocation({
          ...cityPresetToCoarseLocation(nearest),
          lat: coarseLat,
          lon: coarseLon,
        });
        setGpsStatus('idle');
      },
      () => {
        setGpsStatus('error');
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300_000 }
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!consentAccepted) {
      setErrorMsg(dict.onboarding.consentRequiredError);
      return;
    }

    const parsed = HouseholdProfileSchema.safeParse({
      language,
      location,
      consentAccepted,
      members: {
        adults,
        children,
        elderly,
        hasRespiratorySensitive: sensitive,
      },
      commuteMode,
      commuteMinutesOneWay: commuteMinutes,
      homeType,
      purifierStatus,
      cookingFuel,
      heatingMode,
      budgetTier,
      outdoorExerciseMinutes: exerciseMinutes,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? dict.onboarding.consentRequiredError);
      return;
    }

    onComplete(parsed.data);
  }

  return (
    <section
      aria-labelledby="onboarding-title"
      className="mx-auto max-w-2xl rounded-2xl border border-[var(--saans-border)] bg-[var(--saans-surface)] p-5 shadow-sm sm:p-7"
    >
      <h1 id="onboarding-title" className="text-2xl font-bold tracking-tight">
        {dict.onboarding.heading}
      </h1>
      <p className="mt-1.5 text-sm text-[var(--saans-text-muted)]">{dict.onboarding.subheading}</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
        <fieldset className="space-y-3">
          <legend className="text-base font-semibold">{dict.onboarding.stepLocation}</legend>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={gpsStatus === 'loading'}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-4 py-2 text-sm font-medium hover:opacity-90"
            >
              <PinIcon className="h-4 w-4" />
              {gpsStatus === 'loading' ? dict.onboarding.gpsLoading : dict.onboarding.useGps}
            </button>

            <div className="flex-1">
              <label htmlFor="city-search" className="sr-only">
                {dict.onboarding.searchCity}
              </label>
              <input
                id="city-search"
                type="search"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder={dict.onboarding.searchCity}
                className="min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {gpsStatus === 'error' && (
            <p role="status" className="text-sm text-[var(--saans-text-muted)]">
              {dict.onboarding.gpsError}
            </p>
          )}

          <div
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            role="group"
            aria-label={dict.onboarding.stepLocation}
          >
            {filteredPresets.map((preset) => {
              const selected = location.cityId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setLocation(cityPresetToCoarseLocation(preset))}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    selected
                      ? 'border-[var(--saans-accent)] bg-[var(--saans-accent)] text-[var(--saans-accent-fg)] font-semibold'
                      : 'border-[var(--saans-border)] bg-[var(--saans-bg)] hover:bg-[var(--saans-surface-alt)]'
                  }`}
                >
                  <div>
                    {preset.cityName} — {preset.wardName}
                  </div>
                  <div className="text-xs opacity-85">{preset.stateOrRegion}</div>
                </button>
              );
            })}
          </div>

          <p className="text-sm font-medium text-[var(--saans-text-muted)]">
            {dict.onboarding.selectedLocation}:{' '}
            <span className="font-semibold text-[var(--saans-text)]">
              {location.cityName}
              {location.wardName ? ` (${location.wardName})` : ''} · {location.lat}, {location.lon}
            </span>
          </p>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-base font-semibold">{dict.onboarding.stepHousehold}</legend>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="adults-input" className="block text-sm font-medium">
                {dict.onboarding.adults}
              </label>
              <input
                id="adults-input"
                type="number"
                min={0}
                max={20}
                value={adults}
                onChange={(e) => setAdults(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2 text-base"
              />
            </div>

            <div>
              <label htmlFor="children-input" className="block text-sm font-medium">
                {dict.onboarding.children}
              </label>
              <input
                id="children-input"
                type="number"
                min={0}
                max={15}
                value={children}
                onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2 text-base"
              />
            </div>

            <div>
              <label htmlFor="elderly-input" className="block text-sm font-medium">
                {dict.onboarding.elderly}
              </label>
              <input
                id="elderly-input"
                type="number"
                min={0}
                max={15}
                value={elderly}
                onChange={(e) => setElderly(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2 text-base"
              />
            </div>
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 py-2">
            <input
              type="checkbox"
              checked={sensitive}
              onChange={(e) => setSensitive(e.target.checked)}
              className="h-5 w-5 accent-[var(--saans-accent)]"
            />
            <span className="text-sm font-medium">{dict.onboarding.sensitiveToggle}</span>
          </label>
        </fieldset>

        <details className="rounded-xl border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] p-4">
          <summary className="cursor-pointer py-1 text-sm font-semibold">
            {dict.onboarding.optionalHeading}
          </summary>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="commute-mode" className="block text-sm font-medium">
                {dict.onboarding.commuteMode}
              </label>
              <select
                id="commute-mode"
                value={commuteMode}
                onChange={(e) => setCommuteMode(e.target.value as CommuteMode)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-sm"
              >
                {Object.entries(dict.options.commute).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="commute-mins" className="block text-sm font-medium">
                {dict.onboarding.commuteMinutes}
              </label>
              <input
                id="commute-mins"
                type="number"
                min={0}
                max={180}
                value={commuteMinutes}
                onChange={(e) => setCommuteMinutes(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="home-type" className="block text-sm font-medium">
                {dict.onboarding.homeType}
              </label>
              <select
                id="home-type"
                value={homeType}
                onChange={(e) => setHomeType(e.target.value as HomeType)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-sm"
              >
                {Object.entries(dict.options.home).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="purifier-status" className="block text-sm font-medium">
                {dict.onboarding.purifierStatus}
              </label>
              <select
                id="purifier-status"
                value={purifierStatus}
                onChange={(e) => setPurifierStatus(e.target.value as PurifierStatus)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-sm"
              >
                {Object.entries(dict.options.purifier).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cooking-fuel" className="block text-sm font-medium">
                {dict.onboarding.cookingFuel}
              </label>
              <select
                id="cooking-fuel"
                value={cookingFuel}
                onChange={(e) => setCookingFuel(e.target.value as CookingFuel)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-sm"
              >
                {Object.entries(dict.options.cooking).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="heating-mode" className="block text-sm font-medium">
                {dict.onboarding.heatingMode}
              </label>
              <select
                id="heating-mode"
                value={heatingMode}
                onChange={(e) => setHeatingMode(e.target.value as HeatingMode)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-sm"
              >
                {Object.entries(dict.options.heating).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="budget-tier" className="block text-sm font-medium">
                {dict.onboarding.budgetTier}
              </label>
              <select
                id="budget-tier"
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value as BudgetTier)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-sm"
              >
                {Object.entries(dict.options.budget).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exercise-mins" className="block text-sm font-medium">
                {dict.onboarding.exerciseMinutes}
              </label>
              <input
                id="exercise-mins"
                type="number"
                min={0}
                max={240}
                value={exerciseMinutes}
                onChange={(e) => setExerciseMinutes(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[var(--saans-border)] bg-[var(--saans-surface)] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </details>

        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border border-[var(--saans-border)] bg-[var(--saans-bg)] p-3">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            aria-describedby={errorMsg ? 'onboarding-error' : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--saans-accent)]"
          />
          <span className="text-sm">{dict.onboarding.consentLabel}</span>
        </label>

        {errorMsg && (
          <p
            id="onboarding-error"
            role="alert"
            className="rounded-lg border border-red-400 bg-red-50 px-3 py-2 text-sm font-medium text-red-900 dark:bg-red-950 dark:text-red-100"
          >
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[48px] w-full rounded-xl bg-[var(--saans-accent)] px-5 py-3 text-base font-semibold text-[var(--saans-accent-fg)] transition-colors hover:bg-[var(--saans-accent-hover)] disabled:opacity-60"
        >
          {isSubmitting ? dict.onboarding.submitting : dict.onboarding.submitCta}
        </button>
      </form>
    </section>
  );
}
