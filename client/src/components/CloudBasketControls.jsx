import { useState } from 'react';
import { Link } from 'react-router';
import { useAccount } from '../hooks/useAccount.jsx';
import { useBasketDraft } from '../hooks/useBasketDraft.jsx';
import { loadSavedBasket, saveSavedBasket } from '../services/basketService.js';
import { accountErrorMessage } from '../utils/accountErrors.js';
import { isDemoMode } from '../config/dataMode.js';

export function CloudBasketControls({ marketIds, onLoaded }) {
  const { user, loading } = useAccount();
  const { draft, setDraft, revision, setRevision } = useBasketDraft();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pendingLoad, setPendingLoad] = useState(null);
  if (isDemoMode()) return null;
  if (loading) return <p role="status">Checking account access...</p>;
  if (!user) return <p><Link to="/sign-in?next=/basket">Sign in</Link> to save a private basket to your account. Your guest basket stays in this browser.</p>;
  async function save() {
    setBusy(true); setError(''); setMessage(''); setPendingLoad(null);
    try {
      const next = await saveSavedBasket({ items: draft.items, marketIds }, revision);
      setRevision(next); setMessage('Basket saved to your account. Later edits need another save.');
    } catch (failure) { setError(accountErrorMessage(failure)); }
    finally { setBusy(false); }
  }
  async function load() {
    setBusy(true); setError(''); setMessage(''); setPendingLoad(null);
    try {
      const saved = await loadSavedBasket();
      if (saved) setPendingLoad(saved);
      else { setRevision(0); setMessage('No saved basket yet. Save this basket to create one.'); }
    } catch (failure) { setError(accountErrorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <section className="cloud-basket" aria-label="Account basket">
    <p>Your account basket is private. Save or load it explicitly; drafts are not saved automatically.</p>
    <div className="account-links"><button type="button" className="button button--primary" disabled={busy} onClick={save}>Save to account</button><button type="button" className="button" disabled={busy} onClick={load}>Load saved basket</button></div>
    {busy && <p role="status">Please wait...</p>}{error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    {pendingLoad && <div className="form-notice"><p>Your saved basket has {pendingLoad.items.length} products. Replace this draft with that saved basket? Current unsaved edits will be replaced.</p><div className="account-links"><button type="button" className="button" onClick={() => { setDraft({ items: pendingLoad.items, marketIds: pendingLoad.marketIds }); setRevision(pendingLoad.revision); setPendingLoad(null); setMessage('Saved basket loaded. Unavailable products remain visible so you can remove them.'); onLoaded(); }}>Replace draft</button><button type="button" className="button" onClick={() => setPendingLoad(null)}>Keep this draft</button></div></div>}
  </section>;
}
