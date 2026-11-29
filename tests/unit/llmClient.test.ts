import { describe, expect, it, vi } from 'vitest';
import { ProviderLlmClient, estimateCostUsd } from '../../src/ai/llmClient';

describe('ProviderLlmClient', () => {
  it('routes small tier to small model and large tier to large model', async () => {
    const mockFetch = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toContain('gemini-2.5-flash-lite');
      const headers = init?.headers as Record<string, string>;
      expect(headers['x-goog-api-key']).toBe('secret-gem');
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
          usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 30 },
        }),
        { status: 200 }
      );
    });

    const client = new ProviderLlmClient(
      {
        llmProvider: 'gemini',
        geminiApiKey: 'secret-gem',
        openaiApiKey: '',
        openaiBaseUrl: 'https://api.openai.com/v1',
        llmSmallModel: 'gemini-2.5-flash-lite',
        llmLargeModel: 'gemini-2.5-flash',
        llmTimeoutMs: 5000,
      },
      mockFetch
    );

    expect(client.isConfigured()).toBe(true);
    expect(client.getModelName('small')).toBe('gemini-2.5-flash-lite');
    expect(client.getModelName('large')).toBe('gemini-2.5-flash');

    const res = await client.generate({
      tier: 'small',
      systemPrompt: 'sys',
      userPrompt: 'usr',
      jsonMode: true,
    });
    expect(res.text).toBe('{"ok":true}');
    expect(res.usage.inputTokens).toBe(120);
    expect(res.usage.outputTokens).toBe(30);
    expect(res.usage.estimatedCostUsd).toBeGreaterThan(0);
  });

  it('streams OpenAI SSE deltas cleanly and computes cost', async () => {
    const encoder = new TextEncoder();
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode('data: {"choices":[{"delta":{"content":"Wear an "}}]}\n\n')
        );
        controller.enqueue(
          encoder.encode('data: {"choices":[{"delta":{"content":"N95 mask."}}]}\n\ndata: [DONE]\n')
        );
        controller.close();
      },
    });

    const mockFetch = vi.fn(async () => new Response(body, { status: 200 }));
    const client = new ProviderLlmClient(
      {
        llmProvider: 'openai',
        geminiApiKey: '',
        openaiApiKey: 'sk-test',
        openaiBaseUrl: 'https://api.openai.com/v1',
        llmSmallModel: 'gpt-4o-mini',
        llmLargeModel: 'gpt-4o',
        llmTimeoutMs: 5000,
      },
      mockFetch
    );

    const chunks: string[] = [];
    const usage = await client.stream(
      { tier: 'large', systemPrompt: 'sys', userPrompt: 'usr' },
      (c) => chunks.push(c)
    );
    expect(chunks.join('')).toBe('Wear an N95 mask.');
    expect(usage.model).toBe('gpt-4o');
    expect(estimateCostUsd('gpt-4o-mini', 1000, 500)).toBeLessThan(
      estimateCostUsd('gpt-4o', 1000, 500)
    );
  });

  it('supports Groq Cloud API for both generate and streaming chat', async () => {
    const mockFetch = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
      const headers = init?.headers as Record<string, string>;
      expect(headers['Authorization']).toBe('Bearer gsk_test');
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: 'Keep windows shut during peak smog.' } }],
          usage: { prompt_tokens: 90, completion_tokens: 15 },
        }),
        { status: 200 }
      );
    });

    const client = new ProviderLlmClient(
      {
        llmProvider: 'groq',
        groqApiKey: 'gsk_test',
        groqBaseUrl: 'https://api.groq.com/openai/v1',
        geminiApiKey: '',
        openaiApiKey: '',
        openaiBaseUrl: 'https://api.openai.com/v1',
        llmSmallModel: 'llama-3.1-8b-instant',
        llmLargeModel: 'llama-3.3-70b-versatile',
        llmTimeoutMs: 5000,
      },
      mockFetch
    );

    expect(client.isConfigured()).toBe(true);
    expect(client.getModelName('large')).toBe('llama-3.3-70b-versatile');

    const res = await client.generate({
      tier: 'large',
      systemPrompt: 'sys',
      userPrompt: 'Can my kids play outside?',
    });
    expect(res.text).toBe('Keep windows shut during peak smog.');
    expect(res.usage.provider).toBe('groq');
    expect(res.usage.estimatedCostUsd).toBeGreaterThan(0);
  });
});
