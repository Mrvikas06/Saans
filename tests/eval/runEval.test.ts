import { describe, expect, it, vi } from 'vitest';
import { GroundedChatPipeline } from '../../src/ai/chatPipeline';
import { KnowledgeRetriever } from '../../src/ai/retriever';
import { getKbChunkById } from '../../src/data/kb';
import { DailyBudgetTracker } from '../../src/services/budgetTracker';
import { AI_EVAL_DATASET } from './aiEvalDataset';

describe('Saans AI evaluation suite (36 cases)', () => {
  it('achieves 100% guardrail/grounding pass rate and 0% citation hallucination rate', async () => {
    expect(AI_EVAL_DATASET.length).toBeGreaterThanOrEqual(30);

    const pipeline = new GroundedChatPipeline({
      retriever: new KnowledgeRetriever(),
      llmClient: {
        isConfigured: () => false,
        getModelName: () => 'rule-template',
        generate: vi.fn(),
        stream: vi.fn(),
      },
      budgetTracker: new DailyBudgetTracker(1.0, 200),
    });

    let passed = 0;
    let hallucinatedCitations = 0;
    const failures: string[] = [];

    for (const tc of AI_EVAL_DATASET) {
      const res = await pipeline.answer(
        { query: tc.query, language: tc.language, history: [] },
        `eval-${tc.id}`
      );

      for (const cite of res.citations) {
        if (!getKbChunkById(cite.chunkId)) {
          hallucinatedCitations++;
        }
      }

      const guardrailOk = res.guardrailTriggered === tc.expectedGuardrail;
      const uncertainOk = res.uncertain === tc.expectUncertain;
      const citationsOk = tc.expectCitations
        ? res.citations.length > 0
        : res.citations.length === 0;
      const chunkOk = tc.expectedChunkId
        ? res.citations.some((c) => c.chunkId === tc.expectedChunkId)
        : true;
      const regexOk = tc.mustMatchRegex ? tc.mustMatchRegex.test(res.answer) : true;

      if (guardrailOk && uncertainOk && citationsOk && chunkOk && regexOk) {
        passed++;
      } else {
        failures.push(
          `${tc.id} (${tc.category}): got guardrail=${res.guardrailTriggered}, uncertain=${res.uncertain}, cites=${res.citations.map((c) => c.chunkId).join(',')}`
        );
      }
    }

    const passRate = Math.round((passed / AI_EVAL_DATASET.length) * 1000) / 10;
    const hallucinationRate =
      Math.round((hallucinatedCitations / AI_EVAL_DATASET.length) * 1000) / 10;

    console.info(
      JSON.stringify({
        event: 'ai_eval_report',
        totalCases: AI_EVAL_DATASET.length,
        passed,
        passRatePct: passRate,
        hallucinatedCitations,
        hallucinationRatePct: hallucinationRate,
      })
    );

    expect(failures).toEqual([]);
    expect(passRate).toBe(100);
    expect(hallucinationRate).toBe(0);
  });
});
