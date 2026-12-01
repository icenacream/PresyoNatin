import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAccount } from '../hooks/useAccount.jsx';
import { readProfile, saveProfile, signOutAccount } from '../services/accountService.js';
import { accountErrorMessage } from '../utils/accountErrors.js';
import { FormField } from './FormField.jsx';
import { LoadingSkeleton } from './LoadingSkeleton.jsx';

export function ProfileHeading({ id }) {
  return <header className="profile-heading">
    <h1 id={id}>My profile</h1>
    <p>Update your name and account settings.</p>
  </header>;
}

export function ProfileSettings() {
  const { user } = useAccount();
  const navigate = useNavigate();
  const nameInput = useRef(null);
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [message, setMessage] = useState('');
  const [signOutError, setSignOutError] = useState('');
  const changed = name.trim() !== savedName.trim();

  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError('');
    readProfile().then((profile) => {
      if (!active) return;
      const value = profile?.displayName || '';
      setName(value); setSavedName(value);
    }).catch((failure) => { if (active) setLoadError(accountErrorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.uid, attempt]);

  async function submit(event) {
    event.preventDefault();
    if (loading || loadError || busy || !changed) return;
    setFieldError(''); setSaveError(''); setMessage('');
    const nextName = name.trim();
    if (!nextName || nextName.length > 60) {
      setFieldError('Enter a display name between 1 and 60 characters.');
      nameInput.current?.focus();
      return;
    }
    setBusy('save');
    try {
      await saveProfile(nextName);
      setName(nextName); setSavedName(nextName); setMessage('Profile saved.');
    } catch (failure) { setSaveError(accountErrorMessage(failure)); }
    finally { setBusy(''); }
  }

  async function signOut() {
    setBusy('sign-out'); setSignOutError('');
    try { await signOutAccount(); navigate('/sign-in'); }
    catch (failure) { setSignOutError(accountErrorMessage(failure)); }
    finally { setBusy(''); }
  }

  return <div className="profile-settings">
    <section className="profile-section" aria-label="Profile details">
      {loading ? <LoadingSkeleton variant="profile" /> : loadError ? <>
        <p className="form-notice" role="alert">{loadError}</p>
        <button type="button" className="button" disabled={!!busy} onClick={() => setAttempt(attempt + 1)}>Reload profile</button>
      </> : <form className="account-form profile-form" noValidate onSubmit={submit}>
        <fieldset disabled={!!busy}><legend className="sr-only">Profile details</legend>
          <FormField name="profile-email" label="Email address">
            <input id="profile-email" type="email" value={user?.email || ''} readOnly autoComplete="email" aria-describedby="profile-email-help" />
            <p className="profile-field-help" id="profile-email-help">Email editing is not available.</p>
          </FormField>
          <FormField name="displayName" label="Display name" error={fieldError}>
            <input ref={nameInput} id="displayName" name="displayName" required maxLength={60} autoComplete="nickname" placeholder="Enter your display name" value={name} aria-invalid={!!fieldError} aria-describedby={fieldError ? 'displayName-error' : undefined} onChange={(event) => { setName(event.target.value); setFieldError(''); setSaveError(''); setMessage(''); }} />
          </FormField>
          <button type="submit" className="button button--primary" disabled={!!busy || !changed}>{busy === 'save' ? 'Saving profile…' : 'Save profile'}</button>
        </fieldset>
        {saveError && <p className="form-notice" role="alert">{saveError}</p>}
        {message && <p className="form-notice" role="status">{message}</p>}
      </form>}
    </section>
    <section className="profile-section profile-security" aria-labelledby="profile-security-title">
      <h2 id="profile-security-title">Account security</h2>
      <p>Reset your password by email.</p>
      <Link className="button" to="/reset-password">Reset password</Link>
    </section>
    <div className="profile-sign-out">
      <button type="button" className="button" disabled={!!busy} onClick={signOut}>{busy === 'sign-out' ? 'Signing out…' : 'Sign out'}</button>
      {signOutError && <p className="form-notice" role="alert">{signOutError}</p>}
    </div>
  </div>;
}
