import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { GroundedChatPipeline } from '../../src/ai/chatPipeline';
import { KnowledgeRetriever } from '../../src/ai/retriever';
import { createChatRouter } from '../../src/api/routes/chat';
import { DailyBudgetTracker } from '../../src/services/budgetTracker';

describe('POST /api/chat SSE and validation integration', () => {
  const pipeline = new GroundedChatPipeline({
    retriever: new KnowledgeRetriever(),
    llmClient: {
      isConfigured: () => false,
      getModelName: () => 'rule-template',
      generate: vi.fn(),
      stream: vi.fn(),
    },
    budgetTracker: new DailyBudgetTracker(0.15, 50),
  });

  it('streams token and done SSE events for grounded questions', async () => {
    const app = new Hono().route('/api', createChatRouter(pipeline));

    const res = await app.request('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Is burning wood indoors okay?', language: 'en' }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/event-stream');
    const sseText = await res.text();
    expect(sseText).toContain('event: token');
    expect(sseText).toContain('event: done');
    expect(sseText).toContain('epa-cooking-biomass-heating');
  });

  it('returns guardrail escalation on chest pain and 400 on invalid query', async () => {
    const app = new Hono().route('/api', createChatRouter(pipeline));

    const bad = await app.request('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '' }),
    });
    expect(bad.status).toBe(400);

    const emerg = await app.request('/api/chat?stream=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'My child has chest pain and cannot breathe' }),
    });
    expect(emerg.status).toBe(200);
    const body = (await emerg.json()) as { guardrailTriggered: string };
    expect(body.guardrailTriggered).toBe('emergency_escalation');
  });
});
