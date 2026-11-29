import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { GroundedChatPipeline } from '../ai/chatPipeline';
import { ProviderLlmClient, type LlmClient } from '../ai/llmClient';
import { DailyPlanPipeline } from '../ai/planPipeline';
import { KnowledgeRetriever } from '../ai/retriever';
import { getEnv, type AppEnv } from '../domain/env';
import { AqiService } from '../services/aqi/aqiService';
import type { FetchLike } from '../services/aqi/openMeteoAdapter';
import { DailyBudgetTracker } from '../services/budgetTracker';
import { rateLimitMiddleware } from './middleware/rateLimit';
import { corsAllowlistMiddleware, securityHeadersMiddleware } from './middleware/security';
import { createAqiRouter } from './routes/aqi';
import { createChatRouter } from './routes/chat';
import { createPlanRouter } from './routes/plan';

export interface CreateAppOptions {
  env?: AppEnv;
  fetchFn?: FetchLike;
  llmClient?: LlmClient;
  clientDistDir?: string;
}

export function createApp(options: CreateAppOptions = {}): Hono {
  const env = options.env ?? getEnv();
  const app = new Hono();

  app.use('*', compress());
  app.use('*', securityHeadersMiddleware(env.nodeEnv === 'production'));
  app.use('/api/*', corsAllowlistMiddleware(env.clientOrigins));
  app.use('/api/*', rateLimitMiddleware(env.rateLimitApiPerMin, 60_000, 'api'));
  app.use('/api/chat', rateLimitMiddleware(env.rateLimitChatPerMin, 60_000, 'chat'));

  const aqiService = new AqiService({
    env,
    fetchFn: options.fetchFn,
  });
  const llmClient = options.llmClient ?? new ProviderLlmClient(env, options.fetchFn);
  const budgetTracker = new DailyBudgetTracker(env.dailyUserBudgetUsd, env.dailyUserMaxRequests);
  const retriever = new KnowledgeRetriever(undefined, env.ragCacheTtlMs);
  const planPipeline = new DailyPlanPipeline({
    llmClient,
    budgetTracker,
    cacheTtlMs: env.aqiCacheTtlMs,
  });
  const chatPipeline = new GroundedChatPipeline({
    retriever,
    llmClient,
    budgetTracker,
  });

  app.get('/api/health', (c) =>
    c.json({
      status: 'ok',
      service: 'saans',
      llmProvider: llmClient.isConfigured() ? env.llmProvider : 'template-fallback',
      liveApisEnabled: env.enableLiveApis,
      timestamp: new Date().toISOString(),
    })
  );

  app.route('/api', createAqiRouter(aqiService));
  app.route('/api', createPlanRouter(aqiService, planPipeline));
  app.route('/api', createChatRouter(chatPipeline));

  const clientDistDir = options.clientDistDir ?? resolve(process.cwd(), 'dist/client');
  if (existsSync(clientDistDir)) {
    app.use('/assets/*', async (c, next) => {
      await next();
      if (c.res.status === 200) {
        c.header('Cache-Control', 'public, max-age=31536000, immutable');
      }
    });
    app.use(
      '/*',
      serveStatic({
        root: './dist/client',
      })
    );
    app.get('*', (c) => {
      const indexPath = resolve(clientDistDir, 'index.html');
      if (existsSync(indexPath)) {
        return c.html(readFileSync(indexPath, 'utf8'));
      }
      return c.notFound();
    });
  }

  app.onError((err, c) => {
    console.error('Unhandled API error:', err instanceof Error ? err.message : 'unknown');
    return c.json({ error: 'Internal server error' }, 500);
  });

  return app;
}
