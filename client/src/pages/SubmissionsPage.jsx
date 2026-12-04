import { LoadingSkeleton } from '../components/LoadingSkeleton.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAccount } from '../hooks/useAccount.jsx';
import { AccountGate } from '../components/AccountGate.jsx';
import { FormField } from '../components/FormField.jsx';
import { getMySubmissions, getSubmissionOptions, submitPrice } from '../services/submissionService.js';
import { productUnit, formatPeso } from '../utils/format.js';
import { validateSubmission } from '../utils/submissionValidation.js';
import { accountErrorMessage } from '../utils/accountErrors.js';

export function SubmissionsPage({ create = false, embedded = false, onSubmitted }) {
  const { user } = useAccount();
  if (embedded) return <AccountGate requireUser><SubmissionContent key={user?.uid} create={create} onSubmitted={onSubmitted} /></AccountGate>;
  return <section className="discovery-page account-page"><p className="eyebrow">Community contribution</p><h1>{create ? 'Submit a price' : 'My submissions'}</h1>
    <AccountGate requireUser><SubmissionContent key={`${user?.uid}-${create}`} create={create} /></AccountGate>
  </section>;
}

function SubmissionContent({ create, onSubmitted }) {
  const [options, setOptions] = useState({ products: [], markets: [] });
  const [result, setResult] = useState({ items: [], cursor: null, hasMore: false });
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    (create ? getSubmissionOptions() : getMySubmissions()).then((data) => {
      if (active) { if (create) setOptions(data); else setResult(data); }
    }).catch((failure) => { if (active) setError(accountErrorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [create, attempt]);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const nextErrors = validateSubmission(fields);
    setErrors(nextErrors); setError(''); setMessage('');
    if (Object.keys(nextErrors).length) { document.getElementById(Object.keys(nextErrors)[0])?.focus(); return; }
    setBusy(true);
    try {
      await submitPrice(fields);
      onSubmitted?.();
      setMessage('Your report was submitted for review. It will not appear publicly until approved.');
      form.reset();
    } catch (failure) { setError(accountErrorMessage(failure)); }
    finally { setBusy(false); }
  }
  const attributes = (field) => ({ id: field, name: field, 'aria-invalid': !!errors[field], 'aria-describedby': errors[field] ? `${field}-error` : undefined });
  return <div className="account-panel">
    {error && <div className="form-notice"><p role="alert">{error}</p><button className="button" disabled={busy || loading} onClick={() => setAttempt(attempt + 1)}>Reload data</button></div>}
    {message && <p className="form-notice" role="status">{message} <Link to="/my-submissions">View my submissions</Link></p>}
    {loading ? <p role="status">Loading…</p> : create ? <form noValidate onSubmit={submit} className="account-form">
      <p>Report the price for one exact package shown below. Observation time uses your device's local time zone.</p>
      <fieldset disabled={busy}><legend className="sr-only">Price observation</legend>
        <FormField name="productId" label="Product and package" error={errors.productId}><select {...attributes('productId')} required defaultValue=""><option value="" disabled>Choose a product</option>{options.products.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.variety} {p.brand || ''} · {productUnit(p)}</option>)}</select></FormField>
        <FormField name="marketId" label="Market" error={errors.marketId}><select {...attributes('marketId')} required defaultValue=""><option value="" disabled>Choose a market</option>{options.markets.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.cityMunicipality}</option>)}</select></FormField>
        <FormField name="price" label="Price in pesos" error={errors.price}><input {...attributes('price')} required inputMode="decimal" placeholder="52.50" /></FormField>
        <FormField name="observedAt" label="Observed at (local time)" error={errors.observedAt}><input {...attributes('observedAt')} required type="datetime-local" /></FormField>
        <FormField name="notes" label="Notes (optional, up to 300 characters)" error={errors.notes}><textarea {...attributes('notes')} maxLength={300} rows={3} /></FormField>
        <button className="button button--primary" disabled={busy || !options.products.length || !options.markets.length}>{busy ? 'Submitting…' : 'Submit for review'}</button>
      </fieldset>
      {(!options.products.length || !options.markets.length) && <p>Product and market records must be available before you can submit a report.</p>}
    </form> : <>
      <div className="submission-list">{result.items.map((item) => <article className="catalog-card" key={item.id}>
        <h2>Product: {item.productId}</h2><p>Market: {item.marketId} · {formatPeso(item.priceCentavos)}</p>
        <p className="submission-status">Status: {item.status}</p>
        <p>Observed: {item.observedAt.toDate().toLocaleString('en-PH')}</p>
        <p>Submitted: {item.submittedAt?.toDate().toLocaleString('en-PH') || 'Awaiting timestamp'}</p>
        {item.rejectionReason && <p>Review note: {item.rejectionReason}</p>}
      </article>)}</div>
      {!error && !result.items.length && <p>No submissions yet.</p>}
      {result.hasMore && <button className="button" disabled={busy} onClick={async () => {
        setBusy(true); setError('');
        try { const next = await getMySubmissions(result.cursor); setResult((previous) => ({ ...next, items: [...previous.items, ...next.items] })); }
        catch (failure) { setError(accountErrorMessage(failure)); }
        finally { setBusy(false); }
      }}>{busy ? 'Loading…' : 'Load more'}</button>}
    </>}
    <div className="account-links"><Link to={create ? '/my-submissions' : '/submit'}>{create ? 'My submissions' : 'Submit a price'}</Link><Link to="/profile">My profile</Link></div>
  </div>;
}
