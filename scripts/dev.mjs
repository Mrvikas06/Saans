import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

const apiProc = spawn(npxCmd, ['tsx', 'watch', 'src/api/server.ts'], {
  stdio: 'inherit',
  shell: isWin,
});

const viteProc = spawn(npxCmd, ['vite'], {
  stdio: 'inherit',
  shell: isWin,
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
