import { mkdirSync } from 'node:fs';
import { build } from 'esbuild';

mkdirSync('dist/server', { recursive: true });

await build({
  entryPoints: ['src/api/server.ts'],
  outfile: 'dist/server/server.mjs',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  sourcemap: false,
  minify: true,
});

console.info('Built dist/server/server.mjs');
