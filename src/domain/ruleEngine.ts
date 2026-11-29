import type {
  AqiSnapshot,
  FamilyAdvisory,
  HouseholdProfile,
  RoomTip,
  VentilationWindow,
} from './schemas';
import { computeVentilationWindows } from './ventilation';
import {
  buildFamilyAdvisory,
  buildRoomTips,
  evaluateIndoorAndSafetyCandidates,
} from './rules/indoorRules';
import { evaluateRoutineCandidates, isFamilySafetyActive } from './rules/routineRules';
import type { ActionCandidate } from './rules/types';

export interface RuleEngineOutput {
  familySafetyActive: boolean;
  topThree: [ActionCandidate, ActionCandidate, ActionCandidate];
  allCandidates: ActionCandidate[];
  roomTips: RoomTip[];
  ventilationWindows: VentilationWindow[];
  familyAdvisory: FamilyAdvisory;
}

const BACKUP_DO: ActionCandidate = {
  id: 'do_seal_gaps_wet_mop',
  slot: 'do',
  category: 'indoor',
  priorityScore: 70,
  citationChunkIds: ['epa-ventilation-wet-cleaning'],
  titleEn: 'Wet-mop floors and keep outer door gaps sealed',
  titleHi: 'फर्श पर गीला पोछा लगाएं और बाहरी दरवाजों की दरारें बंद रखें',
  summaryEn:
    'Trap settled dust with wet mopping instead of dry sweeping and block roadside drafts.',
  summaryHi: 'झाड़ू की जगह गीला पोछा लगाएं और बाहर से आने वाली धूल की दरारें बंद रखें।',
  rationaleEn: 'EPA indoor PM guidance notes wet cleaning prevents fine particle resuspension.',
  rationaleHi: 'EPA के अनुसार गीला पोछा लगाने से बैठी हुई धूल फिर से हवा में नहीं उड़ती।',
};

const BACKUP_AVOID: ActionCandidate = {
  id: 'avoid_indoor_smoke_incense',
  slot: 'avoid',
  category: 'indoor',
  priorityScore: 70,
  citationChunkIds: ['epa-cooking-biomass-heating'],
  titleEn: 'Avoid incense, mosquito coils, and unvented frying indoors',
  titleHi: 'घर के अंदर अगरबत्ती, मच्छर कॉइल और बिना एग्जॉस्ट के तलने से बचें',
  summaryEn:
    'Keep indoor sources clean by running your kitchen exhaust fan and skipping agarbatti.',
  summaryHi: 'रसोई का एग्जॉस्ट चलाएं और घर के अंदर अगरबत्ती या कॉइल जलाने से बचें।',
  rationaleEn: 'Indoor combustion adds high PM2.5 inside sealed winter rooms.',
  rationaleHi: 'बंद कमरों में अगरबत्ती या धुएं से घर के अंदर PM2.5 तेजी से बढ़ता है।',
};

const BACKUP_SWAP: ActionCandidate = {
  id: 'swap_errands_to_clean_window',
  slot: 'swap',
  category: 'routine',
  priorityScore: 75,
  citationChunkIds: ['who-exercise-timing', 'cpcb-commute-alternatives'],
  titleEn: 'Swap rush-hour outdoor errands for the 1-4 PM cleaner window',
  titleHi: 'सुबह-शाम की भीड़ के बजाय दोपहर 1-4 बजे के साफ समय में बाहर के काम निपटाएं',
  summaryEn:
    'Combine grocery or pharmacy runs during afternoon mixing hours or consolidate into one neighborhood delivery.',
  summaryHi: 'बाजार या दवा के काम दोपहर की धूप वाले घंटों में निपटाएं जब धुंध छंटती है।',
  rationaleEn:
    'Afternoon thermal mixing lowers ground-level PM2.5 compared to morning/evening inversion peaks.',
  rationaleHi: 'दोपहर में सतही हवा गर्म होने से सुबह और शाम की तुलना में जमीन के पास धुंध कम होती है।',
};

export function runRuleEngine(profile: HouseholdProfile, snapshot: AqiSnapshot): RuleEngineOutput {
  const familySafetyActive = isFamilySafetyActive(profile);
  const raw = [
    ...evaluateRoutineCandidates(profile, snapshot),
    ...evaluateIndoorAndSafetyCandidates(profile, snapshot),
    BACKUP_SWAP,
  ];

  // Deduplicate by action id, keeping highest priority score.
  const dedupedMap = new Map<string, ActionCandidate>();
  for (const item of raw) {
    const existing = dedupedMap.get(item.id);
    if (!existing || item.priorityScore > existing.priorityScore) {
      dedupedMap.set(item.id, item);
    }
  }

  const sorted = [...dedupedMap.values()].sort((a, b) => b.priorityScore - a.priorityScore);

  const bestDo = sorted.find((c) => c.slot === 'do') ?? BACKUP_DO;
  const bestAvoid = sorted.find((c) => c.slot === 'avoid') ?? BACKUP_AVOID;
  const bestSwap = sorted.find((c) => c.slot === 'swap') ?? BACKUP_SWAP;

  const topThreeList = [bestDo, bestAvoid, bestSwap].sort(
    (a, b) => b.priorityScore - a.priorityScore
  );

  return {
    familySafetyActive,
    topThree: [topThreeList[0]!, topThreeList[1]!, topThreeList[2]!],
    allCandidates: sorted,
    roomTips: buildRoomTips(profile, snapshot),
    ventilationWindows: computeVentilationWindows(snapshot.hourly, {
      familySafetyActive,
      language: profile.language,
    }),
    familyAdvisory: buildFamilyAdvisory(profile, snapshot),
  };
}
