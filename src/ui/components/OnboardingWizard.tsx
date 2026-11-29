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
import { Check, MapPin, UsersThree } from './Icons';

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

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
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
      () => setGpsStatus('error'),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300_000 }
    );
  }

  function submitProfile(skipConsentFallback = false) {
    setErrorMsg('');
    if (!consentAccepted && !skipConsentFallback) {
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

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
      return;
    }
    submitProfile(false);
  }

  const stepTitles = [
    dict.onboarding.stepLocation,
    dict.onboarding.stepHousehold,
    dict.onboarding.stepRoutine,
    dict.onboarding.stepEquipment,
  ];
  const familySensitiveActive = children > 0 || elderly > 0 || sensitive;

  return (
    <div className="mx-auto grid max-w-[1240px] gap-6 lg:grid-cols-12">
      <section aria-labelledby="onboarding-title" className="saans-card p-6 sm:p-8 lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[var(--saans-accent)]">
            {dict.onboarding.stepOf} {step} / 4
          </span>
          <div className="flex gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((dot) => (
              <span
                key={dot}
                className={`h-2.5 rounded-full ${
                  dot === step
                    ? 'w-7 bg-[var(--saans-accent)]'
                    : dot < step
                      ? 'w-2.5 bg-[var(--saans-accent)]/60'
                      : 'w-2.5 bg-[var(--saans-border)]'
                }`}
              />
            ))}
          </div>
        </div>

        <h1 id="onboarding-title" className="mt-3 text-2xl font-bold sm:text-3xl">
          {stepTitles[step - 1]}
        </h1>
        <p className="mt-1 text-sm text-[var(--saans-text-muted)]">{dict.onboarding.subheading}</p>

        <form onSubmit={handleFormSubmit} className="mt-6 space-y-5" noValidate>
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleUseGps}
                  disabled={gpsStatus === 'loading'}
                  className="saans-control inline-flex min-h-[44px] items-center justify-center gap-2 border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-4 text-sm font-semibold"
                >
                  <MapPin size={20} weight="regular" aria-hidden="true" />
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
                    className="saans-control min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3.5 text-base"
                  />
                </div>
              </div>

              {gpsStatus === 'error' && (
                <p role="status" className="text-sm text-[var(--saans-text-muted)]">
                  {dict.onboarding.gpsError}
                </p>
              )}

              <div
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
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
                      className={`saans-control min-h-[48px] border px-3.5 py-2.5 text-left text-sm ${
                        selected
                          ? 'border-transparent bg-[var(--saans-accent)] font-semibold text-[var(--saans-accent-fg)]'
                          : 'border-[var(--saans-border)] bg-[var(--saans-surface-alt)] hover:opacity-90'
                      }`}
                    >
                      <div>
                        {preset.cityName} — {preset.wardName}
                      </div>
                      <div className="text-xs opacity-80">{preset.stateOrRegion}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex flex-col justify-between gap-1.5">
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
                    className="saans-control min-h-[48px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-base tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-between gap-1.5">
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
                    className="saans-control min-h-[48px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-base tabular-nums"
                  />
                </div>
                <div className="flex flex-col justify-between gap-1.5">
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
                    className="saans-control min-h-[48px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-base tabular-nums"
                  />
                </div>
              </div>

              <label className="saans-card-nested flex min-h-[52px] cursor-pointer items-center gap-3 px-4 py-3">
                <input
                  type="checkbox"
                  checked={sensitive}
                  onChange={(e) => setSensitive(e.target.checked)}
                  className="h-5 w-5 accent-[var(--saans-accent)]"
                />
                <span className="text-sm font-medium">{dict.onboarding.sensitiveToggle}</span>
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold">{dict.onboarding.commuteMode}</p>
                <div
                  className="mt-2 flex flex-wrap gap-2"
                  role="group"
                  aria-label={dict.onboarding.commuteMode}
                >
                  {Object.entries(dict.options.commute).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={commuteMode === val}
                      onClick={() => setCommuteMode(val as CommuteMode)}
                      className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                        commuteMode === val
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
                <p className="text-sm font-semibold">{dict.onboarding.cookingFuel}</p>
                <div
                  className="mt-2 flex flex-wrap gap-2"
                  role="group"
                  aria-label={dict.onboarding.cookingFuel}
                >
                  {Object.entries(dict.options.cooking).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={cookingFuel === val}
                      onClick={() => setCookingFuel(val as CookingFuel)}
                      className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                        cookingFuel === val
                          ? 'border-transparent bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                          : 'border-[var(--saans-border)] bg-[var(--saans-surface-alt)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="home-type" className="block text-sm font-medium">
                    {dict.onboarding.homeType}
                  </label>
                  <select
                    id="home-type"
                    value={homeType}
                    onChange={(e) => setHomeType(e.target.value as HomeType)}
                    className="saans-control mt-1 min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-sm"
                  >
                    {Object.entries(dict.options.home).map(([val, label]) => (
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
                    className="saans-control mt-1 min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold">{dict.onboarding.purifierStatus}</p>
                <div
                  className="mt-2 flex flex-wrap gap-2"
                  role="group"
                  aria-label={dict.onboarding.purifierStatus}
                >
                  {Object.entries(dict.options.purifier).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={purifierStatus === val}
                      onClick={() => setPurifierStatus(val as PurifierStatus)}
                      className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                        purifierStatus === val
                          ? 'border-transparent bg-[var(--saans-accent)] text-[var(--saans-accent-fg)]'
                          : 'border-[var(--saans-border)] bg-[var(--saans-surface-alt)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="heating-mode" className="block text-sm font-medium">
                    {dict.onboarding.heatingMode}
                  </label>
                  <select
                    id="heating-mode"
                    value={heatingMode}
                    onChange={(e) => setHeatingMode(e.target.value as HeatingMode)}
                    className="saans-control mt-1 min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-sm"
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
                    className="saans-control mt-1 min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-sm"
                  >
                    {Object.entries(dict.options.budget).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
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
                  className="saans-control mt-1 min-h-[44px] w-full border border-[var(--saans-border)] bg-[var(--saans-bg)] px-3 text-sm tabular-nums"
                />
              </div>

              <label className="saans-card-nested flex min-h-[52px] cursor-pointer items-start gap-3 p-3.5">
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
                  className="saans-danger-surface rounded-[14px] px-3.5 py-2.5 text-sm font-semibold"
                >
                  {errorMsg}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex gap-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                  className="saans-control min-h-[48px] border border-[var(--saans-border)] bg-[var(--saans-surface-alt)] px-4 text-sm font-semibold"
                >
                  {dict.onboarding.back}
                </button>
              )}
              {step === 3 && (
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="saans-control min-h-[48px] px-3 text-sm font-medium text-[var(--saans-text-muted)] underline"
                >
                  {dict.onboarding.skipOptional}
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="saans-control min-h-[48px] flex-1 bg-[var(--saans-accent)] px-6 py-3 text-base font-semibold text-[var(--saans-accent-fg)] hover:bg-[var(--saans-accent-hover)] disabled:opacity-60 sm:flex-none"
            >
              {step < 4
                ? dict.onboarding.next
                : isSubmitting
                  ? dict.onboarding.submitting
                  : dict.onboarding.submitCta}
            </button>
          </div>
        </form>
      </section>

      {/* Desktop Live Preview Panel */}
      <aside aria-label={dict.onboarding.previewTitle} className="hidden lg:col-span-5 lg:block">
        <div className="saans-card sticky top-24 p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--saans-accent)]">
            <UsersThree size={20} weight="regular" aria-hidden="true" />
            {dict.onboarding.previewTitle}
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="saans-card-nested p-3.5">
              <dt className="text-xs text-[var(--saans-text-muted)]">
                {dict.onboarding.selectedLocation}
              </dt>
              <dd className="mt-0.5 font-semibold">
                {location.cityName}
                {location.wardName ? ` (${location.wardName})` : ''} · {location.lat},{' '}
                {location.lon}
              </dd>
            </div>

            <div className="saans-card-nested p-3.5">
              <dt className="text-xs text-[var(--saans-text-muted)]">
                {dict.onboarding.stepHousehold}
              </dt>
              <dd className="mt-0.5 font-semibold tabular-nums">
                {adults} {dict.onboarding.adults} · {children} {dict.onboarding.children} ·{' '}
                {elderly} {dict.onboarding.elderly}
              </dd>
              {familySensitiveActive && (
                <dd className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--saans-saffron)] px-2.5 py-0.5 text-xs font-semibold text-[var(--saans-saffron-fg)]">
                  <Check size={14} weight="bold" aria-hidden="true" />
                  {dict.nav.family}
                </dd>
              )}
            </div>

            <div className="saans-card-nested p-3.5">
              <dt className="text-xs text-[var(--saans-text-muted)]">
                {dict.onboarding.optionalHeading}
              </dt>
              <dd className="mt-0.5 font-medium">
                {dict.options.commute[commuteMode]} · {dict.options.cooking[cookingFuel]}
              </dd>
              <dd className="mt-0.5 text-xs text-[var(--saans-text-muted)]">
                {dict.options.purifier[purifierStatus]} · {dict.options.budget[budgetTier]}
              </dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
