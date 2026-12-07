import { spawn } from 'node:child_process';

const mockServer = spawn(process.execPath, ['mock-server/server.mjs'], {
  stdio: 'inherit',
  env: process.env,
});

const viteServer = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--mode', 'mock'], {
  stdio: 'inherit',
  env: process.env,
});

let exiting = false;

function cleanup(exitCode = 0) {
  if (exiting) return;
  exiting = true;
  mockServer.kill('SIGTERM');
  viteServer.kill('SIGTERM');
  process.exit(exitCode);
}

mockServer.on('exit', (code) => {
  if (!exiting && code !== null && code !== 0) {
    cleanup(code);
  }
});

viteServer.on('exit', (code) => {
  cleanup(code ?? 0);
});

process.on('SIGINT', () => cleanup(0));
process.on('SIGTERM', () => cleanup(0));
