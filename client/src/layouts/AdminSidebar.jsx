import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { Icon } from '@iconify/react';
import { controlIcons } from '../assets/icons/controlIcons.js';
import { BrandLogo } from '../components/BrandLogo.jsx';

const links = [
  ['overview', '/admin', 'Overview'],
  ['profile', '/admin/profile', 'Profile'],
  ['reports', '/admin/reports', 'Reports'],
  ['products', '/admin/products', 'Products'],
  ['markets', '/admin/markets', 'Markets'],
];

export function AdminSidebar({ area }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  useEffect(() => { setOpen(false); }, [area]);

  function closeOnEscape(event) {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      toggle.current?.focus();
    }
  }

  return <aside className="admin-sidebar" onKeyDown={closeOnEscape}>
    <div className="admin-sidebar__brand">
      <Link className="brand" to="/" aria-label="PresyoNatin home"><BrandLogo /></Link>
      <button ref={toggle} className="button admin-menu-toggle" type="button" aria-expanded={open} aria-controls="admin-sidebar-navigation" onClick={() => setOpen(!open)}>
        <Icon icon={open ? controlIcons.close : controlIcons.menu} width={20} aria-hidden="true" />
        <span>{open ? 'Close navigation' : 'Open navigation'}</span>
      </button>
    </div>
    <div id="admin-sidebar-navigation" className={`admin-sidebar__body${open ? ' admin-sidebar__body--open' : ''}`}>
      <p className="eyebrow">Workspace</p>
      <nav className="admin-nav" aria-label="Administration">
        {links.map(([key, to, label]) => <NavLink key={key} to={to} end={key === 'overview'} onClick={() => setOpen(false)}>{label}</NavLink>)}
      </nav>
      <div className="admin-sidebar__footer"><p>PresyoNatin administration</p><Link className="text-link" to="/">Back to website</Link></div>
    </div>
  </aside>;
}
