import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, confirmPasswordReset } from 'firebase/auth';

const app = initializeApp({ apiKey: 'local-emulator-only', projectId: 'demo-presyonatin-tests' }, 'auth-check');
const auth = getAuth(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9199', { disableWarnings: true });
try {
  const email = `auth-${Date.now()}@example.test`;
  const created = await createUserWithEmailAndPassword(auth, email, 'Local-test-123!');
  const uid = created.user.uid;
  await signOut(auth);
  assert.equal(auth.currentUser, null);
  await assert.rejects(signInWithEmailAndPassword(auth, email, 'wrong-password'));
  assert.equal((await signInWithEmailAndPassword(auth, email, 'Local-test-123!')).user.uid, uid);
  await sendPasswordResetEmail(auth, email);
  const response = await fetch('http://127.0.0.1:9199/emulator/v1/projects/demo-presyonatin-tests/oobCodes');
  assert.ok(response.ok);
  const { oobCodes } = await response.json();
  const code = oobCodes.find((item) => item.email === email && item.requestType === 'PASSWORD_RESET');
  assert.ok(code);
  await confirmPasswordReset(auth, code.oobCode, 'Changed-test-123!');
  await signOut(auth);
  await assert.rejects(signInWithEmailAndPassword(auth, email, 'Local-test-123!'));
  assert.equal((await signInWithEmailAndPassword(auth, email, 'Changed-test-123!')).user.uid, uid);
  console.log('PASS: Auth emulator signup, sign-out, rejected password, sign-in, and password reset.');
} finally { await signOut(auth); await deleteApp(app); }
