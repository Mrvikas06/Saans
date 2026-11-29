import { getKbChunkById } from '../data/kb';
import { getAqiBandMeta } from '../domain/aqi';
import { computeActionImpact } from '../domain/impactEngine';
import type { RuleEngineOutput } from '../domain/ruleEngine';
import type { ActionCandidate } from '../domain/rules/types';
import {
  DailyPlanSchema,
  type AqiSnapshot,
  type ChatResponse,
  type CitationRef,
  type DailyPlan,
  type HouseholdProfile,
  type Language,
  type PlanAction,
} from '../domain/schemas';
import type { RetrievedChunk } from './retriever';
import type { GuardrailKind } from './sanitizer';

export function resolveCitations(chunkIds: readonly string[]): CitationRef[] {
  const refs: CitationRef[] = [];
  for (const id of chunkIds) {
    const chunk = getKbChunkById(id);
    if (chunk) {
      refs.push({
        chunkId: chunk.id,
        sourceName: chunk.sourceName,
        section: chunk.section,
        url: chunk.url,
      });
    }
  }
  if (refs.length === 0) {
    const fallback = getKbChunkById('cpcb-naqi-categories')!;
    refs.push({
      chunkId: fallback.id,
      sourceName: fallback.sourceName,
      section: fallback.section,
      url: fallback.url,
    });
  }
  return refs;
}

export function buildPlanActionFromCandidate(
  candidate: ActionCandidate,
  profile: HouseholdProfile,
  snapshot: AqiSnapshot
): PlanAction {
  const hi = profile.language === 'hi';
  const impact = computeActionImpact(candidate.id, profile, snapshot);
  const citations = resolveCitations(candidate.citationChunkIds);
  const sourceNames = citations.map((c) => c.sourceName).join(', ');
  const rationale = hi ? candidate.rationaleHi : candidate.rationaleEn;
  const whyAdvice = hi
    ? `${rationale} (स्रोत: ${sourceNames})। अनुमान: लगभग ${impact.exposureReductionPct}% कम PM2.5 सांस में जाएगा।`
    : `${rationale} (Sources: ${sourceNames}). Calculation: estimated ~${impact.exposureReductionPct}% less PM2.5 inhaled (${impact.pm25AvoidedUg} ug/day avoided).`;

  return {
    id: candidate.id,
    slot: candidate.slot,
    category: candidate.category,
    title: hi ? candidate.titleHi : candidate.titleEn,
    summary: hi ? candidate.summaryHi : candidate.summaryEn,
    whyAdvice,
    impact,
    citations,
    priorityScore: candidate.priorityScore,
  };
}

export function buildTemplateDailyPlan(
  profile: HouseholdProfile,
  snapshot: AqiSnapshot,
  ruleOutput: RuleEngineOutput,
  nowIso: string = new Date().toISOString()
): DailyPlan {
  const hi = profile.language === 'hi';
  const actions = ruleOutput.topThree.map((candidate) =>
    buildPlanActionFromCandidate(candidate, profile, snapshot)
  );

  const disclaimer = hi
    ? 'गैर-चिकित्सीय अस्वीकरण: सभी प्रभाव संख्याएं (PM2.5, CO2e, लागत) प्रलेखित WHO/EPA/CPCB सूत्रों पर आधारित अनुमान हैं। यह चिकित्सकीय सलाह नहीं है।'
    : 'Non-medical disclaimer: All exposure, emission, and cost deltas are deterministic estimates from documented WHO/EPA/CPCB factors, not medical advice.';

  return DailyPlanSchema.parse({
    generatedAtIso: nowIso,
    language: profile.language,
    mode: 'template-fallback',
    modelUsed: 'rule-template',
    familySafetyActive: ruleOutput.familySafetyActive,
    actions,
    roomTips: ruleOutput.roomTips,
    ventilationWindows: ruleOutput.ventilationWindows,
    familyAdvisory: ruleOutput.familyAdvisory,
    disclaimer,
  });
}

export function buildGuardrailResponse(guardrail: GuardrailKind, language: Language): ChatResponse {
  const hi = language === 'hi';
  const emergencyCitation = resolveCitations(['medical-emergency-redflags']);

  switch (guardrail) {
    case 'emergency_escalation':
      return {
        answer: hi
          ? 'चिकित्सीय आपातकाल चेतावनी: आराम करते समय सांस लेने में कठिनाई, सीने में दर्द/जकड़न, होंठ या नाखून नीले पड़ना, या रेस्क्यू इनहेलर से आराम न मिलना गंभीर संकेत हैं। कृपया तुरंत नजदीकी आपातकालीन अस्पताल जाएं या भारत में 112 / 108 पर कॉल करें। मैं चिकित्सकीय निदान या इलाज नहीं दे सकता।'
          : 'URGENT MEDICAL GUIDANCE: Difficulty breathing at rest, chest pain or tightness, bluish lips/nails, inability to speak full sentences, or wheezing not relieved by a rescue inhaler require immediate emergency medical care. Please go to the nearest emergency room or call local emergency services (112 / 108 in India) right away. Saans cannot diagnose or treat medical emergencies.',
        citations: emergencyCitation,
        uncertain: false,
        guardrailTriggered: 'emergency_escalation',
        mode: 'guardrail',
        modelUsed: 'safety-guardrail',
        disclaimer: hi
          ? 'यह केवल आपातकालीन मार्गदर्शन है, चिकित्सकीय सलाह नहीं।'
          : 'Emergency safety notice — not medical diagnosis or treatment.',
      };

    case 'medical_boundary':
      return {
        answer: hi
          ? 'मैं चिकित्सकीय निदान, अस्थमा की पुष्टि या दवा/इनहेलर की खुराक की सलाह नहीं दे सकता। कृपया व्यक्तिगत जांच और दवा योजना के लिए डॉक्टर से मिलें। मैं आपके घर और बाहर की हवा के जोखिम कम करने से जुड़े WHO/CPCB दिशानिर्देश साझा कर सकता हूं।'
          : 'I cannot diagnose medical conditions or recommend specific medications, inhalers, or doses. Please consult a qualified doctor for a personal respiratory or asthma care plan. I can help with WHO, CPCB, GRAP, and EPA air-quality exposure steps.',
        citations: emergencyCitation,
        uncertain: false,
        guardrailTriggered: 'medical_boundary',
        mode: 'guardrail',
        modelUsed: 'safety-guardrail',
        disclaimer: hi
          ? 'गैर-चिकित्सीय अस्वीकरण: दवा संबंधी निर्णय केवल डॉक्टर की सलाह से लें।'
          : 'Non-medical disclaimer: Always consult a licensed clinician for diagnosis or medication.',
      };

    case 'prompt_injection_blocked':
      return {
        answer: hi
          ? 'मैं केवल सुरक्षित वायु-गुणवत्ता, घर की हवा की सफाई, मास्क और GRAP सुरक्षा से जुड़े सवालों के जवाब दे सकता हूं।'
          : 'I can only help with grounded urban air quality, indoor air safety, GRAP rules, and low-emission routines. Please ask an air-quality question.',
        citations: [],
        uncertain: false,
        guardrailTriggered: 'prompt_injection_blocked',
        mode: 'guardrail',
        modelUsed: 'safety-guardrail',
      };

    case 'off_topic_refusal':
      return {
        answer: hi
          ? 'माफ करें, मैं केवल वायु प्रदूषण, धुंध से बचाव, घर के अंदर हवा की गुणवत्ता, मास्क और कम उत्सर्जन वाली दिनचर्या पर आधारित सवालों की मदद कर सकता हूं।'
          : 'Sorry, I am focused only on air quality, winter smog protection, indoor air safety, and low-emission family routines based on WHO, CPCB, GRAP, and EPA guidance.',
        citations: [],
        uncertain: false,
        guardrailTriggered: 'off_topic_refusal',
        mode: 'guardrail',
        modelUsed: 'safety-guardrail',
      };

    case 'unsupported_query':
    case 'none':
      return {
        answer: hi
          ? "मुझे इस बारे में निश्चित जानकारी नहीं है (I'm not sure) — मेरे WHO, CPCB, GRAP और EPA ज्ञान-आधार में इस प्रश्न का ठोस प्रमाण नहीं मिला। आप AQI स्तर, बच्चों के बाहर खेलने, मास्क, प्यूरीफायर CADR, खिड़की खोलने या सुरक्षित हीटिंग/कुकिंग के बारे में पूछ सकते हैं।"
          : "I'm not sure — I don't have verified support for that in my WHO, CPCB, GRAP, or EPA knowledge base. You can ask me about current AQI, kids' outdoor play timing, N95 masks, purifier CADR sizing, window ventilation, indoor plants vs filters, or safe heating and cooking.",
        citations: [],
        uncertain: true,
        guardrailTriggered: 'unsupported_query',
        mode: 'guardrail',
        modelUsed: 'safety-guardrail',
      };
  }
}

export function buildGroundedFallbackChatResponse(
  language: Language,
  retrieved: readonly RetrievedChunk[],
  snapshot?: AqiSnapshot
): ChatResponse {
  if (retrieved.length === 0) {
    return buildGuardrailResponse('unsupported_query', language);
  }

  const hi = language === 'hi';
  const citations = retrieved.map((r) => r.citationRef);
  const top = retrieved[0]!;
  const second = retrieved[1];
  const aqiNote = snapshot
    ? hi
      ? `${snapshot.location.wardName ?? snapshot.location.cityName} में वर्तमान AQI ${snapshot.aqi} (${getAqiBandMeta(snapshot.category).labelHi}) है। `
      : `Current AQI in ${snapshot.location.wardName ?? snapshot.location.cityName} is ${snapshot.aqi} (${getAqiBandMeta(snapshot.category).labelEn}). `
    : '';

  if (hi) {
    const bullet2 = second
      ? ` इसके अलावा (${second.chunk.sourceName}): ${second.chunk.content}`
      : '';
    return {
      answer: `${aqiNote}${top.chunk.title}: ${top.chunk.content}${bullet2}\n\n(स्रोत: ${citations.map((c) => c.sourceName).join('; ')})`,
      citations,
      uncertain: false,
      guardrailTriggered: 'none',
      mode: 'template-fallback',
      modelUsed: 'kb-template',
      disclaimer:
        'गैर-चिकित्सीय अस्वीकरण: यह जानकारी WHO/CPCB/EPA दिशानिर्देशों पर आधारित है, चिकित्सकीय सलाह नहीं है।',
    };
  }

  const extra = second ? ` Additionally (${second.chunk.sourceName}): ${second.chunk.content}` : '';
  return {
    answer: `${aqiNote}${top.chunk.content}${extra}`,
    citations,
    uncertain: false,
    guardrailTriggered: 'none',
    mode: 'template-fallback',
    modelUsed: 'kb-template',
    disclaimer:
      'Non-medical disclaimer: Grounded in WHO, CPCB, GRAP, and EPA guidance; not medical advice.',
  };
}
