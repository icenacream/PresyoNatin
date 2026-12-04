import { createContext, useContext, useEffect, useState } from 'react';
import { isDemoMode } from '../config/dataMode.js';

const AccountContext = createContext({ user: null, loading: true, error: '', isAdmin: false });

export function AccountProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: !isDemoMode(), error: '', isAdmin: false });
  useEffect(() => {
    if (isDemoMode()) return;
    let active = true;
    let version = 0;
    let unsubscribe;
    import('../services/accountService.js').then(({ observeAccount }) => {
      if (!active) return;
      unsubscribe = observeAccount(
        async (user) => {
          const current = ++version;
          if (active) setState({ user, loading: true, error: '', isAdmin: false });
          try {
            const token = user ? await user.getIdTokenResult() : null;
            if (active && current === version) setState({ user, loading: false, error: '', isAdmin: token?.claims.admin === true });
          } catch { if (active && current === version) setState({ user: null, loading: false, error: 'Could not verify account access.', isAdmin: false }); }
        },
        () => { if (active) setState({ user: null, loading: false, error: 'Could not check your account. Reload to retry.', isAdmin: false }); },
      );
    }).catch((error) => { if (active) setState({ user: null, loading: false, error: error.message, isAdmin: false }); });
    return () => { active = false; unsubscribe?.(); };
  }, []);
  return <AccountContext.Provider value={state}>{children}</AccountContext.Provider>;
}

export function useAccount() { return useContext(AccountContext); }
