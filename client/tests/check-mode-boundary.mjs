import assert from 'node:assert/strict';
import { createServer } from 'vite';

Object.assign(process.env, { VITE_DATA_MODE: 'live', VITE_FIREBASE_API_KEY: '', VITE_FIREBASE_AUTH_DOMAIN: '', VITE_FIREBASE_PROJECT_ID: '', VITE_FIREBASE_APP_ID: '', VITE_USE_EMULATORS: 'false' });
const server = await createServer({ configFile: 'client/vite.config.js', envDir: false, server: { middlewareMode: true }, appType: 'custom' });
try {
  const catalog = await server.ssrLoadModule('/src/services/catalogService.js');
  await assert.rejects(catalog.searchProducts(), /configuration is incomplete/);
  await assert.rejects(catalog.getBasketCatalog(), /configuration is incomplete/);
  const accounts = await server.ssrLoadModule('/src/services/accountService.js');
  assert.throws(() => accounts.signIn('example@example.test', 'test-password'), /configuration is incomplete/);
  console.log('PASS: unconfigured live mode rejects catalog, basket, and account operations without demo fallback.');
} finally { await server.close(); }
