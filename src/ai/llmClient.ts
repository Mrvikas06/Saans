import type { AppEnv } from '../domain/env';
import type { FetchLike } from '../services/aqi/openMeteoAdapter';

export type ModelTier = 'small' | 'large';

export interface LlmUsageMetrics {
  provider: AppEnv['llmProvider'];
  model: string;
  tier: ModelTier;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  estimatedCostUsd: number;
}

export interface LlmCompletionResult {
  text: string;
  usage: LlmUsageMetrics;
}

export interface LlmGenerateOptions {
  tier: ModelTier;
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
  maxOutputTokens?: number;
  temperature?: number;
}

// Conservative published API pricing (USD per 1M tokens) for budget tracking.
const MODEL_RATES_USD_PER_1M: Record<string, { input: number; output: number }> = {
  'gemini-2.5-flash-lite': { input: 0.1, output: 0.4 },
  'gemini-2.5-flash': { input: 0.3, output: 2.5 },
  'gpt-4o-mini': { input: 0.15, output: 0.6 },
  'gpt-4o': { input: 2.5, output: 10.0 },
  'llama-3.1-8b-instant': { input: 0.05, output: 0.08 },
  'llama-3.3-70b-versatile': { input: 0.59, output: 0.79 },
};

export function estimateTokenCount(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number): number {
  const rate = MODEL_RATES_USD_PER_1M[model] ?? { input: 0.3, output: 1.5 };
  const cost = (inputTokens * rate.input + outputTokens * rate.output) / 1_000_000;
  return Math.round(cost * 1_000_000) / 1_000_000;
}

export interface LlmClient {
  isConfigured(): boolean;
  getModelName(tier: ModelTier): string;
  generate(options: LlmGenerateOptions): Promise<LlmCompletionResult>;
  stream(options: LlmGenerateOptions, onChunk: (chunk: string) => void): Promise<LlmUsageMetrics>;
}

export class ProviderLlmClient implements LlmClient {
  private readonly fetchFn: FetchLike;

  constructor(
    private readonly env: Pick<
      AppEnv,
      | 'llmProvider'
      | 'geminiApiKey'
      | 'openaiApiKey'
      | 'openaiBaseUrl'
      | 'llmSmallModel'
      | 'llmLargeModel'
      | 'llmTimeoutMs'
    > &
      Partial<Pick<AppEnv, 'groqApiKey' | 'groqBaseUrl'>>,
    fetchFn?: FetchLike
  ) {
    this.fetchFn = fetchFn ?? fetch;
  }

  private getOpenAiCompatibleConfig(): {
    provider: 'groq' | 'openai';
    apiKey: string;
    baseUrl: string;
    label: string;
  } {
    if (this.env.llmProvider === 'groq') {
      return {
        provider: 'groq',
        apiKey: this.env.groqApiKey ?? '',
        baseUrl: this.env.groqBaseUrl ?? 'https://api.groq.com/openai/v1',
        label: 'Groq',
      };
    }
    return {
      provider: 'openai',
      apiKey: this.env.openaiApiKey,
      baseUrl: this.env.openaiBaseUrl,
      label: 'OpenAI',
    };
  }

  isConfigured(): boolean {
    if (this.env.llmProvider === 'groq') return (this.env.groqApiKey ?? '').length > 0;
    if (this.env.llmProvider === 'gemini') return this.env.geminiApiKey.length > 0;
    if (this.env.llmProvider === 'openai') return this.env.openaiApiKey.length > 0;
    return false;
  }

  getModelName(tier: ModelTier): string {
    if (!this.isConfigured()) return 'rule-template';
    return tier === 'small' ? this.env.llmSmallModel : this.env.llmLargeModel;
  }

  async generate(options: LlmGenerateOptions): Promise<LlmCompletionResult> {
    if (!this.isConfigured()) {
      throw new Error('LLM provider is not configured');
    }

    const model = this.getModelName(options.tier);
    const startMs = Date.now();

    if (this.env.llmProvider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent`;

      const res = await this.fetchFn(url, {
        method: 'POST',
        signal: AbortSignal.timeout(this.env.llmTimeoutMs),
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.env.geminiApiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: options.systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: options.userPrompt }] }],
          generationConfig: {
            temperature: options.temperature ?? 0.2,
            maxOutputTokens: options.maxOutputTokens ?? 700,
            ...(options.jsonMode ? { responseMimeType: 'application/json' } : {}),
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`Gemini API HTTP ${res.status}`);
      }

      const payload = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };

      const text = payload.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
      if (!text) {
        throw new Error('Gemini returned empty response');
      }

      const inputTokens =
        payload.usageMetadata?.promptTokenCount ??
        estimateTokenCount(options.systemPrompt + options.userPrompt);
      const outputTokens = payload.usageMetadata?.candidatesTokenCount ?? estimateTokenCount(text);
      const latencyMs = Date.now() - startMs;

      const usage: LlmUsageMetrics = {
        provider: 'gemini',
        model,
        tier: options.tier,
        inputTokens,
        outputTokens,
        latencyMs,
        estimatedCostUsd: estimateCostUsd(model, inputTokens, outputTokens),
      };
      console.info(JSON.stringify({ event: 'llm_call', ...usage }));
      return { text, usage };
    }

    // OpenAI-compatible chat completions (OpenAI and Groq Cloud)
    const cfg = this.getOpenAiCompatibleConfig();
    const url = `${cfg.baseUrl}/chat/completions`;
    const res = await this.fetchFn(url, {
      method: 'POST',
      signal: AbortSignal.timeout(this.env.llmTimeoutMs),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxOutputTokens ?? 700,
        ...(options.jsonMode ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: options.systemPrompt },
          { role: 'user', content: options.userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`${cfg.label} API HTTP ${res.status}`);
    }

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const text = payload.choices?.[0]?.message?.content ?? '';
    if (!text) {
      throw new Error(`${cfg.label} returned empty response`);
    }

    const inputTokens =
      payload.usage?.prompt_tokens ?? estimateTokenCount(options.systemPrompt + options.userPrompt);
    const outputTokens = payload.usage?.completion_tokens ?? estimateTokenCount(text);
    const latencyMs = Date.now() - startMs;
    const usage: LlmUsageMetrics = {
      provider: cfg.provider,
      model,
      tier: options.tier,
      inputTokens,
      outputTokens,
      latencyMs,
      estimatedCostUsd: estimateCostUsd(model, inputTokens, outputTokens),
    };
    console.info(JSON.stringify({ event: 'llm_call', ...usage }));
    return { text, usage };
  }

  async stream(
    options: LlmGenerateOptions,
    onChunk: (chunk: string) => void
  ): Promise<LlmUsageMetrics> {
    if (!this.isConfigured()) {
      throw new Error('LLM provider is not configured');
    }
    const model = this.getModelName(options.tier);
    const startMs = Date.now();

    if (this.env.llmProvider === 'openai' || this.env.llmProvider === 'groq') {
      const cfg = this.getOpenAiCompatibleConfig();
      const url = `${cfg.baseUrl}/chat/completions`;
      const res = await this.fetchFn(url, {
        method: 'POST',
        signal: AbortSignal.timeout(this.env.llmTimeoutMs),
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model,
          stream: true,
          temperature: options.temperature ?? 0.2,
          max_tokens: options.maxOutputTokens ?? 700,
          messages: [
            { role: 'system', content: options.systemPrompt },
            { role: 'user', content: options.userPrompt },
          ],
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`${cfg.label} stream HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const token = parsed.choices?.[0]?.delta?.content ?? '';
            if (token) {
              fullText += token;
              onChunk(token);
            }
          } catch {
            // Skip malformed SSE frame.
          }
        }
      }

      const inputTokens = estimateTokenCount(options.systemPrompt + options.userPrompt);
      const outputTokens = estimateTokenCount(fullText);
      const usage: LlmUsageMetrics = {
        provider: cfg.provider,
        model,
        tier: options.tier,
        inputTokens,
        outputTokens,
        latencyMs: Date.now() - startMs,
        estimatedCostUsd: estimateCostUsd(model, inputTokens, outputTokens),
      };
      console.info(JSON.stringify({ event: 'llm_stream', ...usage }));
      return usage;
    }

    // For Gemini or providers where non-SSE generate is cleaner/more reliable, generate & chunk cleanly.
    const result = await this.generate(options);
    const words = result.text.split(/(\s+)/);
    for (const part of words) {
      if (part) onChunk(part);
    }
    return result.usage;
  }
}
