import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
const environment = await initializeTestEnvironment({ projectId: 'demo-presyonatin-tests', firestore: { host: '127.0.0.1', port: 8180, rules: readFileSync('firestore.rules', 'utf8') } });
try {
  await environment.clearFirestore();
  const alice = environment.authenticatedContext('alice').firestore();
  const bob = environment.authenticatedContext('bob').firestore();
  const admin = environment.authenticatedContext('admin', { admin: true }).firestore();
  const visitor = environment.unauthenticatedContext().firestore();
  const valid = { ownerUid: 'alice', items: { rice: 2 }, preferredMarketIds: ['market'], revision: 1, updatedAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(alice, 'savedBaskets/alice'), valid));
  assert.equal((await assertSucceeds(getDoc(doc(alice, 'savedBaskets/alice')))).data().items.rice, 2);
  for (const db of [bob, admin, visitor]) {
    await assertFails(getDoc(doc(db, 'savedBaskets/alice')));
    await assertFails(setDoc(doc(db, 'savedBaskets/alice'), { ...valid, revision: 2 }));
  }
  await assertFails(updateDoc(doc(alice, 'savedBaskets/alice'), { ownerUid: 'bob', revision: 2, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(alice, 'savedBaskets/alice'), { items: { rice: 3 }, updatedAt: serverTimestamp() }));
  for (const change of [{ items: { rice: 0 } }, { items: { rice: 100 } }, { items: { rice: 1.1 } }, { items: { '../private': 1 } }, { items: Array(2).fill({ productId: 'rice', quantity: 1 }) }, { items: Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`p${i}`, 1])) }, { preferredMarketIds: ['market', 'market'] }, { preferredMarketIds: Array.from({ length: 11 }, (_, i) => `m${i}`) }, { preferredMarketIds: [5] }, { admin: true }]) {
    await assertFails(setDoc(doc(alice, 'savedBaskets/alice'), { ...valid, revision: 2, ...change }));
  }
  await assertSucceeds(setDoc(doc(alice, 'savedBaskets/alice'), { ...valid, revision: 2, items: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`p${i}`, 99])), preferredMarketIds: Array.from({ length: 10 }, (_, i) => `m${i}`) }));
  await assertSucceeds(setDoc(doc(alice, 'savedBaskets/alice'), { ...valid, revision: 3, items: {}, preferredMarketIds: [] }));
  await assertFails(deleteDoc(doc(alice, 'savedBaskets/alice')));
  console.log('PASS: private saved baskets, owner/admin/anonymous isolation, bounded item/market validation, revision increments, and empty saved baskets.');
} finally { await environment.cleanup(); }
