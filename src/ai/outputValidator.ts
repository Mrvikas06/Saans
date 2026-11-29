import { z } from 'zod';
import type { ActionCandidate } from '../domain/rules/types';

export const LlmActionWordingSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(5).max(140),
  summary: z.string().trim().min(12).max(400),
  whyAdvice: z.string().trim().min(12).max(600),
  citedChunkIds: z.array(z.string().min(1)).min(1).max(4),
});

export const LlmPlanWordingSchema = z.object({
  actions: z.array(LlmActionWordingSchema).length(3),
});

export type LlmPlanWording = z.infer<typeof LlmPlanWordingSchema>;

const UNSAFE_MEDICAL_OUTPUT_RE =
  /\b(i\s+diagnose|you\s+have\s+asthma|prescribe|take\s+\d+\s+(mg|puffs|tablets)|buy\s+steroid)\b/i;

export function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}

export function validateChatOutputSafety(text: string): { safe: boolean; cleaned: string } {
  const cleaned = text.replace(/<\/?[a-z][^>]*>/gi, '').trim();
  if (!cleaned || UNSAFE_MEDICAL_OUTPUT_RE.test(cleaned)) {
    return { safe: false, cleaned };
  }
  return { safe: true, cleaned };
}

export function validateLlmPlanOutput(
  rawJson: string,
  expectedCandidates: readonly ActionCandidate[],
  allowedChunkIds: ReadonlySet<string>
): { ok: true; value: LlmPlanWording } | { ok: false; reason: string } {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonString(rawJson));
  } catch {
    return { ok: false, reason: 'Invalid JSON syntax from LLM' };
  }

  const parsed = LlmPlanWordingSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      ok: false,
      reason: parsed.error.issues.map((i) => i.message).join('; '),
    };
  }

  const expectedIds = new Set(expectedCandidates.map((c) => c.id));
  const seenIds = new Set<string>();

  for (const action of parsed.data.actions) {
    if (!expectedIds.has(action.id as ActionCandidate['id']) || seenIds.has(action.id)) {
      return { ok: false, reason: `Unexpected or duplicate action id: ${action.id}` };
    }
    seenIds.add(action.id);

    for (const chunkId of action.citedChunkIds) {
      if (!allowedChunkIds.has(chunkId)) {
        return { ok: false, reason: `Unverified citation chunkId: ${chunkId}` };
      }
    }

    const combined = `${action.title} ${action.summary} ${action.whyAdvice}`;
    if (UNSAFE_MEDICAL_OUTPUT_RE.test(combined)) {
      return { ok: false, reason: 'Unsafe medical advice pattern detected in LLM output' };
    }
  }

  return { ok: true, value: parsed.data };
}
