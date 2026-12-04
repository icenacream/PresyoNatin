export function accountErrorMessage(error) {
  const messages = {
    'auth/invalid-credential': 'The email or password is incorrect.',
    'auth/wrong-password': 'The email or password is incorrect.',
    'auth/user-not-found': 'The email or password is incorrect.',
    'auth/email-already-in-use': 'An account already uses this email. Sign in or reset your password.',
    'auth/weak-password': 'Choose a stronger password that meets the account password policy.',
    'auth/password-does-not-meet-requirements': 'Choose a stronger password that meets the account password policy.',
    'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
    'auth/network-request-failed': 'Could not connect. Check your connection and try again.',
    'permission-denied': 'This action is not permitted. Check that you are signed in and try again.',
    'unavailable': 'The service is unavailable. Check your connection and retry.',
  };
  return messages[error.code] || (error.code ? 'Could not complete the request. Please retry.' : error.message);
}
