import { LoadingSkeleton } from '../components/LoadingSkeleton.jsx';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { createAccount, signIn, resetPassword, readProfile, saveProfile, signOutAccount } from '../services/accountService.js';
import { useAccount } from '../hooks/useAccount.jsx';
import { AccountGate } from '../components/AccountGate.jsx';
import { FormField } from '../components/FormField.jsx';
import { accountErrorMessage } from '../utils/accountErrors.js';

export function AccountPage({ mode, embedded = false }) {
  const { user } = useAccount();
  const title = { 'sign-in': 'Sign in', 'create-account': 'Create account', 'reset-password': 'Reset password', profile: 'My profile' }[mode];
  if (embedded && mode === 'profile') return <AccountGate requireUser><AccountForm key={user?.uid} mode="profile" title={title} embedded /></AccountGate>;
  if (mode !== 'profile') return <section className="auth-card" aria-labelledby="auth-title">
    <Link className="auth-brand" to="/" aria-label="PresyoNatin home"><span className="auth-brand__mark" aria-hidden="true">P</span>PresyoNatin</Link>
    <header className="auth-heading">
      <p className="eyebrow">{mode === 'sign-in' ? 'Welcome back' : mode === 'create-account' ? 'Join your community' : 'A fresh start'}</p>
      <h1 id="auth-title">{title}</h1>
      <p>{mode === 'sign-in' ? 'Your next market trip starts here.' : mode === 'create-account' ? 'Share prices. Plan your shop with confidence.' : 'We’ll send a reset link to your email.'}</p>
    </header>
    <AccountGate><AccountForm key={`${mode}-${user?.uid}`} mode={mode} title={title} /></AccountGate>
    <Link className="auth-back" to="/products">Continue browsing prices</Link>
  </section>;
  return <section className="discovery-page account-page"><p className="eyebrow">Your account</p><h1>{title}</h1>
    <AccountGate requireUser={mode === 'profile'}><AccountForm key={`${mode}-${user?.uid}`} mode={mode} title={title} /></AccountGate>
  </section>;
}

function AccountForm({ mode, title, embedded = false }) {
  const { user } = useAccount();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(mode === 'profile');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (mode !== 'profile') return;
    let active = true;
    setLoading(true); setError('');
    readProfile().then((profile) => { if (active) setName(profile?.displayName || ''); })
      .catch((failure) => { if (active) setError(accountErrorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mode, user?.uid, attempt]);
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const nextErrors = {};
    if (['profile', 'create-account'].includes(mode) && !name.trim()) nextErrors.displayName = 'Enter a display name.';
    if (mode !== 'profile' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email || '')) nextErrors.email = 'Enter a valid email address.';
    if (['sign-in', 'create-account'].includes(mode) && !fields.password) nextErrors.password = 'Enter your password.';
    else if (mode === 'create-account' && fields.password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    setErrors(nextErrors); setError(''); setMessage('');
    if (Object.keys(nextErrors).length) { document.getElementById(Object.keys(nextErrors)[0])?.focus(); return; }
    setBusy(true);
    try {
      if (mode === 'sign-in') {
        await signIn(fields.email, fields.password);
        const destination = params.get('next');
        navigate(['/submit', '/my-submissions', '/profile', '/admin', '/admin/reports', '/admin/products', '/admin/markets', '/admin/profile'].includes(destination) ? destination : '/profile');
      }
      if (mode === 'create-account') { await createAccount(fields.email, fields.password, name); navigate('/profile'); }
      if (mode === 'reset-password') {
        try { await resetPassword(fields.email); } catch (failure) { if (failure.code !== 'auth/user-not-found') throw failure; }
        setMessage('If an account can receive a reset email, check its inbox for instructions.');
      }
      if (mode === 'profile') { await saveProfile(name); setMessage('Profile saved.'); }
    } catch (failure) { setError(accountErrorMessage(failure)); }
    finally { setBusy(false); }
  }
  const attributes = (field) => ({ id: field, name: field, 'aria-invalid': !!errors[field], 'aria-describedby': errors[field] ? `${field}-error` : undefined });
  return <div className={mode === 'profile' ? 'account-panel' : 'auth-card__body'}>
    {mode === 'profile' && <p>{user?.email}</p>}
    {error && <p className="form-notice" role="alert">{error}</p>}
    {message && <p className="form-notice" role="status">{message}</p>}
    {loading ? <p role="status">Loading your profile…</p> : <form noValidate onSubmit={submit} className="account-form">
      <fieldset disabled={busy}><legend className="sr-only">{title}</legend>
        {['profile', 'create-account'].includes(mode) && <FormField name="displayName" label="Display name" error={errors.displayName}><input {...attributes('displayName')} required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" /></FormField>}
        {mode !== 'profile' && <FormField name="email" label="Email" error={errors.email}><input {...attributes('email')} type="email" required autoComplete="email" /></FormField>}
        {['sign-in', 'create-account'].includes(mode) && <FormField name="password" label={mode === 'create-account' ? 'Password (at least 8 characters)' : 'Password'} error={errors.password}><input {...attributes('password')} type="password" required autoComplete={mode === 'create-account' ? 'new-password' : 'current-password'} /></FormField>}
        <button className="button button--primary" disabled={busy}>{busy ? 'Please wait…' : mode === 'profile' ? 'Save profile' : title}</button>
      </fieldset>
    </form>}
    {mode === 'profile' && error && <button className="button" onClick={() => setAttempt(attempt + 1)}>Reload profile</button>}
    {user && <div className="account-links">{!embedded && <><Link to="/profile">My profile</Link><Link to="/my-submissions">My submissions</Link></>}<button className="button" disabled={busy} onClick={async () => { setBusy(true); try { await signOutAccount(); navigate('/sign-in'); } catch (failure) { setError(accountErrorMessage(failure)); } finally { setBusy(false); } }}>Sign out</button></div>}
    {mode === 'profile' ? <nav className="account-links" aria-label="Account help"><Link to="/reset-password">Reset password</Link></nav> : <nav className="auth-help" aria-label="Account help">
      {mode === 'sign-in' && <Link className="auth-reset" to="/reset-password">Forgot password?</Link>}
      <p>{mode === 'sign-in' ? <>New to PresyoNatin? <Link to="/create-account">Sign up</Link></> : <>Already have an account? <Link to="/sign-in">Sign in</Link></>}</p>
    </nav>}
  </div>;
}
