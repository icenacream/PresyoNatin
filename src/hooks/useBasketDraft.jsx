import { createContext, useContext, useEffect, useState } from 'react';
import { useAccount } from './useAccount.jsx';
import { isDemoMode } from '../config/dataMode.js';
import { validateBasketDraft } from '../utils/savedBasket.js';

const BasketContext = createContext(null);
const guestKey = isDemoMode() ? 'presyonatin-demo-basket-v1' : `presyonatin-${import.meta.env.VITE_FIREBASE_PROJECT_ID}-guest-basket-v2`;

export function BasketProvider({ children }) {
  const { user } = useAccount();
  return <BasketSession key={user?.uid || 'guest'} uid={user?.uid}>{children}</BasketSession>;
}

function BasketSession({ uid, children }) {
  const [draft, setDraft] = useState(() => {
    if (!uid) {
      try {
        const saved = JSON.parse(localStorage.getItem(guestKey));
        const value = Array.isArray(saved) ? { items: saved, marketIds: [] } : saved;
        validateBasketDraft({ ...value, marketIds: value?.marketIds || [] });
        return Array.isArray(saved) ? { ...value, marketIds: null } : value;
      } catch { /* A new or unavailable browser store starts an empty guest draft. */ }
    }
    return { items: [], marketIds: null };
  });
  const [revision, setRevision] = useState(0);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    if (uid) return;
    try { localStorage.setItem(guestKey, JSON.stringify(draft)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [draft, uid]);
  return <BasketContext.Provider value={{ draft, setDraft, revision, setRevision, storageError }}>{children}</BasketContext.Provider>;
}

export function useBasketDraft() { return useContext(BasketContext); }
