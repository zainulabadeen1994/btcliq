import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverDir = path.join(root, 'server');
const clientDir = path.join(root, 'client');

function resolveViteBin() {
  const candidates = [
    path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
    path.join(clientDir, 'node_modules', 'vite', 'bin', 'vite.js'),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error(
      'Vite not found. Run `npm install` from the repo root (and `npm approve-scripts esbuild` if npm blocks postinstall scripts).',
    );
  }
  return found;
}

function runServer() {
  return spawn(process.execPath, ['--watch', 'index.js'], {
    cwd: serverDir,
    stdio: 'inherit',
    env: process.env,
  });
}

function runClient() {
  return spawn(process.execPath, [resolveViteBin()], {
    cwd: clientDir,
    stdio: 'inherit',
    env: process.env,
  });
}

const children = [runServer(), runClient()];

function shutdown() {
  for (const child of children) child.kill();
}

process.on('SIGINT', () => {
  shutdown();
  process.exit(130);
});
process.on('SIGTERM', () => {
  shutdown();
  process.exit(143);
});

for (const child of children) {
  child.on('exit', (code, signal) => {
    if (signal) return;
    if (code) {
      shutdown();
      process.exit(code);
    }
  });
}
