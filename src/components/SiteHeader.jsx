import { useAccount } from '../hooks/useAccount.jsx';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router';
import { Icon } from '@iconify/react';
import { controlIcons } from '../icons/controlIcons.js';

const primaryLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products' },
  { to: '/markets', label: 'Markets' },
  { to: '/basket', label: 'My basket' },
  { to: '/about', label: 'How it works' },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const header = useRef(null);
  const location = useLocation();
  const toggle = useRef(null);
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  const { user, isAdmin } = useAccount();

  useEffect(() => {
    function updateScroll() {
      if (!header.current) return;
      setScrolled(window.scrollY > 16);
      header.current.style.setProperty('--header-offset', `${Math.max(0, header.current.getBoundingClientRect().top)}px`);
    }
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);

  useEffect(() => {
    // Keep hero spacing and keyboard scroll clearance correct at any text size.
    function updateHeight() {
      if (!header.current) return;
      document.documentElement.style.setProperty('--header-height', `${header.current.offsetHeight}px`);
      header.current.style.setProperty('--header-offset', `${Math.max(0, header.current.getBoundingClientRect().top)}px`);
    }
    updateHeight();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateHeight);
    observer?.observe(header.current);
    window.addEventListener('resize', updateHeight);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateHeight);
      document.documentElement.style.removeProperty('--header-height');
    };
  }, []);

  const homePage = location.pathname === '/';
  const transparent = homePage && !scrolled && !menuOpen;
  const actionClass = `button button--small${homePage ? ' button--primary' : ''}`;

  // Closing the menu on link activation keeps phone navigation predictable.
  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header ref={header} className={`site-header${homePage ? ' site-header--home' : ''}${transparent ? ' site-header--transparent' : ''}`} onKeyDown={(event) => { if (event.key === 'Escape' && menuOpen) { setMenuOpen(false); toggle.current?.focus(); } }}>
      <div className="site-header__row">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="PresyoNatin home">
          <span className="brand__mark" aria-hidden="true">P</span>
          <span>PresyoNatin</span>
        </Link>

        <button
          ref={toggle}
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon icon={menuOpen ? controlIcons.close : controlIcons.menu} width={20} aria-hidden="true" />
          <span>{menuOpen ? 'Close menu' : 'Open menu'}</span>
        </button>

        <nav id="site-navigation" className={`site-nav ${menuOpen ? 'site-nav--open' : ''}`} aria-label="Main navigation">
          <div className="site-nav__primary">
            {primaryLinks.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={closeMenu}
                className={({ isActive }) => isActive ? 'nav-link nav-link--active' : 'nav-link'}
              >
                {label}
              </NavLink>
            ))}
          </div>
          <div className="site-nav__account">
            {isAdmin && <NavLink to="/admin" onClick={closeMenu} className="text-link">Admin</NavLink>}
            {user ? <>{!isAdmin && <NavLink to="/profile" onClick={closeMenu} className="text-link">My profile</NavLink>}<NavLink to="/submit" onClick={closeMenu} className={actionClass}>Submit a price</NavLink></> : <><NavLink to="/sign-in" onClick={closeMenu} className="text-link">Sign in</NavLink>
            <NavLink to="/create-account" onClick={closeMenu} className={actionClass}>Create account</NavLink></>}
          </div>
        </nav>
      </div>
      {!homePage && <span className="site-header__route" aria-hidden="true">Plan your market visit</span>}
    </header>
  );
}
