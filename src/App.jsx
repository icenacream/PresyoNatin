import { lazy, Suspense, useRef } from 'react';
import { PageMotion } from './components/PageMotion.jsx';
import { LoadingSkeleton } from './components/LoadingSkeleton.jsx';
import './styles/dashboard.css';
import { RouteAccessibility } from './components/RouteAccessibility.jsx';
import { BasketProvider } from './hooks/useBasketDraft.jsx';
import { Route, Routes, Link, useLocation } from 'react-router';
import { DemoNotice } from './components/DemoNotice.jsx';
const AdminPage = lazy(() => import('./pages/AdminPage.jsx').then((module) => ({ default: module.AdminPage })));
import './styles/admin.css';
import { SiteFooter } from './components/SiteFooter.jsx';
import { SiteHeader } from './components/SiteHeader.jsx';
import { HomePage } from './pages/HomePage.jsx';
const BrandSpecimenPage = import.meta.env.DEV
  ? lazy(() => import('./pages/BrandSpecimenPage.jsx').then((module) => ({ default: module.BrandSpecimenPage })))
  : null;
import { ProductsPage } from './pages/ProductsPage.jsx';
import { ProductDetailsPage } from './pages/ProductDetailsPage.jsx';
import { MarketsPage } from './pages/MarketsPage.jsx';
import { MarketDetailsPage } from './pages/MarketDetailsPage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { BasketPage } from './pages/BasketPage.jsx';
import './styles/discovery.css';
import './styles/accounts.css';
import { AccountProvider } from './hooks/useAccount.jsx';
const AccountPage = lazy(() => import('./pages/AccountPage.jsx').then((module) => ({ default: module.AccountPage })));
const UserDashboard = lazy(() => import('./pages/UserDashboard.jsx').then((module) => ({ default: module.UserDashboard })));

export function App() {
  const mainRef = useRef(null);
  const { pathname } = useLocation();
  const authPage = ['/sign-in', '/create-account', '/reset-password'].includes(pathname);
  const adminPage = pathname === '/admin' || pathname.startsWith('/admin/');
  const userPage = ['/profile', '/my-submissions', '/submit'].includes(pathname);
  return (
    <AccountProvider><BasketProvider><div className={`page-background${authPage ? ' auth-background' : ''}${adminPage || userPage ? ' admin-background' : ''}`}>
      <a className="skip-link" href={adminPage ? '#admin-content' : '#main-content'}>Skip to main content</a>
      <div className={`site-shell${authPage ? ' auth-shell' : ''}${adminPage || userPage ? ' admin-shell' : ''}`}>
        <DemoNotice />
        {!authPage && !adminPage && !userPage && <SiteHeader />}
        <RouteAccessibility />
        <main ref={mainRef} id="main-content" tabIndex={-1} className={authPage ? 'auth-main' : adminPage || userPage ? 'admin-main' : pathname === '/' ? 'home-main' : undefined}>
          <Suspense fallback={userPage ? <LoadingSkeleton shell variant={pathname === '/my-submissions' ? 'reports' : pathname === '/submit' ? 'submit' : 'profile'} /> : <p role="status">Loading page...</p>}><PageMotion rootRef={mainRef} /><Routes>
            {['sign-in', 'create-account', 'reset-password'].map((mode) => <Route key={mode} path={`/${mode}`} element={<AccountPage mode={mode} />} />)}
            <Route path="/profile" element={<UserDashboard area="profile" />} />
            <Route path="/submit" element={<UserDashboard area="submit" />} />
            <Route path="/my-submissions" element={<UserDashboard area="submissions" />} />
            <Route path="/" element={<HomePage />} />
            <Route path="/basket" element={<BasketPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:productId" element={<ProductDetailsPage />} />
            <Route path="/markets" element={<MarketsPage />} />
            <Route path="/markets/:marketId" element={<MarketDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/admin" element={<AdminPage />} />
            {['reports', 'products', 'markets', 'profile'].map((area) => <Route key={area} path={`/admin/${area}`} element={<AdminPage area={area} />} />)}
            {import.meta.env.DEV && <Route path="/__dev/brand-specimen" element={<BrandSpecimenPage />} />}
            <Route path="*" element={
              <section className="page-placeholder" aria-labelledby="page-title">
                <p className="eyebrow">Page not found</p>
                <h1 id="page-title">We could not find that page.</h1>
                <p className="page-placeholder__description">The address may have changed. You can return to the home page and try again.</p>
                <Link className="button" to="/">Go to home</Link>
              </section>
            } />
          </Routes></Suspense>
        </main>
        {!authPage && !adminPage && !userPage && <SiteFooter />}
      </div>
    </div></BasketProvider></AccountProvider>
  );
}
