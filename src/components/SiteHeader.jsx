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
  const location = useLocation();
  const toggle = useRef(null);
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  const { user, isAdmin } = useAccount();

  // Closing the menu on link activation keeps phone navigation predictable.
  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header" onKeyDown={(event) => { if (event.key === 'Escape' && menuOpen) { setMenuOpen(false); toggle.current?.focus(); } }}>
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
            {user ? <><NavLink to="/profile" onClick={closeMenu} className="text-link">My profile</NavLink><NavLink to="/submit" onClick={closeMenu} className="button button--small">Submit a price</NavLink></> : <><NavLink to="/sign-in" onClick={closeMenu} className="text-link">Sign in</NavLink>
            <NavLink to="/create-account" onClick={closeMenu} className="button button--small">Create account</NavLink></>}
          </div>
        </nav>
      </div>
      <span className="site-header__route" aria-hidden="true">{location.pathname === '/' ? 'Community price guide' : 'Plan your market visit'}</span>
    </header>
  );
}
