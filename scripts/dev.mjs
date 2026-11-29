import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const tsxCli = resolve(process.cwd(), 'node_modules/tsx/dist/cli.mjs');
const viteCli = resolve(process.cwd(), 'node_modules/vite/bin/vite.js');

const apiProc = spawn(process.execPath, [tsxCli, 'watch', 'src/api/server.ts'], {
  stdio: 'inherit',
});

const viteProc = spawn(process.execPath, [viteCli], {
  stdio: 'inherit',
});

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
