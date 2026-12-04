import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAccount } from '../hooks/useAccount.jsx';
import { resetPassword } from '../services/accountService.js';
import { accountErrorMessage } from '../utils/accountErrors.js';
import { FormField } from './FormField.jsx';

const confirmation = 'If an account exists for this email, you’ll receive a reset link. Check your inbox and spam folder.';

export function ResetPasswordForm() {
  const { user, isAdmin } = useAccount();
  const [email, setEmail] = useState(user?.email || '');
  const [emailError, setEmailError] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const emailInput = useRef(null);
  const requestInProgress = useRef(false);

  async function submit(event) {
    event.preventDefault();
    // A ref also blocks repeated submits before React renders the disabled button.
    if (requestInProgress.current) return;
    setEmailError(''); setError(''); setMessage('');
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setEmailError('Enter a valid email address.');
      emailInput.current?.focus();
      return;
    }
    requestInProgress.current = true;
    setSending(true);
    try {
      await resetPassword(address);
      setMessage(confirmation);
    } catch (failure) {
      // Keep the same confirmation when Firebase reports an unknown account.
      if (failure.code === 'auth/user-not-found') setMessage(confirmation);
      else if (failure.code === 'auth/invalid-email') {
        setEmailError('Enter a valid email address.');
        requestAnimationFrame(() => emailInput.current?.focus());
      } else setError(accountErrorMessage(failure));
    } finally {
      requestInProgress.current = false;
      setSending(false);
    }
  }

  return <div className="auth-card__body">
    <form className="account-form reset-password-form" noValidate onSubmit={submit} aria-busy={sending}>
      <fieldset disabled={sending}><legend className="sr-only">Send a password reset link</legend>
        <FormField name="email" label="Email address" error={emailError}>
          <input ref={emailInput} id="email" name="email" type="email" required autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} aria-invalid={!!emailError} aria-describedby={emailError ? 'email-error' : undefined} onChange={(event) => { setEmail(event.target.value); setEmailError(''); setError(''); setMessage(''); }} />
        </FormField>
        <button type="submit" className="button button--primary" disabled={sending}>{sending ? 'Sending reset link…' : 'Send reset link'}</button>
      </fieldset>
    </form>
    {error && <p className="form-notice" role="alert">{error}</p>}
    <p className={message ? 'form-notice' : 'sr-only'} role="status">{sending ? 'Sending reset link…' : message}</p>
    <nav className="reset-navigation" aria-label="Account navigation">
      <Link to={user ? isAdmin ? '/admin/profile' : '/profile' : '/sign-in'}>{user ? 'Back to profile' : 'Back to sign in'}</Link>
    </nav>
  </div>;
}
