import type { AqiSnapshot, HouseholdProfile } from '../schemas';
import type { ActionCandidate } from './types';

export function isFamilySafetyActive(profile: HouseholdProfile): boolean {
  return (
    profile.members.children > 0 ||
    profile.members.elderly > 0 ||
    profile.members.hasRespiratorySensitive
  );
}

export function evaluateRoutineCandidates(
  profile: HouseholdProfile,
  snapshot: AqiSnapshot
): ActionCandidate[] {
  const candidates: ActionCandidate[] = [];
  const familySensitive = isFamilySafetyActive(profile);
  const aqi = snapshot.aqi;

  if (profile.cookingFuel === 'biomass_wood' || profile.cookingFuel === 'mixed') {
    candidates.push({
      id: 'swap_biomass_cooking_to_lpg_induction',
      slot: 'swap',
      category: 'alternative',
      priorityScore: 98,
      citationChunkIds: ['epa-cooking-biomass-heating', 'who-aqg-2021-pm25'],
      titleEn: 'Swap wood/biomass cooking for LPG or electric induction',
      titleHi: 'लकड़ी/चूल्हे की जगह LPG या इंडक्शन पर खाना पकाएं',
      summaryEn:
        'Use clean LPG with an exhaust fan or electric induction instead of biomass to stop extreme indoor PM2.5 and CO spikes.',
      summaryHi:
        'घर के अंदर PM2.5 और कार्बन मोनोऑक्साइड को रोकने के लिए बायोमास की जगह एग्जॉस्ट के साथ LPG या इंडक्शन अपनाएं।',
      rationaleEn:
        'WHO household combustion guidance documents that indoor solid-fuel stoves push room PM2.5 past 1,000 ug/m3.',
      rationaleHi: 'WHO के अनुसार घर के अंदर ठोस ईंधन जलाने से PM2.5 का स्तर 1,000 ug/m3 से ऊपर पहुंच जाता है।',
    });
  }

  if (profile.heatingMode === 'wood_coal_brazier') {
    candidates.push({
      id: 'avoid_wood_coal_heating',
      slot: 'avoid',
      category: 'alternative',
      priorityScore: 99,
      citationChunkIds: ['epa-cooking-biomass-heating', 'caqm-grap-stages'],
      titleEn: 'Stop indoor wood/coal angithi; use no-burn heating',
      titleHi: 'घर में लकड़ी/कोयले की अंगीठी न जलाएं; सुरक्षित हीटिंग अपनाएं',
      summaryEn:
        'Never burn coal or wood indoors. Switch to warm thermal layering, curtains, or an oil-filled electric radiator.',
      summaryHi:
        'कमरे के अंदर कोयला या लकड़ी न जलाएं। गर्म कपड़ों की परतें, पर्दे या ऑयल-फिल्ड इलेक्ट्रिक हीटर इस्तेमाल करें।',
      rationaleEn:
        'Unvented coal or wood braziers emit acute PM2.5 and lethal carbon monoxide, and coal burning is banned under GRAP Stage II+.',
      rationaleHi:
        'बंद कमरे में अंगीठी से खतरनाक PM2.5 और कार्बन मोनोऑक्साइड निकलती है, और GRAP चरण II में कोयला/लकड़ी पर रोक है।',
    });
  }

  if (
    profile.commuteMode === 'car' ||
    profile.commuteMode === 'two_wheeler' ||
    profile.commuteMode === 'auto_rickshaw'
  ) {
    const isHighSmog = aqi > 200;
    const isOpenTwoWheeler =
      profile.commuteMode === 'two_wheeler' || profile.commuteMode === 'auto_rickshaw';
    candidates.push({
      id: 'swap_commute_to_metro_carpool',
      slot: 'swap',
      category: 'alternative',
      priorityScore: isHighSmog ? 90 : 80,
      citationChunkIds: ['cpcb-commute-alternatives', 'caqm-grap-stages'],
      titleEn: isOpenTwoWheeler
        ? 'Swap open ride for AC Metro or electric bus'
        : 'Swap solo car drive for Metro or 3-person carpool',
      titleHi: isOpenTwoWheeler
        ? 'खुले दोपहिया/ऑटो की जगह AC मेट्रो या इलेक्ट्रिक बस लें'
        : 'अकेले कार चलाने के बजाय मेट्रो या 3-व्यक्ति कारपूल चुनें',
      summaryEn:
        'Cut tailpipe CO2e and roadside PM2.5 exposure on your daily commute, pairing with an N95 mask on platforms.',
      summaryHi: 'यात्रा के दौरान सड़क की धूल और धुएं से बचें; स्टेशन/पैदल रास्ते पर सही फिट वाला N95 मास्क पहनें।',
      rationaleEn:
        'Roadside two-wheelers expose riders to 2x-4x ambient PM2.5 while metro/bus/carpool cuts per-trip emissions.',
      rationaleHi:
        'खुले वाहनों में यात्री 2 से 4 गुना अधिक PM2.5 सांस लेते हैं, जबकि मेट्रो/बस/कारपूल उत्सर्जन और जोखिम दोनों घटाते हैं।',
    });
  }

  if (snapshot.grapStage >= 3 && profile.commuteMode !== 'work_from_home') {
    candidates.push({
      id: 'do_shift_wfh_grap_severe',
      slot: 'do',
      category: 'routine',
      priorityScore: snapshot.grapStage === 4 ? 95 : 85,
      citationChunkIds: ['caqm-grap-stages', 'cpcb-commute-alternatives'],
      titleEn: 'Work from home or batch errands today (GRAP Stage III/IV)',
      titleHi: 'आज घर से काम करें या जरूरी काम एक साथ निपटाएं (GRAP III/IV)',
      summaryEn:
        'Severe AQI triggers GRAP travel curbs. Eliminating non-essential road trips cuts commuter PM2.5 exposure to zero.',
      summaryHi: 'गंभीर AQI पर अनावश्यक यात्रा टालने से सड़क प्रदूषण का संपर्क शून्य हो जाता है।',
      rationaleEn:
        'CAQM GRAP Stages III-IV recommend remote work and private vehicle reductions to curb traffic emissions and exposure.',
      rationaleHi:
        'CAQM GRAP चरण III-IV में वाहन उत्सर्जन और जोखिम घटाने के लिए वर्क-फ्रॉम-होम की सलाह दी जाती है।',
    });
  }

  const exerciseThreshold = familySensitive ? 100 : 150;
  if (aqi > exerciseThreshold && profile.outdoorExerciseMinutes > 0) {
    const severeNoOutdoor = aqi > 300 || (familySensitive && aqi > 200);
    candidates.push({
      id: 'avoid_morning_outdoor_exercise',
      slot: 'avoid',
      category: 'routine',
      priorityScore: severeNoOutdoor ? 93 : 82,
      citationChunkIds: ['who-exercise-timing', 'who-vulnerable-children-elderly'],
      titleEn: severeNoOutdoor
        ? 'Avoid outdoor workouts today; exercise indoors'
        : 'Avoid 6-10 AM runs; shift outdoor activity to afternoon dip',
      titleHi: severeNoOutdoor
        ? 'आज बाहर व्यायाम न करें; घर के अंदर हल्का व्यायाम करें'
        : 'सुबह 6-10 बजे की सैर टालें; दोपहर के साफ समय में बाहर निकलें',
      summaryEn: severeNoOutdoor
        ? 'Vigorous breathing pulls 4x-8x more PM2.5 deep into lungs. Stretch or walk indoors instead.'
        : 'Morning thermal inversion traps smog near the ground. Wait for the afternoon mixing dip.',
      summaryHi: severeNoOutdoor
        ? 'तेज सांस लेने से 4 से 8 गुना अधिक PM2.5 फेफड़ों में जाता है। घर के अंदर योग या स्ट्रेचिंग करें।'
        : 'सुबह की ठंडी हवा धुंध को जमीन के पास रोके रखती है। दोपहर की धूप में प्रदूषण कम होने का इंतजार करें।',
      rationaleEn:
        'IMD/CPCB winter data shows surface inversion peaks between 6-10 AM and heavy breathing multiplies inhaled dose.',
      rationaleHi:
        'सर्दियों में सुबह 6-10 बजे तापमान व्युत्क्रमण से धुंध सबसे घनी होती है और भारी व्यायाम सांस की मात्रा कई गुना बढ़ाता है।',
    });
  }

  if (aqi > (familySensitive ? 150 : 200)) {
    candidates.push({
      id: 'do_fitted_n95_outdoors',
      slot: 'do',
      category: 'routine',
      priorityScore: aqi > 300 ? 88 : 74,
      citationChunkIds: ['cpcb-n95-mask-guidance', 'cpcb-naqi-categories'],
      titleEn: 'Wear a snugly sealed N95/FFP2 mask on every outdoor trip',
      titleHi: 'बाहर निकलते समय नाक और ठुड्डी पर सील वाला N95 मास्क पहनें',
      summaryEn:
        'Pinch the nose clip tightly; cloth and loose surgical masks let fine PM2.5 leak past cheek gaps.',
      summaryHi: 'नाक की क्लिप ठीक से दबाएं; कपड़े या ढीले सर्जिकल मास्क बारीक PM2.5 कणों को नहीं रोकते।',
      rationaleEn:
        'ICMR/CPCB notes fit-checked N95/FFP2 respirators filter >=95% of fine PM2.5 particles.',
      rationaleHi: 'ICMR/CPCB के अनुसार सही फिट वाला N95/FFP2 मास्क >=95% बारीक PM2.5 कणों को छानता है।',
    });
  }

  return candidates;
}
