import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

const titles = { '/': 'Community market prices', '/products': 'Products', '/markets': 'Markets', '/basket': 'My basket', '/submit': 'Submit a price', '/sign-in': 'Sign in', '/create-account': 'Create account', '/reset-password': 'Reset password', '/profile': 'My profile', '/my-submissions': 'My submissions', '/about': 'How it works', '/admin': 'Admin overview', '/admin/profile': 'Admin profile', '/admin/reports': 'Review reports', '/admin/products': 'Manage products', '/admin/markets': 'Manage markets' };

export function RouteAccessibility() {
  const { pathname, hash, key } = useLocation();
  const previous = useRef(pathname);
  useEffect(() => {
    const title = titles[pathname] || (pathname.startsWith('/products/') ? 'Product price comparison' : pathname.startsWith('/markets/') ? 'Market prices' : 'Page not found');
    document.title = `${title} | PresyoNatin`;
    const anchor = hash && document.getElementById(hash.slice(1));
    if (anchor) {
      anchor.focus({ preventScroll: true });
      anchor.scrollIntoView({ behavior: 'instant', block: 'start' });
      previous.current = pathname;
      return;
    }
    if (previous.current !== pathname) {
      document.getElementById('main-content')?.focus();
      window.scrollTo({ top: 0, behavior: 'instant' });
      previous.current = pathname;
    }
  }, [pathname, hash, key]);
  return null;
}
