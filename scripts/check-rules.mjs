import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, collection, query, where, updateDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

const environment = await initializeTestEnvironment({ projectId: 'demo-presyonatin-tests', firestore: { host: '127.0.0.1', port: 8180, rules: readFileSync('firestore.rules', 'utf8') } });
try {
  await environment.clearFirestore();
  const alice = environment.authenticatedContext('alice').firestore();
  const bob = environment.authenticatedContext('bob').firestore();
  const visitor = environment.unauthenticatedContext().firestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'products/rice'), { active: true });
    await setDoc(doc(context.firestore(), 'markets/market'), { active: true });
    await setDoc(doc(context.firestore(), 'products/inactive'), { active: false });
    await setDoc(doc(context.firestore(), 'savedBaskets/alice'), { ownerUid: 'alice', items: [] });
  });
  const profile = { displayName: 'Alice', createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(alice, 'users/alice'), profile));
  await assertFails(getDoc(doc(bob, 'users/alice')));
  await assertFails(getDoc(doc(visitor, 'users/alice')));
  await assertFails(setDoc(doc(alice, 'users/alice'), { ...profile, admin: true }));
  const report = { productId: 'rice', marketId: 'market', priceCentavos: 5200, quantity: 1, unit: 'package', observedAt: Timestamp.fromMillis(Date.now() - 60000), submittedAt: serverTimestamp(), submitterUid: 'alice', status: 'pending', notes: '' };
  await assertSucceeds(setDoc(doc(alice, 'priceReports/valid'), report));
  await assertSucceeds(getDoc(doc(alice, 'priceReports/valid')));
  await assertFails(getDoc(doc(bob, 'priceReports/valid')));
  await assertFails(getDoc(doc(visitor, 'priceReports/valid')));
  await assertFails(setDoc(doc(alice, 'priceReports/approved'), { ...report, status: 'approved' }));
  await assertFails(setDoc(doc(alice, 'priceReports/other'), { ...report, submitterUid: 'bob' }));
  await assertFails(setDoc(doc(alice, 'publicPriceReports/fake'), report));
  await assertSucceeds(updateDoc(doc(alice, 'users/alice'), { displayName: 'Updated', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(alice, 'users/alice'), { createdAt: Timestamp.fromMillis(0), updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(bob, 'users/alice'), profile));
  await assertFails(updateDoc(doc(alice, 'priceReports/valid'), { status: 'approved' }));
  await assertFails(updateDoc(doc(alice, 'priceReports/valid'), { priceCentavos: 1 }));
  await assertFails(deleteDoc(doc(alice, 'priceReports/valid')));
  await assertFails(setDoc(doc(visitor, 'priceReports/anonymous'), report));
  await assertSucceeds(getDocs(query(collection(alice, 'priceReports'), where('submitterUid', '==', 'alice'))));
  await assertFails(getDocs(collection(alice, 'priceReports')));
  for (const [index, change] of [
    { priceCentavos: 0 }, { priceCentavos: -1 }, { priceCentavos: 1.5 }, { priceCentavos: 10000001 },
    { quantity: 2 }, { unit: 'kg' }, { observedAt: Timestamp.fromMillis(Date.now() + 86400000) },
    { productId: 'missing' }, { productId: 'inactive' }, { marketId: 'missing' },
    { reviewedAt: serverTimestamp() }, { reviewerUid: 'alice' }, { notes: 'x'.repeat(301) },
    { submittedAt: Timestamp.fromMillis(0) },
  ].entries()) await assertFails(setDoc(doc(alice, `priceReports/invalid-${index}`), { ...report, ...change }));
  await assertSucceeds(getDoc(doc(visitor, 'products/rice')));
  await assertFails(getDoc(doc(visitor, 'products/inactive')));
  await assertSucceeds(getDocs(query(collection(visitor, 'products'), where('active', '==', true))));
  await assertFails(setDoc(doc(alice, 'products/new'), { active: true }));
  await assertFails(getDoc(doc(bob, 'savedBaskets/alice')));
  await assertFails(setDoc(doc(alice, 'savedBaskets/alice'), { ownerUid: 'alice', items: [] }));
  const admin = environment.authenticatedContext('admin', { admin: true }).firestore();
  await assertFails(setDoc(doc(admin, 'publicPriceReports/fake'), report));
  console.log('PASS: owner privacy, profile updates, immutable creation time, pending reports, query isolation, validation, no self-approval, no publication, catalog protection, and saved-basket denial.');
} finally { await environment.cleanup(); }
