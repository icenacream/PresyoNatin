import { loadEnv } from 'vite';
import { spawn } from 'node:child_process';

const env = loadEnv('production', 'client', 'VITE_');
const required = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'];
if (env.VITE_DATA_MODE !== 'live' || env.VITE_USE_EMULATORS === 'true' || !required.every((key) => env[key]) || env.VITE_FIREBASE_PROJECT_ID?.startsWith('demo-')) {
  console.error('Release build stopped: configure live Firebase values in client/.env.production.local, with emulator mode disabled and a real project ID. No credentials are printed.');
  process.exitCode = 1;
} else {
  const build = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--config', 'client/vite.config.js'], { stdio: 'inherit' });
  build.on('exit', (code) => { process.exitCode = code ?? 1; });
  build.on('error', (error) => { console.error(error.message); process.exitCode = 1; });
}
