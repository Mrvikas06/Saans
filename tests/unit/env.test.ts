import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../src/domain/env';

describe('loadEnv', () => {
  it('applies safe defaults when no optional variables are set', () => {
    const env = loadEnv({});
    expect(env.port).toBe(3000);
    expect(env.nodeEnv).toBe('development');
    expect(env.llmProvider).toBe('none');
    expect(env.enableLiveApis).toBe(true);
    expect(env.aqiCacheTtlMs).toBe(600_000);
    expect(env.clientOrigins).toEqual(['http://localhost:5173', 'http://localhost:3000']);
  });

  it('auto-selects groq when GROQ_API_KEY is configured', () => {
    const env = loadEnv({ GROQ_API_KEY: 'gsk_test_key' });
    expect(env.llmProvider).toBe('groq');
    expect(env.groqBaseUrl).toBe('https://api.groq.com/openai/v1');
    expect(env.llmSmallModel).toBe('llama-3.1-8b-instant');
    expect(env.llmLargeModel).toBe('llama-3.3-70b-versatile');
  });

  it('auto-selects gemini when GEMINI_API_KEY is configured', () => {
    const env = loadEnv({ GEMINI_API_KEY: 'test-gemini-key' });
    expect(env.llmProvider).toBe('gemini');
    expect(env.llmSmallModel).toBe('gemini-2.5-flash-lite');
    expect(env.llmLargeModel).toBe('gemini-2.5-flash');
  });

  it('auto-selects openai when OPENAI_API_KEY is configured', () => {
    const env = loadEnv({
      OPENAI_API_KEY: 'test-openai-key',
      OPENAI_BASE_URL: 'https://example.org/v1/',
    });
    expect(env.llmProvider).toBe('openai');
    expect(env.openaiBaseUrl).toBe('https://example.org/v1');
    expect(env.llmSmallModel).toBe('gpt-4o-mini');
    expect(env.llmLargeModel).toBe('gpt-4o');
  });

  it('falls back to none if explicit provider lacks an API key', () => {
    const env = loadEnv({ LLM_PROVIDER: 'gemini', GEMINI_API_KEY: '' });
    expect(env.llmProvider).toBe('none');
  });

  it('parses boolean flags and rejects invalid port numbers', () => {
    const env = loadEnv({ ENABLE_LIVE_APIS: 'false', PORT: '8080' });
    expect(env.enableLiveApis).toBe(false);
    expect(env.port).toBe(8080);

    expect(() => loadEnv({ PORT: '99999' })).toThrow(/Invalid environment configuration/);
  });
});
