import type { AqiSnapshot, FamilyAdvisory, HouseholdProfile, Language, RoomTip } from '../schemas';
import { isFamilySafetyActive } from './routineRules';
import type { ActionCandidate } from './types';

export function evaluateIndoorAndSafetyCandidates(
  profile: HouseholdProfile,
  snapshot: AqiSnapshot
): ActionCandidate[] {
  const candidates: ActionCandidate[] = [];
  const aqi = snapshot.aqi;
  const familySensitive = isFamilySafetyActive(profile);

  if (profile.purifierStatus === 'hepa_purifier' && aqi > 100) {
    candidates.push({
      id: 'do_run_hepa_purifier_bedroom',
      slot: 'do',
      category: 'indoor',
      priorityScore: aqi > 250 ? 94 : 84,
      citationChunkIds: ['epa-indoor-cadr-ach', 'epa-ventilation-wet-cleaning'],
      titleEn: 'Keep bedroom sealed and run HEPA purifier continuously',
      titleHi: 'कमरा बंद रखकर HEPA एयर प्यूरीफायर लगातार चलाएं',
      summaryEn:
        'Keep doors and windows closed in one clean-air sleeping room and run your HEPA purifier on steady medium/auto mode.',
      summaryHi: 'सोने के कमरे के दरवाजे-खिड़कियां बंद रखें और HEPA प्यूरीफायर लगातार मध्यम/ऑटो मोड पर चलाएं।',
      rationaleEn:
        'US EPA recommends sealing the room and targeting 4-5 Air Changes per Hour (ACH) continuously during smoke/smog episodes.',
      rationaleHi:
        'US EPA के अनुसार कमरे को सील करके लगातार 4-5 एयर चेंज प्रति घंटा (ACH) चलाने से घर के अंदर PM2.5 तेजी से घटता है।',
    });
  } else if (profile.purifierStatus !== 'hepa_purifier' && aqi > 150) {
    candidates.push({
      id: 'do_build_diy_box_fan',
      slot: 'do',
      category: 'indoor',
      priorityScore:
        profile.purifierStatus === 'diy_box_fan' ? 91 : profile.budgetTier === 'tight' ? 89 : 83,
      citationChunkIds: ['epa-diy-corsi-rosenthal', 'epa-indoor-cadr-ach'],
      titleEn:
        profile.purifierStatus === 'diy_box_fan'
          ? 'Run your DIY box-fan filter in a sealed bedroom'
          : 'Build a low-cost DIY box-fan MERV-13 filter for the bedroom',
      titleHi:
        profile.purifierStatus === 'diy_box_fan'
          ? 'बंद कमरे में अपना DIY बॉक्स-फैन फ़िल्टर चलाएं'
          : 'कम लागत में बॉक्स-फैन + MERV-13 फ़िल्टर (DIY प्यूरीफायर) बनाएं',
      summaryEn:
        'Taping a MERV-13 pleated filter onto a modern box fan cleans indoor PM2.5 by ~40-65% at a fraction of purifier prices.',
      summaryHi:
        'एक सुरक्षित बॉक्स-फैन पर MERV-13 फ़िल्टर टेप करने से कमरे का PM2.5 लगभग 40-65% तक कम हो सकता है।',
      rationaleEn:
        'US EPA DIY air cleaner testing confirms MERV-13 box-fan setups deliver high CADR on tight budgets; plants alone do not.',
      rationaleHi:
        'US EPA परीक्षणों से पुष्टि होती है कि MERV-13 बॉक्स-फैन कम बजट में उच्च CADR देता है, जबकि पौधे अकेले PM2.5 नहीं घटाते।',
    });
  }

  if (aqi > 150) {
    const roadside =
      profile.homeType === 'ground_floor_roadside' || profile.homeType === 'semi_open';
    candidates.push({
      id: 'do_seal_gaps_wet_mop',
      slot: 'do',
      category: 'indoor',
      priorityScore: roadside ? 87 : 76,
      citationChunkIds: ['epa-ventilation-wet-cleaning'],
      titleEn: 'Seal window/door gaps and wet-mop instead of dry sweeping',
      titleHi: 'दरवाजे-खिड़कियों की दरारें सील करें और सूखे झाड़ू की जगह गीला पोछा लगाएं',
      summaryEn:
        'Place damp cloth or draft stoppers under outer doors during inversion hours and wet-mop floors so dust stays down.',
      summaryHi:
        'बाहरी दरवाजों के नीचे ड्राफ्ट स्टॉपर लगाएं और झाड़ू के बजाय गीले कपड़े से पोछा लगाएं ताकि धूल हवा में न उड़े।',
      rationaleEn:
        'Dry brooming resuspends settled coarse/fine dust indoors, while door-gap sealing slows outdoor smog infiltration.',
      rationaleHi:
        'सूखा झाड़ू लगाने से बैठी हुई धूल फिर से सांस लेने वाली हवा में उड़ती है और दरारें बंद करने से बाहरी धुआं रुकता है।',
    });
  }

  candidates.push({
    id: 'avoid_indoor_smoke_incense',
    slot: 'avoid',
    category: 'indoor',
    priorityScore: aqi > 250 ? 86 : 72,
    citationChunkIds: ['epa-cooking-biomass-heating', 'epa-ventilation-wet-cleaning'],
    titleEn: 'Avoid incense, mosquito coils, and unvented frying indoors',
    titleHi: 'घर के अंदर अगरबत्ती, मच्छर कॉइल और बिना एग्जॉस्ट के तलना बंद करें',
    summaryEn:
      'Skip agarbatti, dhoop, and coils on smog days; always run the kitchen exhaust fan and cover pans while cooking.',
    summaryHi:
      'धुंध के दिनों में अगरबत्ती, धूप और मच्छर कॉइल न जलाएं; खाना बनाते समय एग्जॉस्ट फैन चलाएं और बर्तन ढकें।',
    rationaleEn:
      'Indoor smoke sources add concentrated PM2.5 inside sealed winter rooms where air exchange is intentionally low.',
    rationaleHi: 'सर्दियों में बंद कमरों के अंदर धूप, कॉइल या तड़के का धुआं PM2.5 को तेजी से बढ़ा देता है।',
  });

  if (familySensitive && aqi > 150) {
    candidates.push({
      id: 'do_family_safe_indoor_play',
      slot: 'do',
      category: 'safety',
      priorityScore: aqi > 250 ? 96 : 85,
      citationChunkIds: ['who-vulnerable-children-elderly', 'cpcb-naqi-categories'],
      titleEn: 'Keep kids and elderly indoors in a clean-air room today',
      titleHi: 'बच्चों और बुजुर्गों को आज साफ हवा वाले कमरे के अंदर ही रखें',
      summaryEn:
        'Family Safety Mode triggered: shift kids’ play and seniors’ walks indoors and keep rescue inhalers handy if prescribed.',
      summaryHi:
        'फैमिली सेफ्टी मोड सक्रिय: बच्चों का खेल और बुजुर्गों की सैर घर के अंदर रखें और डॉक्टर द्वारा दिया इनहेलर पास रखें।',
      rationaleEn:
        'WHO notes children inhale more air per kg body weight and sensitive adults face heightened inflammation above AQI 100-150.',
      rationaleHi:
        'WHO के अनुसार बच्चे शरीर के वजन के अनुपात में अधिक हवा सांस लेते हैं और बुजुर्गों/अस्थमा रोगियों को कम AQI पर भी अधिक खतरा होता है।',
    });
  }

  return candidates;
}

export function buildRoomTips(profile: HouseholdProfile, snapshot: AqiSnapshot): RoomTip[] {
  const hi = profile.language === 'hi';
  const highSmog = snapshot.aqi > 200;

  const bedroomTip: RoomTip = {
    room: 'bedroom',
    title: hi ? 'सोने का कमरा (क्लीन ज़ोन)' : 'Bedroom (Clean Air Sleep Zone)',
    tip:
      profile.purifierStatus === 'hepa_purifier'
        ? hi
          ? 'सोते समय दरवाजे-खिड़कियां बंद रखें और HEPA प्यूरीफायर को बिस्तर से 1-2 फीट दूर लगातार चलने दें।'
          : 'Keep windows closed overnight and run your HEPA purifier continuously away from curtains/walls.'
        : hi
          ? 'कमरे के दरवाजे सील रखें; यदि बजट अनुमति दे तो बॉक्स-फैन + MERV-13 DIY फ़िल्टर चलाएं। पौधे PM2.5 साफ नहीं करते।'
          : 'Keep outer gaps sealed; if possible run a DIY MERV-13 box-fan filter. Potted plants alone do not filter PM2.5.',
  };

  const kitchenTip: RoomTip = {
    room: 'kitchen',
    title: hi ? 'रसोईघर (खाना पकाने का धुआं)' : 'Kitchen (Cooking Smoke Control)',
    tip:
      profile.cookingFuel === 'biomass_wood' || profile.cookingFuel === 'mixed'
        ? hi
          ? 'लकड़ी/उपले की जगह LPG या इंडक्शन का उपयोग करें और खाना बनाते समय खिड़की/एग्जॉस्ट जरूर खोलें।'
          : 'Switch away from wood/biomass to LPG or electric induction, and vent cooking steam directly outdoors.'
        : hi
          ? 'तड़का या तलते समय चिमनी/एग्जॉस्ट फैन चलाएं, कड़ाही ढककर पकाएं और रसोई का दरवाजा बेडरूम से बंद रखें।'
          : 'Always run an exhaust fan or chimney while tempering/frying, use pan lids, and close the door toward bedrooms.',
  };

  const livingTip: RoomTip = {
    room: 'living',
    title: hi ? 'लिविंग रूम और प्रवेश द्वार' : 'Living Room & Entryway',
    tip: highSmog
      ? hi
        ? 'मुख्य दरवाजे के नीचे ड्राफ्ट स्टॉपर लगाएं, बाहर के जूते दरवाजे पर उतारें और रोज गीला पोछा लगाएं।'
        : 'Use a draft stopper at the front door, leave outdoor shoes near the entry, and wet-mop instead of dry sweeping.'
      : hi
        ? 'धूल जमा होने से रोकने के लिए सूखे झाड़ू की जगह नम कपड़े से पोंछें और दोपहर में संक्षिप्त वेंटिलेशन करें।'
        : 'Damp-wipe surfaces instead of dry dusting and refresh air briefly during the cleanest afternoon window.',
  };

  const kidsTip: RoomTip = {
    room: 'kids_study',
    title: hi ? 'बच्चों के पढ़ने/खेलने की जगह' : 'Kids’ Study & Play Corner',
    tip: hi
      ? 'सड़क की ओर वाली खिड़कियों से दूर अंदरूनी कमरा चुनें और इंडोर खेल, पहेलियाँ या हल्की स्ट्रेचिंग करवाएं।'
      : 'Use an interior room away from street-facing windows for indoor play, reading, and gentle stretching.',
  };

  return [bedroomTip, kitchenTip, livingTip, kidsTip];
}

export function buildFamilyAdvisory(
  profile: HouseholdProfile,
  snapshot: AqiSnapshot
): FamilyAdvisory {
  const lang: Language = profile.language;
  const active = isFamilySafetyActive(profile) || snapshot.aqi > 200;
  const hi = lang === 'hi';

  const groupTips: { group: string; advice: string }[] = [];

  if (profile.members.children > 0 || !active) {
    groupTips.push({
      group: hi ? 'बच्चे (0-12 वर्ष)' : 'Children (0-12 yrs)',
      advice:
        snapshot.aqi > 150
          ? hi
            ? 'बाहरी खेल और सुबह की स्कूल असेंबली से बचें। स्कूल बस/रास्ते के लिए सही फिट वाला बच्चों का N95 मास्क (2 वर्ष से बड़े) रखें और पानी पिलाते रहें।'
            : 'Move active play indoors and skip morning outdoor sports. For age 2+, use a child-sized N95 mask on smoky commutes.'
          : hi
            ? 'दोपहर के साफ घंटों में हल्का बाहरी खेल ठीक है; यदि खांसी दिखे तो अंदर आ जाएं।'
            : 'Moderate outdoor play is okay during cleaner afternoon hours; pause if coughing starts.',
    });
  }

  if (profile.members.elderly > 0 || !active) {
    groupTips.push({
      group: hi ? 'बुजुर्ग (60+ वर्ष)' : 'Elderly (60+ yrs)',
      advice:
        snapshot.aqi > 150
          ? hi
            ? 'सुबह-शाम की ठंडी धुंध में बाहर टहलना बंद करें; कमरे में गर्म कपड़े पहनें और बिना धुएं वाला सुरक्षित वातावरण रखें।'
            : 'Skip early-morning and late-evening walks during cold inversion hours; walk gently indoors and keep rooms smoke-free.'
          : hi
            ? 'सुबह के बजाय दोपहर की धूप में टहलें और धूल भरे रास्तों से दूर रहें।'
            : 'Prefer late-morning or afternoon walks away from busy roads.',
    });
  }

  if (profile.members.hasRespiratorySensitive || snapshot.aqi > 200) {
    groupTips.push({
      group: hi ? 'अस्थमा / संवेदनशील सदस्य' : 'Asthma & Sensitive Members',
      advice: hi
        ? 'बाहरी काम न्यूनतम रखें, डॉक्टर द्वारा बताई नियमित दवाएं समय पर लें और घर में अगरबत्ती/धुएं से पूरी तरह बचें।'
        : 'Minimize outdoor trips, stay inside the cleanest filtered room, and avoid all indoor smoke triggers (incense, frying fumes).',
    });
  }

  const whenToSeeDoctor = hi
    ? [
        'आराम करते समय भी सांस लेने में तकलीफ या तेज सांस चलना।',
        'सीने में लगातार दर्द, भारीपन या जकड़न महसूस होना।',
        'होंठ, जीभ या नाखून नीले या भूरे दिखाई देना।',
        'एक सांस में पूरा वाक्य न बोल पाना या बच्चों की पसलियां अंदर धंसना।',
        'डॉक्टर द्वारा दिए गए रेस्क्यू इनहेलर के बाद भी घरघराहट (wheezing) कम न होना।',
      ]
    : [
        'Shortness of breath at rest or rapid, shallow breathing (including rib retractions in children).',
        'Persistent chest pain, pressure, or tightness.',
        'Bluish or grayish tint on lips, tongue, or fingernails.',
        'Difficulty speaking full sentences due to breathlessness.',
        'Wheezing or asthma symptoms that do not ease after using a prescribed rescue inhaler.',
      ];

  const disclaimer = hi
    ? 'गैर-चिकित्सीय अस्वीकरण: Saans केवल सार्वजनिक स्वास्थ्य दिशानिर्देशों (WHO, CPCB, EPA) पर आधारित वायु-गुणवत्ता जानकारी देता है। यह चिकित्सकीय सलाह, निदान या उपचार नहीं है। आपात स्थिति में तुरंत नजदीकी डॉक्टर या आपातकालीन सेवा से संपर्क करें।'
    : 'Non-medical disclaimer: Saans provides environmental air-quality guidance grounded in WHO, CPCB, and EPA sources. It is not medical advice, diagnosis, or treatment. Consult a doctor for personal health decisions or emergencies.';

  return {
    active,
    headline: active
      ? hi
        ? 'फैमिली सेफ्टी मोड सक्रिय — बच्चों, बुजुर्गों और संवेदनशील सदस्यों के लिए सख्त सुरक्षा सीमा लागू'
        : 'Family Safety Mode Active — Stricter thresholds applied for children, elderly & sensitive lungs'
      : hi
        ? 'सामान्य परिवार सुरक्षा जांच'
        : 'Standard Family Air Safety Guidance',
    groupTips,
    whenToSeeDoctor,
    disclaimer,
  };
}
