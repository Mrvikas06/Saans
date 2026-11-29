import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const tsxCli = resolve(process.cwd(), 'node_modules/tsx/dist/cli.mjs');
const viteCli = resolve(process.cwd(), 'node_modules/vite/bin/vite.js');

function startProcess(args) {
  const child = spawn(process.execPath, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout?.pipe(process.stdout);
  child.stderr?.pipe(process.stderr);
  return child;
}

const apiProc = startProcess([tsxCli, 'watch', 'src/api/server.ts']);
const viteProc = startProcess([viteCli]);

function shutdown(signal) {
  apiProc.kill(signal);
  viteProc.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

apiProc.on('exit', (code) => {
  if (code && code !== 0) {
    viteProc.kill();
    process.exit(code);
  }
});

viteProc.on('exit', (code) => {
  if (code && code !== 0) {
    apiProc.kill();
    process.exit(code);
  }
});
