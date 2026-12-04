import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { deleteApp } from 'firebase/app';

// No real project credentials or cloud endpoints are used by this check.
Object.assign(process.env, {
  VITE_AUTH_EMULATOR_PORT: '9199', VITE_FIRESTORE_EMULATOR_PORT: '8180', VITE_DATA_MODE: 'live', VITE_USE_EMULATORS: 'true', VITE_FIREBASE_PROJECT_ID: 'demo-presyonatin-tests',
  VITE_FIREBASE_API_KEY: 'local-emulator-only', VITE_FIREBASE_AUTH_DOMAIN: 'demo-presyonatin-tests.firebaseapp.com', VITE_FIREBASE_APP_ID: 'local-test',
});
const environment = await initializeTestEnvironment({ projectId: 'demo-presyonatin-tests', firestore: { host: '127.0.0.1', port: 8180, rules: readFileSync('firestore.rules', 'utf8') } });
const server = await createServer({ configFile: 'client/vite.config.js', envDir: false, server: { middlewareMode: true }, appType: 'custom' });
let client;
try {
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'products/rice'), { active: true, name: 'Emulator rice', category: 'Rice', variety: 'Test', packageQuantity: 1, packageUnit: 'kg', keywords: ['rice'] });
    await setDoc(doc(db, 'markets/market'), { active: true, name: 'Emulator market', cityMunicipality: 'Test city', province: 'Test province', region: 'Test region' });
    const date = Timestamp.fromMillis(Date.now() - 60000);
    await setDoc(doc(db, 'publicPriceReports/approved'), { productId: 'rice', marketId: 'market', priceCentavos: 5250, quantity: 1, unit: 'package', observedAt: date, publishedAt: date, sourceReportId: 'approved' });
  });
  const accounts = await server.ssrLoadModule('/src/services/accountService.js');
  const submissions = await server.ssrLoadModule('/src/services/submissionService.js');
  const catalog = await server.ssrLoadModule('/src/services/catalogService.js');
  const baskets = await server.ssrLoadModule('/src/services/basketService.js');
  client = (await server.ssrLoadModule('/src/services/firebaseClient.js')).getFirebaseClient();
  const email = `integration-${Date.now()}@example.test`;
  await accounts.createAccount(email, 'Local-test-123!', 'Test shopper');
  assert.equal((await accounts.readProfile()).displayName, 'Test shopper');
  await accounts.saveProfile('Updated shopper');
  assert.equal((await accounts.readProfile()).displayName, 'Updated shopper');
  const options = await submissions.getSubmissionOptions();
  assert.equal(options.products[0].id, 'rice');
  assert.equal(options.markets[0].id, 'market');
  const fields = { productId: 'rice', marketId: 'market', price: '49.99', observedAt: new Date(Date.now() - 60000).toISOString(), notes: 'Emulator-only test' };
  for (let index = 0; index < 21; index++) await submissions.submitPrice(fields);
  const first = await submissions.getMySubmissions();
  const second = await submissions.getMySubmissions(first.cursor);
  assert.equal(first.items.length, 20);
  assert.equal(first.hasMore, true);
  assert.equal(second.items.length, 1);
  assert.equal(second.hasMore, false);
  assert.equal(new Set([...first.items, ...second.items].map((item) => item.id)).size, 21);
  assert.ok(first.items.every((item) => item.status === 'pending' && item.priceCentavos === 4999));
  assert.equal((await catalog.getProductComparison('rice'))[0].report.priceCentavos, 5250);
  assert.equal((await catalog.searchProducts({ query: 'rice' })).total, 1);
  assert.equal(await baskets.loadSavedBasket(), null);
  const basket = { items: [{ productId: 'rice', quantity: 2 }], marketIds: ['market'] };
  assert.equal(await baskets.saveSavedBasket(basket, 0), 1);
  assert.deepEqual(await baskets.loadSavedBasket(), { ...basket, revision: 1 });
  await assert.rejects(baskets.saveSavedBasket(basket, 0), /different saved basket/);
  assert.equal(await baskets.saveSavedBasket({ ...basket, items: [] }, 1), 2);
  assert.deepEqual((await baskets.loadSavedBasket()).items, []);
  await accounts.signOutAccount();
  await assert.rejects(submissions.getMySubmissions());
  await accounts.signIn(email, 'Local-test-123!');
  assert.equal((await accounts.readProfile()).displayName, 'Updated shopper');
  console.log('PASS: application services create/update profile, sign in/out, submit pending prices, paginate private reports, compare only public observations, and save/load baskets with conflict protection.');
} finally {
  if (client) await deleteApp(client.auth.app);
  await environment.cleanup();
  await server.close();
}
