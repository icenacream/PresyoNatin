import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, onIdTokenChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { getFirebaseClient } from './firebaseClient.js';

export function observeAccount(callback, onError) {
  return onIdTokenChanged(getFirebaseClient().auth, callback, onError);
}
export async function createAccount(email, password, displayName) {
  if (!displayName.trim() || displayName.trim().length > 60) throw new Error('Enter a display name between 1 and 60 characters.');
  const { auth, db } = getFirebaseClient();
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  // Auth creation and profile creation are separate. Profile can be repaired after sign-in.
  try {
    await setDoc(doc(db, 'users', result.user.uid), { displayName: displayName.trim(), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  } catch {
    throw new Error('Your account was created, but the profile could not be saved. Open My profile to finish it.');
  }
  return result.user;
}
export function signIn(email, password) { return signInWithEmailAndPassword(getFirebaseClient().auth, email.trim(), password); }
export function resetPassword(email) { return sendPasswordResetEmail(getFirebaseClient().auth, email.trim()); }
export function signOutAccount() { return signOut(getFirebaseClient().auth); }
export async function readProfile() {
  const { auth, db } = getFirebaseClient();
  if (!auth.currentUser) throw new Error('Please sign in.');
  const snapshot = await getDoc(doc(db, 'users', auth.currentUser.uid));
  return snapshot.exists() ? snapshot.data() : null;
}
export async function saveProfile(displayName) {
  const name = displayName.trim();
  if (!name || name.length > 60) throw new Error('Enter a name between 1 and 60 characters.');
  const { auth, db } = getFirebaseClient();
  if (!auth.currentUser) throw new Error('Please sign in.');
  const reference = doc(db, 'users', auth.currentUser.uid);
  const snapshot = await getDoc(reference);
  if (snapshot.exists()) await updateDoc(reference, { displayName: name, updatedAt: serverTimestamp() });
  else await setDoc(reference, { displayName: name, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}
