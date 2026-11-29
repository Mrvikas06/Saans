import { mkdirSync } from 'node:fs';
import { build } from 'esbuild';

mkdirSync('dist/server', { recursive: true });
mkdirSync('api', { recursive: true });

await Promise.all([
  build({
    entryPoints: ['src/api/server.ts'],
    outfile: 'dist/server/server.mjs',
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    packages: 'external',
    sourcemap: false,
    minify: true,
  }),
  build({
    entryPoints: ['src/api/vercel.ts'],
    outfile: 'api/index.mjs',
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    packages: 'external',
    sourcemap: false,
    minify: true,
  }),
]);

console.info('Built dist/server/server.mjs and api/index.mjs');
