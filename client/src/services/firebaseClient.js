import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

let client = import.meta.hot?.data.firebaseClient;
export function getFirebaseClient() {
  if (client) return client;
  const env = import.meta.env;
  if (env.VITE_DATA_MODE !== 'live') throw new Error('Account features require live mode and Firebase configuration. Demo prices cannot be submitted.');
  const config = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  };
  if (Object.values(config).some((value) => !value)) throw new Error('Firebase configuration is incomplete. Set the Web app values in a local environment file.');
  if (env.VITE_USE_EMULATORS === 'true' && (!env.DEV || !config.projectId.startsWith('demo-'))) {
    throw new Error('Local emulators require development mode and a demo- project ID.');
  }
  if (config.projectId.startsWith('demo-') && env.VITE_USE_EMULATORS !== 'true') {
    throw new Error('A demo- project must use the local emulators.');
  }
  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (env.DEV && env.VITE_USE_EMULATORS === 'true') {
    connectAuthEmulator(auth, `http://127.0.0.1:${env.VITE_AUTH_EMULATOR_PORT || 9099}`);
    connectFirestoreEmulator(db, '127.0.0.1', Number(env.VITE_FIRESTORE_EMULATOR_PORT || 8080));
  }
  client = { auth, db };
  if (import.meta.hot) import.meta.hot.data.firebaseClient = client;
  return client;
}
