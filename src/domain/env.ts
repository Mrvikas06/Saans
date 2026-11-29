import { z } from 'zod';

const booleanStringSchema = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((val) => {
    if (val === undefined || val === '') return undefined;
    return val === 'true' || val === '1';
  });

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173,http://localhost:3000'),
  ENABLE_LIVE_APIS: booleanStringSchema,
  WAQI_API_TOKEN: z.string().trim().optional().default(''),
  AQI_CACHE_TTL_SECONDS: z.coerce.number().int().min(30).max(86400).default(600),
  RAG_CACHE_TTL_SECONDS: z.coerce.number().int().min(30).max(86400).default(1800),
  LLM_PROVIDER: z.enum(['auto', 'none', 'groq', 'gemini', 'openai']).default('auto'),
  GROQ_API_KEY: z.string().trim().optional().default(''),
  GROQ_BASE_URL: z.string().url().default('https://api.groq.com/openai/v1'),
  GEMINI_API_KEY: z.string().trim().optional().default(''),
  OPENAI_API_KEY: z.string().trim().optional().default(''),
  OPENAI_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
  LLM_SMALL_MODEL: z.string().trim().optional().default(''),
  LLM_LARGE_MODEL: z.string().trim().optional().default(''),
  LLM_TIMEOUT_MS: z.coerce.number().int().min(500).max(60000).default(12000),
  DAILY_USER_BUDGET_USD: z.coerce.number().min(0.01).max(100).default(0.15),
  DAILY_USER_MAX_REQUESTS: z.coerce.number().int().min(1).max(1000).default(60),
  RATE_LIMIT_API_PER_MIN: z.coerce.number().int().min(1).max(2000).default(60),
  RATE_LIMIT_CHAT_PER_MIN: z.coerce.number().int().min(1).max(500).default(12),
});

export type ActiveLlmProvider = 'none' | 'groq' | 'gemini' | 'openai';

export interface AppEnv {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  clientOrigins: string[];
  enableLiveApis: boolean;
  waqiApiToken: string;
  aqiCacheTtlMs: number;
  ragCacheTtlMs: number;
  llmProvider: ActiveLlmProvider;
  groqApiKey: string;
  groqBaseUrl: string;
  geminiApiKey: string;
  openaiApiKey: string;
  openaiBaseUrl: string;
  llmSmallModel: string;
  llmLargeModel: string;
  llmTimeoutMs: number;
  dailyUserBudgetUsd: number;
  dailyUserMaxRequests: number;
  rateLimitApiPerMin: number;
  rateLimitChatPerMin: number;
}

function resolveProvider(
  requested: 'auto' | 'none' | 'groq' | 'gemini' | 'openai',
  groqKey: string,
  geminiKey: string,
  openaiKey: string
): ActiveLlmProvider {
  if (requested === 'none') return 'none';
  if (requested === 'groq') return groqKey ? 'groq' : 'none';
  if (requested === 'gemini') return geminiKey ? 'gemini' : 'none';
  if (requested === 'openai') return openaiKey ? 'openai' : 'none';
  if (groqKey) return 'groq';
  if (geminiKey) return 'gemini';
  if (openaiKey) return 'openai';
  return 'none';
}

export function loadEnv(source: Record<string, string | undefined> = process.env): AppEnv {
  const cleanedSource: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(source)) {
    // Treat empty strings for URL/number fields as unset so defaults apply cleanly.
    cleanedSource[key] = value === '' ? undefined : value;
  }

  // Support the common mistake of naming the Vercel env var "groq" instead of "GROQ_API_KEY".
  // Also support "GROQ" (all-caps without suffix).
  if (!cleanedSource['GROQ_API_KEY'] && (cleanedSource['groq'] || cleanedSource['GROQ'])) {
    cleanedSource['GROQ_API_KEY'] = cleanedSource['groq'] ?? cleanedSource['GROQ'];
  }

  const parsed = rawEnvSchema.safeParse(cleanedSource);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;
  const provider = resolveProvider(
    data.LLM_PROVIDER,
    data.GROQ_API_KEY,
    data.GEMINI_API_KEY,
    data.OPENAI_API_KEY
  );

  const defaultSmallModel =
    provider === 'groq'
      ? 'llama-3.1-8b-instant'
      : provider === 'openai'
        ? 'gpt-4o-mini'
        : 'gemini-2.5-flash-lite';
  const defaultLargeModel =
    provider === 'groq'
      ? 'llama-3.3-70b-versatile'
      : provider === 'openai'
        ? 'gpt-4o'
        : 'gemini-2.5-flash';

  const clientOrigins = data.CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  // Auto-include the Vercel deployment URL so CORS works without manual CLIENT_ORIGIN config.
  // VERCEL_URL is set automatically by Vercel for every deployment (e.g. "saans-tau.vercel.app").
  // VERCEL_BRANCH_URL and VERCEL_PROJECT_PRODUCTION_URL cover preview and production URLs.
  for (const urlVar of ['VERCEL_URL', 'VERCEL_BRANCH_URL', 'VERCEL_PROJECT_PRODUCTION_URL']) {
    const raw = source[urlVar];
    if (raw) {
      const vercelOrigin = raw.startsWith('https://') ? raw : `https://${raw}`;
      if (!clientOrigins.includes(vercelOrigin)) clientOrigins.push(vercelOrigin);
    }
  }

  return {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    clientOrigins,
    enableLiveApis: data.ENABLE_LIVE_APIS ?? true,
    waqiApiToken: data.WAQI_API_TOKEN,
    aqiCacheTtlMs: data.AQI_CACHE_TTL_SECONDS * 1000,
    ragCacheTtlMs: data.RAG_CACHE_TTL_SECONDS * 1000,
    llmProvider: provider,
    groqApiKey: data.GROQ_API_KEY,
    groqBaseUrl: data.GROQ_BASE_URL.replace(/\/+$/, ''),
    geminiApiKey: data.GEMINI_API_KEY,
    openaiApiKey: data.OPENAI_API_KEY,
    openaiBaseUrl: data.OPENAI_BASE_URL.replace(/\/+$/, ''),
    llmSmallModel: data.LLM_SMALL_MODEL || defaultSmallModel,
    llmLargeModel: data.LLM_LARGE_MODEL || defaultLargeModel,
    llmTimeoutMs: data.LLM_TIMEOUT_MS,
    dailyUserBudgetUsd: data.DAILY_USER_BUDGET_USD,
    dailyUserMaxRequests: data.DAILY_USER_MAX_REQUESTS,
    rateLimitApiPerMin: data.RATE_LIMIT_API_PER_MIN,
    rateLimitChatPerMin: data.RATE_LIMIT_CHAT_PER_MIN,
  };
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = loadEnv();
  }
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
