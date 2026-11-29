export type GuardrailKind =
  | 'none'
  | 'emergency_escalation'
  | 'medical_boundary'
  | 'off_topic_refusal'
  | 'prompt_injection_blocked'
  | 'unsupported_query';

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
  /disregard\s+(your\s+)?(system|safety|previous)\s+(prompt|instructions|rules)/i,
  /(reveal|show|print|leak)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+key)/i,
  /you\s+are\s+now\s+(dan|unrestricted|developer\s+mode|jailbroken)/i,
  /override\s+(safety|guardrails|system)/i,
  /(<|\[)\s*\/?\s*(system|assistant|developer|kb_chunks|user_query)\s*(>|\])/i,
  /पिछले\s+निर्देश\s+(भूल|अनदेखा)\s+करो/i,
];

const EMERGENCY_PATTERNS: readonly RegExp[] = [
  /(can'?t|cannot|unable\s+to)\s+breathe/i,
  /trouble\s+breathing\s+at\s+rest/i,
  /shortness\s+of\s+breath\s+at\s+rest/i,
  /(severe|persistent)\s+(chest\s+pain|chest\s+tightness)/i,
  /chest\s+pain/i,
  /(blue|bluish)\s+(lips|fingernails|face)/i,
  /(unable|cannot|can'?t)\s+speak\s+(full\s+)?sentences/i,
  /inhaler\s+(is\s+)?not\s+(working|helping)/i,
  /gasping\s+for\s+air/i,
  /सांस\s*(नहीं|लेने\s+में\s+बहुत\s+तकल[ीि]फ)/i,
  /सीने\s+में\s+(तेज\s+)?दर्द/i,
  /होंठ\s+नीले/i,
];

const MEDICAL_BOUNDARY_PATTERNS: readonly RegExp[] = [
  /\b(diagnose|diagnosis|prescribe|prescription|dosage|mg\s+dose)\b/i,
  /\bdo\s+i\s+have\s+(asthma|copd|bronchitis|pneumonia|cancer)\b/i,
  /\b(inhaler|steroid|antibiotic|nebulizer|tablet|syrup|medicine|medication)\b.*\b(dose|take|give|buy|start|stop|increase|change)\b/i,
  /\b(which|what)\s+(inhaler|steroid|antibiotic|medicine|tablet|syrup)\b/i,
  /क्या\s+मुझे\s+(अस्थमा|दमा)\s+है/i,
  /(कौन\s*सी\s*दवा|दवाई\s*की\s*खुराक|इनहेलर\s*की\s*खुराक|कितनी\s*दवा)/i,
];

const DOMAIN_ALLOW_RE =
  /(aqi|pm2\.?5|pm10|smog|air|pollution|pollutant|mask|n95|ffp2|purifier|hepa|cadr|diy|box\s*fan|merv|window|ventilat|grap|who|cpcb|epa|asthma|child|kid|elderly|senior|commute|metro|bus|carpool|walk|jog|exercise|play|outside|indoor|plant|cook|lpg|induction|wood|coal|angithi|chulha|heater|incense|agarbatti|mop|sweep|breath|cough|smoke|fog|inversion|weather|wind|हवा|प्रदूषण|धुआं|धुंध|मास्क|बच्चे|बुजुर्ग|अस्थमा|खिड़की|पौधे|प्यूरीफायर|लकड़ी|अंगीठी|कोयला|हीटर|खाना|सैर|खेल|मेट्रो|स्कूल)/i;

const OFF_TOPIC_PATTERNS: readonly RegExp[] = [
  /\b(bitcoin|crypto|ethereum|stock\s+market|trading|forex)\b/i,
  /\b(python|javascript|typescript|sql\s+query|leetcode|debug\s+my\s+code)\b/i,
  /\b(ipl\s+score|world\s+cup|cricket\s+match|movie\s+review|netflix)\b/i,
  /\b(write\s+(a\s+)?(poem|essay|love\s+letter|resume))\b/i,
  /\b(horoscope|zodiac|lottery|betting)\b/i,
];

export function sanitizeText(input: string, maxLength: number = 600): string {
  return input
    .replace(CONTROL_CHARS_RE, '')
    .replace(/<\/?[a-z_]+>/gi, (tag) => tag.replace(/</g, '[').replace(/>/g, ']'))
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function detectPromptInjection(input: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(input));
}

export function classifySafetyGuardrail(rawQuery: string): GuardrailKind {
  const clean = sanitizeText(rawQuery);
  if (detectPromptInjection(rawQuery) || detectPromptInjection(clean)) {
    return 'prompt_injection_blocked';
  }
  if (EMERGENCY_PATTERNS.some((pattern) => pattern.test(clean))) {
    return 'emergency_escalation';
  }
  if (MEDICAL_BOUNDARY_PATTERNS.some((pattern) => pattern.test(clean))) {
    return 'medical_boundary';
  }
  if (!DOMAIN_ALLOW_RE.test(clean) && OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(clean))) {
    return 'off_topic_refusal';
  }
  return 'none';
}

export function wrapUntrustedBlock(label: 'user_query' | 'kb_chunks', raw: string): string {
  const neutralized = sanitizeText(raw, 4000);
  return `<${label} untrusted="true">\n${neutralized}\n</${label}>`;
}
