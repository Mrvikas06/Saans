import { describe, expect, it } from 'vitest';
import { KnowledgeRetriever, tokenizeQuery } from '../../src/ai/retriever';

describe('KnowledgeRetriever', () => {
  it('retrieves relevant WHO/IMD chunks for English outdoor play questions', () => {
    const retriever = new KnowledgeRetriever();
    const res = retriever.retrieve('Can my kids play outside at 4pm?', 3);
    const ids = res.items.map((item) => item.chunk.id);

    expect(res.topScore).toBeGreaterThan(2);
    expect(ids).toContain('who-vulnerable-children-elderly');
    expect(ids).toContain('who-exercise-timing');
  });

  it('retrieves indoor biomass safety chunk for wood burning queries', () => {
    const retriever = new KnowledgeRetriever();
    const res = retriever.retrieve('Is burning wood indoors okay for warmth?', 3);
    expect(res.items[0]?.chunk.id).toBe('epa-cooking-biomass-heating');
  });

  it('expands Hindi queries to match English KB chunks accurately', () => {
    const tokens = tokenizeQuery('क्या आज शाम बच्चे बाहर खेल सकते हैं?');
    expect(tokens).toContain('children');
    expect(tokens).toContain('afternoon');

    const retriever = new KnowledgeRetriever();
    const res = retriever.retrieve('क्या घर में पौधे हवा साफ करते हैं?', 3);
    expect(res.items.map((i) => i.chunk.id)).toContain('epa-plants-myth-debunk');
  });

  it('caches repeated query lookups', () => {
    const retriever = new KnowledgeRetriever();
    const first = retriever.retrieve('N95 mask vs cloth mask', 2);
    const second = retriever.retrieve('N95 mask vs cloth mask', 2);
    expect(first.cacheHit).toBe(false);
    expect(second.cacheHit).toBe(true);
    expect(second.items[0]?.chunk.id).toBe('cpcb-n95-mask-guidance');
  });
});
