import type { GrapStage, Language } from './schemas';

export interface GrapStageInfo {
  stage: GrapStage;
  rangeLabel: string;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  citizenActionsEn: string[];
  citizenActionsHi: string[];
}

const GRAP_STAGE_MAP: Record<GrapStage, GrapStageInfo> = {
  0: {
    stage: 0,
    rangeLabel: 'AQI 0-200',
    titleEn: 'GRAP Not Active',
    titleHi: 'GRAP लागू नहीं',
    summaryEn: 'Standard clean-air habits apply. No emergency GRAP curbs triggered.',
    summaryHi: 'सामान्य स्वच्छ-वायु आदतें लागू हैं। कोई आपातकालीन GRAP प्रतिबंध नहीं।',
    citizenActionsEn: [
      'Avoid burning leaves, garbage, or biomass.',
      'Prefer metro, bus, or walking for short trips.',
    ],
    citizenActionsHi: ['पत्ते, कचरा या लकड़ी-कोयला न जलाएं।', 'छोटी यात्राओं के लिए मेट्रो, बस या पैदल चलें।'],
  },
  1: {
    stage: 1,
    rangeLabel: 'AQI 201-300 (Poor)',
    titleEn: 'GRAP Stage I',
    titleHi: 'GRAP चरण I',
    summaryEn: 'Dust control, strict ban on open garbage/biomass burning, and PUC enforcement.',
    summaryHi: 'धूल नियंत्रण, खुले में कचरा/बायोमास जलाने पर सख्त रोक और PUC जांच।',
    citizenActionsEn: [
      'Switch off vehicle engines at red lights.',
      'Report open garbage or leaf burning to local municipal helpline.',
      'Keep household windows closed during dusty road-sweeping hours.',
    ],
    citizenActionsHi: [
      'लाल बत्ती पर वाहन का इंजन बंद करें।',
      'खुले में कचरा या पत्ते जलने की शिकायत नगर निकाय हेल्पलाइन पर करें।',
      'सड़क की सफाई और धूल के समय खिड़कियाँ बंद रखें।',
    ],
  },
  2: {
    stage: 2,
    rangeLabel: 'AQI 301-400 (Very Poor)',
    titleEn: 'GRAP Stage II',
    titleHi: 'GRAP चरण II',
    summaryEn:
      'Ban on coal and firewood in hotels/tandoors, curbs on diesel generators, expanded public transit.',
    summaryHi: 'होटल/तंदूर में कोयला और लकड़ी पर रोक, डीजल जनरेटर पर पाबंदी, अतिरिक्त मेट्रो/बस सेवा।',
    citizenActionsEn: [
      'Use enhanced metro or bus services instead of private cars or two-wheelers.',
      'Avoid wood or coal braziers (angithi); switch to electric or layered bedding.',
      'Run indoor air filtration in bedrooms, especially for children and elderly.',
    ],
    citizenActionsHi: [
      'निजी कार या दोपहिया के बजाय बढ़ी हुई मेट्रो या बस सेवा का उपयोग करें।',
      'लकड़ी या कोयले की अंगीठी न जलाएं; इलेक्ट्रिक हीटर या अतिरिक्त कंबल अपनाएं।',
      'बच्चों और बुजुर्गों के कमरे में एयर प्यूरीफायर या DIY फ़िल्टर चलाएं।',
    ],
  },
  3: {
    stage: 3,
    rangeLabel: 'AQI 401-450 (Severe)',
    titleEn: 'GRAP Stage III',
    titleHi: 'GRAP चरण III',
    summaryEn:
      'Non-essential construction halted, BS-III petrol / BS-IV diesel car curbs, school hybrid advisory.',
    summaryHi: 'गैर-जरूरी निर्माण बंद, BS-III पेट्रोल / BS-IV डीजल कार पर रोक, स्कूलों के लिए हाइब्रिड सलाह।',
    citizenActionsEn: [
      'Check school hybrid/online advisories for primary classes.',
      'Work from home if permitted or use metro/carpool.',
      'Skip outdoor morning walks and wear fit-checked N95/FFP2 masks outdoors.',
    ],
    citizenActionsHi: [
      'प्राथमिक कक्षाओं के लिए स्कूल की ऑनलाइन/हाइब्रिड सलाह जांचें।',
      'संभव हो तो घर से काम करें या मेट्रो/कारपूल अपनाएं।',
      'सुबह की बाहरी सैर बंद करें और बाहर सही फिट वाला N95 मास्क पहनें।',
    ],
  },
  4: {
    stage: 4,
    rangeLabel: 'AQI 451-500 (Severe+)',
    titleEn: 'GRAP Stage IV',
    titleHi: 'GRAP चरण IV',
    summaryEn:
      'Emergency curbs: polluting trucks barred, 50% work-from-home advisory, full school closure guidelines.',
    summaryHi: 'आपातकालीन पाबंदियां: प्रदूषणकारी ट्रकों पर रोक, 50% वर्क-फ्रॉम-होम सलाह, स्कूल बंद दिशानिर्देश।',
    citizenActionsEn: [
      'Keep children, elderly, and asthma-sensitive members strictly indoors.',
      'Work from home whenever possible; avoid unnecessary travel.',
      'Seal window gaps, wet-mop floors, and run HEPA or DIY box-fan filtration continuously.',
    ],
    citizenActionsHi: [
      'बच्चों, बुजुर्गों और अस्थमा-संवेदनशील सदस्यों को घर के अंदर ही रखें।',
      'जहाँ संभव हो घर से काम करें और अनावश्यक यात्रा टालें।',
      'खिड़कियों की दरारें बंद करें, गीला पोछा लगाएं और लगातार HEPA या DIY फ़िल्टर चलाएं।',
    ],
  },
};

export function resolveGrapStage(aqi: number): GrapStage {
  const safeAqi = Math.max(0, Math.round(aqi));
  if (safeAqi <= 200) return 0;
  if (safeAqi <= 300) return 1;
  if (safeAqi <= 400) return 2;
  if (safeAqi <= 450) return 3;
  return 4;
}

export function getGrapStageInfo(stage: GrapStage): GrapStageInfo {
  return GRAP_STAGE_MAP[stage];
}

export function formatGrapLabel(stage: GrapStage, language: Language): string {
  const info = getGrapStageInfo(stage);
  return language === 'hi' ? info.titleHi : info.titleEn;
}
