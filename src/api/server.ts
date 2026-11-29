import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { getEnv } from '../domain/env';
import { createApp } from './app';

const envFilePath = resolve(process.cwd(), '.env');
if (existsSync(envFilePath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envFilePath);
}

const env = getEnv();
const app = createApp({ env });

serve(
  {
    fetch: app.fetch,
    port: env.port,
  },
  (info) => {
    console.info(`Saans server listening on http://localhost:${info.port}`);
  }
);
