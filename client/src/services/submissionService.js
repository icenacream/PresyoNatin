import { collection, doc, setDoc, getDocs, query, where, orderBy, limit, startAfter, serverTimestamp, Timestamp } from 'firebase/firestore';
import { getFirebaseClient } from './firebaseClient.js';
import { parsePriceCentavos, validateSubmission } from '../utils/submissionValidation.js';

export async function getSubmissionOptions() {
  const { db } = getFirebaseClient();
  const read = async (name, maximum) => {
    const snapshot = await getDocs(query(collection(db, name), where('active', '==', true), limit(maximum + 1)));
    if (snapshot.size > maximum) throw new Error('The catalog exceeds the pilot limit. Submission options need expanded pagination.');
    return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
  };
  const [products, markets] = await Promise.all([read('products', 100), read('markets', 50)]);
  return { products, markets };
}
export async function submitPrice({ productId, marketId, price, observedAt, notes = '' }) {
  const { auth, db } = getFirebaseClient();
  if (!auth.currentUser) throw new Error('Please sign in before submitting.');
  const errors = validateSubmission({ productId, marketId, price, observedAt, notes });
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  const date = new Date(observedAt);
  const reference = doc(collection(db, 'priceReports'));
  await setDoc(reference, { productId, marketId, priceCentavos: parsePriceCentavos(price), quantity: 1, unit: 'package', observedAt: Timestamp.fromDate(date), submittedAt: serverTimestamp(), submitterUid: auth.currentUser.uid, status: 'pending', notes: notes.trim() });
  return reference.id;
}
export async function getMySubmissions(cursor = null) {
  const { auth, db } = getFirebaseClient();
  if (!auth.currentUser) throw new Error('Please sign in.');
  const constraints = [where('submitterUid', '==', auth.currentUser.uid), orderBy('submittedAt', 'desc'), limit(20)];
  if (cursor) constraints.push(startAfter(cursor));
  const snapshot = await getDocs(query(collection(db, 'priceReports'), ...constraints));
  return { items: snapshot.docs.map((item) => ({ id: item.id, ...item.data() })), cursor: snapshot.docs.at(-1) || null, hasMore: snapshot.size === 20 };
}
