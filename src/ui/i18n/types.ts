export interface TranslationDict {
  appName: string;
  tagline: string;
  skipToContent: string;
  nav: {
    today: string;
    indoor: string;
    family: string;
    chat: string;
    community: string;
  };
  header: {
    languageLabel: string;
    themeDark: string;
    themeLight: string;
    textSizeLabel: string;
    editProfile: string;
    deleteData: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    deleteConfirmYes: string;
    cancel: string;
  };
  offline: {
    offlineBanner: string;
    staleBanner: string;
    estimatedBanner: string;
    retry: string;
    lastUpdatedPrefix: string;
  };
  onboarding: {
    heading: string;
    subheading: string;
    stepLocation: string;
    useGps: string;
    gpsLoading: string;
    gpsError: string;
    searchCity: string;
    selectedLocation: string;
    stepHousehold: string;
    adults: string;
    children: string;
    elderly: string;
    sensitiveToggle: string;
    optionalHeading: string;
    commuteMode: string;
    commuteMinutes: string;
    homeType: string;
    purifierStatus: string;
    cookingFuel: string;
    heatingMode: string;
    budgetTier: string;
    exerciseMinutes: string;
    consentLabel: string;
    consentRequiredError: string;
    submitCta: string;
    submitting: string;
  };
  options: {
    commute: Record<
      'car' | 'two_wheeler' | 'auto_rickshaw' | 'metro_bus' | 'walk_cycle' | 'work_from_home',
      string
    >;
    home: Record<'apartment' | 'independent_house' | 'semi_open' | 'ground_floor_roadside', string>;
    purifier: Record<'hepa_purifier' | 'diy_box_fan' | 'none', string>;
    cooking: Record<'lpg' | 'electric_induction' | 'biomass_wood' | 'mixed', string>;
    heating: Record<'none' | 'electric_oil_heater' | 'wood_coal_brazier' | 'heat_pump', string>;
    budget: Record<'tight' | 'moderate' | 'flexible', string>;
  };
  today: {
    aqiHeading: string;
    dominantLabel: string;
    weatherWind: string;
    weatherTemp: string;
    weatherHumidity: string;
    inversionHigh: string;
    inversionModerate: string;
    inversionLow: string;
    planHeading: string;
    planSubheading: string;
    slotDo: string;
    slotAvoid: string;
    slotSwap: string;
    exposureLabel: string;
    emissionsLabel: string;
    costTimeLabel: string;
    estimatedNote: string;
    whyAdvice: string;
    sourcesLabel: string;
    assumptionsLabel: string;
    markDone: string;
    markedDone: string;
    readAloud: string;
    stopAudio: string;
    refreshPlan: string;
  };
  indoor: {
    heading: string;
    subheading: string;
    ventilationHeading: string;
    ventCross: string;
    ventBrief: string;
    ventSeal: string;
    cadrHeading: string;
    roomLengthM: string;
    roomWidthM: string;
    ceilingM: string;
    requiredCadr: string;
    recommendedAch: string;
    runningCost: string;
    diyEquivalent: string;
    filterCadence: string;
    roomTipsHeading: string;
    plantsMythHeading: string;
    plantsMythBody: string;
  };
  family: {
    heading: string;
    stricterNote: string;
    groupTipsHeading: string;
    doctorHeading: string;
    disclaimerHeading: string;
  };
  chat: {
    heading: string;
    subheading: string;
    placeholder: string;
    send: string;
    thinking: string;
    voiceStart: string;
    voiceStop: string;
    voiceUnsupported: string;
    speakAnswer: string;
    stopSpeak: string;
    sourcesPrefix: string;
    uncertainBadge: string;
    guardrailBadge: string;
    quickPrompts: string[];
  };
  community: {
    heading: string;
    subheading: string;
    weeklyTotalsHeading: string;
    totalPmAvoided: string;
    totalCo2Avoided: string;
    totalCostDelta: string;
    actionsLogged: string;
    recentLogs: string;
    emptyDiary: string;
    logActionHeading: string;
    shareHeading: string;
    shareDescription: string;
    copySummary: string;
    copied: string;
    clearDiary: string;
  };
}
