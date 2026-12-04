import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { AccountGate } from '../components/AccountGate.jsx';
import { useAccount } from '../hooks/useAccount.jsx';
import { getMySubmissions } from '../services/submissionService.js';
import { accountErrorMessage } from '../utils/accountErrors.js';
import { formatPeso } from '../utils/format.js';
import { AccountPage } from './AccountPage.jsx';
import { SubmissionsPage } from './SubmissionsPage.jsx';
import { LoadingSkeleton } from '../components/LoadingSkeleton.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { ProfileHeading } from '../components/ProfileSettings.jsx';

const titles = { profile: 'My profile', submissions: 'My submissions', submit: 'Submit a price' };
const dateLabel = (value) => value?.toDate().toLocaleString('en-PH') || 'Awaiting timestamp';

export function UserDashboard({ area = 'submissions' }) {
  const { user, loading } = useAccount();
  return <>{!user && !loading && <header className="user-access"><Link className="brand" to="/" aria-label="PresyoNatin home"><BrandLogo /></Link><h1>Your dashboard</h1></header>}<AccountGate requireUser loadingFallback={<LoadingSkeleton shell variant={area === 'submissions' ? 'reports' : area} />}><DashboardContent key={user?.uid} area={area} /></AccountGate></>;
}

function DashboardContent({ area }) {
  const { isAdmin } = useAccount();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [page, setPage] = useState({ items: [], cursor: null, hasMore: false });
  const [selectedId, setSelectedId] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [request, setRequest] = useState({ cursor: null });
  const toggle = useRef(null);
  const detailHeading = useRef(null);
  const focusDetail = useRef(false);
  const selected = page.items.find((item) => item.id === selectedId);

  useEffect(() => {
    if (area !== 'submissions') return;
    let active = true;
    setLoading(true); setError('');
    getMySubmissions(request.cursor).then((result) => {
      if (active) { setPage(result); setSelectedId(null); setShowDetail(false); }
    }).catch((failure) => { if (active) setError(accountErrorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, area]);

  useEffect(() => { setMenuOpen(false); }, [area]);
  useEffect(() => {
    if (focusDetail.current && area === 'submissions' && selected) {
      detailHeading.current?.focus();
      focusDetail.current = false;
    }
  }, [area, selected, showDetail]);

  function selectReport(id) {
    focusDetail.current = true;
    setSelectedId(id); setShowDetail(true);
    navigate('/my-submissions');
  }

  function backToList() {
    setShowDetail(false);
    navigate('/my-submissions');
    requestAnimationFrame(() => document.getElementById(`report-${selectedId}`)?.focus());
  }

  return <div className="user-dashboard">
    <aside className="user-sidebar" onKeyDown={(event) => {
      if (event.key === 'Escape' && menuOpen) { setMenuOpen(false); toggle.current?.focus(); }
    }}>
      <div className="user-sidebar__brand"><Link className="brand" to="/" aria-label="PresyoNatin home"><BrandLogo /></Link>
        <button ref={toggle} className="button user-menu" aria-expanded={menuOpen} aria-controls="user-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'}</button>
      </div>
      <div id="user-navigation" className={`user-sidebar__body${menuOpen ? ' is-open' : ''}`}>
        <p className="eyebrow">Your workspace</p>
        <nav className="user-nav" aria-label="Your dashboard">
          <NavLink to="/my-submissions" onClick={() => { setShowDetail(false); setMenuOpen(false); }}>Overview</NavLink>
          <NavLink to="/profile">Profile</NavLink>
          <NavLink to="/submit">Submit a price</NavLink>
          <NavLink to="/basket">My basket</NavLink>
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="user-sidebar__footer"><p>Your contributions help others plan their market visit.</p><Link to="/">Back to website</Link></div>
      </div>
    </aside>

    {area === 'submissions' && !showDetail ? <section className="user-feed" aria-labelledby="feed-title">
      <header><p className="eyebrow">Community contributions</p><h1 id="feed-title">Your reports</h1><p>Follow the progress of your price observations.</p></header>
      <div className="user-feed__toolbar"><span>Latest submissions</span><button className="button button--small" disabled={loading} onClick={() => setRequest({ cursor: null })}>Refresh</button></div>
      {loading ? <p role="status">Loading your reports…</p> : error ? <div className="form-notice"><p role="alert">{error}</p><button className="button" onClick={() => setRequest({ ...request })}>Try again</button></div> : <>
        {!page.items.length && <div className="user-empty"><h2>No submissions yet</h2><p>Share a price you observed to start your contribution history.</p><Link className="button button--primary" to="/submit">Submit a price</Link></div>}
        <ul className="user-report-list">{page.items.map((item) => <li key={item.id}><button id={`report-${item.id}`} className="user-report" aria-pressed={area === 'submissions' && selectedId === item.id} onClick={() => selectReport(item.id)}>
          <span className={`user-status user-status--${item.status}`}>Status: {item.status}</span>
          <strong>Product: {item.productId}</strong><span>Market: {item.marketId}</span>
          <span className="user-report__price">{formatPeso(item.priceCentavos)} <small>per package</small></span>
          <span className="user-report__date">Observed {dateLabel(item.observedAt)}</span>
        </button></li>)}</ul>
        {page.hasMore && <button className="button" onClick={() => setRequest({ cursor: page.cursor })}>Next 20 reports</button>}
        {request.cursor && <button className="button" onClick={() => setRequest({ cursor: null })}>Back to latest</button>}
      </>}
    </section> : <section className="user-detail" id="dashboard-detail" aria-labelledby="detail-title">
      {area === 'submissions' && <button className="button user-back" onClick={backToList}>Back to reports</button>}
      {area === 'profile' ? <ProfileHeading id="detail-title" /> : <header className="user-detail__heading"><p className="eyebrow">Your dashboard</p><h1 ref={detailHeading} tabIndex={-1} id="detail-title">{area === 'submissions' ? 'Report details' : titles[area]}</h1></header>}
      {area === 'profile' ? <AccountPage mode="profile" embedded /> : area === 'submit' ? <SubmissionsPage create embedded onSubmitted={() => setRequest({ cursor: null })} /> : selected ? <article className="user-detail-card">
        <span className={`user-status user-status--${selected.status}`}>Status: {selected.status}</span>
        <h3>{formatPeso(selected.priceCentavos)} <small>per package</small></h3>
        <dl>{[['Product ID', selected.productId], ['Market ID', selected.marketId], ['Observed', dateLabel(selected.observedAt)], ['Submitted', dateLabel(selected.submittedAt)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {selected.notes && <><h4>Your notes</h4><p>{selected.notes}</p></>}
        {selected.rejectionReason && <><h4>Review note</h4><p>{selected.rejectionReason}</p></>}
        <p className="form-notice">{selected.status === 'pending' ? 'Awaiting review. This observation is not included in public comparisons.' : selected.status === 'approved' ? 'This report has been approved. Public comparisons also consider observation dates and product availability.' : 'This report is excluded from public comparisons. Check the review note for details.'}</p>
      </article> : <div className="user-empty"><h3>A closer look at your contribution</h3><p>Select a report to see its observation date, price, and review status.</p><Link className="button button--primary" to="/submit">Submit a price</Link></div>}
    </section>}
  </div>;
}
