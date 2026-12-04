import { Link, useLocation } from 'react-router';
import { useAccount } from '../hooks/useAccount.jsx';
import { isDemoMode } from '../config/dataMode.js';

export function AccountGate({ children, requireUser = false, loadingFallback }) {
  const { user, loading, error } = useAccount();
  const location = useLocation();
  if (isDemoMode()) return <div className="empty-state"><h2>Accounts are available in live mode</h2><p>This is a local demo. It does not create accounts or submit price reports.</p><Link to="/products">Explore demo products</Link></div>;
  if (loading) return loadingFallback || <p role="status">Checking your account…</p>;
  if (error) return <p role="alert">{error}</p>;
  if (requireUser && !user) return <div className="empty-state"><h2>Sign in to continue</h2><p>Your profile and submissions are private to your account.</p><Link className="button" to={`/sign-in?next=${encodeURIComponent(location.pathname)}`}>Sign in</Link></div>;
  return children;
}
