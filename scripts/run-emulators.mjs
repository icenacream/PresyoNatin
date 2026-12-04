import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Keep test tool settings and downloaded emulators inside the ignored workspace folder.
const env = { ...process.env,
  XDG_CONFIG_HOME: path.resolve('.local-tools/config'),
  FIREBASE_EMULATORS_PATH: path.resolve('.local-tools/emulators'),
};
if (process.platform === 'win32' && spawnSync('java', ['-version']).error) {
  const root = path.join(process.env.ProgramFiles || 'C:/Program Files', 'Java');
  const installations = existsSync(root) ? readdirSync(root).filter((name) => name.startsWith('jdk-')).sort().reverse() : [];
  const java = installations.map((name) => path.join(root, name, 'bin')).find((bin) => existsSync(path.join(bin, 'java.exe')));
  if (java) {
    const key = Object.keys(env).find((name) => name.toLowerCase() === 'path') || 'PATH';
    env[key] = `${java};${env[key] || ''}`;
  }
}
const mode = process.argv[2] || 'test';
const args = mode === 'start'
  ? ['emulators:start', '--only', 'auth,firestore']
  : ['emulators:exec', '--only', mode === 'auth' ? 'auth' : mode === 'hosting' ? 'hosting' : 'auth,firestore', mode === 'hosting' ? 'node scripts/check-hosting.mjs' : mode === 'auth' ? 'node tests/integration/check-auth.mjs' : mode === 'browser' ? 'node client/tests/check-browser.mjs' : 'node server/tests/check-rules.mjs && node server/tests/check-admin-rules.mjs && node server/tests/check-basket-rules.mjs && node tests/integration/check-integration.mjs && node tests/integration/check-admin-integration.mjs'];
const child = spawn(process.execPath, ['node_modules/firebase-tools/lib/bin/firebase.js', ...args, '--config', ['start', 'hosting'].includes(mode) ? 'firebase.json' : 'firebase.test.json', '--project', mode === 'start' ? 'demo-presyonatin' : mode === 'hosting' ? 'demo-presyonatin-hosting-test' : 'demo-presyonatin-tests'], { env, stdio: 'inherit' });
child.on('error', (error) => { console.error(error.message); process.exitCode = 1; });
child.on('exit', (code) => { process.exitCode = code ?? 1; });
