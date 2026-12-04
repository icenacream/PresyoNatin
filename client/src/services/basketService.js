import { doc, getDocFromServer, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getFirebaseClient } from './firebaseClient.js';
import { decodeSavedBasket, validateBasketDraft } from '../utils/savedBasket.js';

function ownerBasket() {
  const { auth, db } = getFirebaseClient();
  if (!auth.currentUser) throw new Error('Sign in to access your saved basket.');
  return { db, uid: auth.currentUser.uid, reference: doc(db, 'savedBaskets', auth.currentUser.uid) };
}

export async function loadSavedBasket() {
  const { reference } = ownerBasket();
  const snapshot = await getDocFromServer(reference);
  return snapshot.exists() ? decodeSavedBasket(snapshot.data()) : null;
}

export async function saveSavedBasket(draft, expectedRevision = 0) {
  validateBasketDraft(draft);
  const { db, uid, reference } = ownerBasket();
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(reference);
    const revision = snapshot.exists() ? snapshot.data().revision : 0;
    if (revision !== expectedRevision) throw new Error('Your account has a different saved basket. Load it before saving again so another tab or device is not overwritten.');
    const nextRevision = revision + 1;
    transaction.set(reference, { ownerUid: uid, items: Object.fromEntries(draft.items.map((item) => [item.productId, item.quantity])), preferredMarketIds: draft.marketIds, revision: nextRevision, updatedAt: serverTimestamp() });
    return nextRevision;
  });
}
