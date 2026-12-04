import { useLocation } from 'react-router';
import { useEnterMotion } from '../hooks/useEnterMotion.js';

// Mounted inside Suspense so lazy pages are ready before their entrance starts.
export function PageMotion({ rootRef }) {
  const { pathname, search, hash } = useLocation();
  useEnterMotion(rootRef, `${pathname}${search}`, 'page', !hash);
  return null;
}
