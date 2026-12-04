import { setEmulatorAdmin } from './emulator-admin-helper.mjs';
try {
  const email = process.argv[2];
  const revoke = process.argv[3] === '--revoke';
  await setEmulatorAdmin(email, !revoke);
  console.log(`Local administrator claim ${revoke ? 'removed' : 'assigned'}. Sign out and sign in to refresh access. No cloud account was changed.`);
} catch (error) { console.error(error.message); process.exitCode = 1; }
