import { validateCatalogRecord } from '../utils/catalogValidation.js';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAccount } from '../hooks/useAccount.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { AccountGate } from '../components/AccountGate.jsx';
import { CatalogStatus } from '../components/CatalogStatus.jsx';
import { FormField } from '../components/FormField.jsx';
import { getAdminCounts, getAdminReports, getAdminCatalog, reviewReport, saveCatalogRecord } from '../services/adminService.js';
import { formatPeso } from '../utils/format.js';
import { accountErrorMessage } from '../utils/accountErrors.js';
import { AdminSidebar } from '../components/AdminSidebar.jsx';
import { AdminProductGrid } from '../components/AdminProductGrid.jsx';
import { AccountPage } from './AccountPage.jsx';
import { ProfileHeading } from '../components/ProfileSettings.jsx';

export function AdminPage({ area = 'overview' }) {
  const { user, isAdmin } = useAccount();
  return <div className="admin-page">
    <AdminSidebar area={area} />
    <section className="admin-content" id="admin-content" tabIndex={-1} aria-labelledby="admin-title">
    <div className="admin-topbar"><span>Administration / {{ overview: 'Overview', reports: 'Reports', products: 'Products', markets: 'Markets', profile: 'Profile' }[area]}</span></div>
    {area === 'profile' ? <ProfileHeading id="admin-title" /> : <header className="admin-heading"><p className="eyebrow">Community price guide</p><h1 id="admin-title">{{ overview: 'Admin overview', reports: 'Review price reports', products: 'Manage products', markets: 'Manage markets' }[area]}</h1><p>{{ overview: 'A clear view of your catalog and community reports.', reports: 'Review observations before they appear in public comparisons.', products: 'Keep essential products and package details up to date.', markets: 'Maintain the places your community shops.' }[area]}</p></header>}
    <AccountGate requireUser>{!isAdmin ? <div className="empty-state"><h2>Administrator access required</h2><p>A project owner must assign access through the trusted setup process. Your profile cannot grant this permission.</p><Link to="/profile">My profile</Link></div> : <div key={user?.uid}>
      {area === 'overview' ? <Overview /> : area === 'reports' ? <Reports /> : area === 'profile' ? <AccountPage mode="profile" embedded /> : <Catalog key={area} kind={area} />}
    </div>}</AccountGate>
  </section></div>;
}

function Overview() {
  const request = useCatalogRequest(getAdminCounts, 'admin-counts');
  return <><div className="admin-section-heading"><div><h2>At a glance</h2><p>Current totals from your catalog and reports.</p></div><button className="button" onClick={request.retry}>Refresh counts</button></div><CatalogStatus request={request}>{(counts) => <dl className="admin-counts">{Object.entries(counts).map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>}</CatalogStatus><section className="admin-workspace" aria-labelledby="workspace-title"><h2 id="workspace-title">Manage your community guide</h2><div className="admin-actions">{[['reports', 'Review reports', 'Check observations and publish approved prices.'], ['products', 'Manage products', 'Organize products, varieties, and package sizes.'], ['markets', 'Manage markets', 'Keep market information current.']].map(([route, title, description]) => <Link className="admin-action" key={route} to={`/admin/${route}`}><h3>{title}</h3><p>{description}</p><span>Open {route}</span></Link>)}</div></section></>;
}

function Reports() {
  const [status, setStatus] = useState('pending');
  return <><label htmlFor="review-status">Report status</label><select className="admin-filter" id="review-status" value={status} onChange={(event) => setStatus(event.target.value)}>{['pending', 'approved', 'rejected'].map((value) => <option key={value}>{value}</option>)}</select><ReportList key={status} status={status} /></>;
}

function ReportList({ status }) {
  const [cursor, setCursor] = useState(null);
  const request = useCatalogRequest(() => getAdminReports(status, cursor), cursor?.id || status);
  return <><div className="account-links"><button className="button" onClick={() => { setCursor(null); request.retry(); }}>Refresh from first page</button></div><CatalogStatus request={request}>{(page) => <>
    {!page.items.length && <p>No {status} reports on this page.</p>}
    <div className="submission-list">{page.items.map((report) => <ReportCard key={report.id} report={report} onReviewed={request.retry} />)}</div>
    {page.hasMore && <button className="button" onClick={() => setCursor(page.cursor)}>Next 20 reports</button>}
  </>}</CatalogStatus></>;
}

function ReportCard({ report, onReviewed }) {
  const { user } = useAccount();
  const [decision, setDecision] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await reviewReport(report.id, decision, reason, report.status); onReviewed(); }
    catch (failure) { setError(accountErrorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <article className="catalog-card admin-report"><h2>{formatPeso(report.priceCentavos)} per package</h2>
    <dl><dt>Product ID</dt><dd>{report.productId}</dd><dt>Market ID</dt><dd>{report.marketId}</dd><dt>Observed</dt><dd>{report.observedAt.toDate().toLocaleString('en-PH')}</dd><dt>Submitted</dt><dd>{report.submittedAt?.toDate().toLocaleString('en-PH')}</dd><dt>Status</dt><dd>{report.status}</dd></dl>
    {report.notes && <p>Submitter note: {report.notes}</p>}{report.rejectionReason && <p>Review reason: {report.rejectionReason}</p>}
    {error && <p role="alert">{error}</p>}
    {report.submitterUid === user.uid ? <p>Another administrator must review your submission.</p> : report.status !== 'rejected' && <>
      {!decision ? <div className="account-links">{report.status === 'pending' && <button className="button button--primary" onClick={() => setDecision('approved')}>Approve</button>}<button className="button" onClick={() => setDecision('rejected')}>{report.status === 'approved' ? 'Withdraw approval' : 'Reject'}</button></div> : <form className="account-form" onSubmit={submit}>
        <p>{decision === 'approved' ? 'Confirm approval: the price and observation date will become public. Private notes and account information will stay private.' : 'Confirm rejection: this report will be excluded from public comparisons. The submitter will see your reason.'}</p>
        <fieldset disabled={busy}><legend className="sr-only">Confirm review</legend>
          {decision === 'rejected' && <div><label htmlFor={`reason-${report.id}`}>Reason (required)</label><textarea id={`reason-${report.id}`} required maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} /></div>}
          <div className="account-links"><button className="button button--primary">{busy ? 'Saving...' : 'Confirm review'}</button><button className="button" type="button" onClick={() => { setDecision(''); setError(''); }}>Cancel</button></div>
        </fieldset>
      </form>}
    </>}
  </article>;
}

function Catalog({ kind }) {
  const [cursor, setCursor] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const request = useCatalogRequest(() => getAdminCatalog(kind, cursor), cursor?.id || kind);
  return <><p>Canonical identity is permanent. Create a new record for a different product/package or market location. Deactivate old records instead of deleting history.</p>
    {message && <p role="status" className="form-notice">{message}</p>}
    <div className="account-links"><button className="button button--primary" onClick={() => { setEditing({}); setMessage(''); }}>Add {kind === 'products' ? 'product' : 'market'}</button><button className="button" onClick={() => { setCursor(null); request.retry(); }}>Refresh from first page</button></div>
    {editing && <CatalogForm key={editing.id || 'new'} kind={kind} existing={editing.id ? editing : null} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); setMessage('Catalog record saved.'); request.retry(); }} />}
    <CatalogStatus request={request}>{(page) => <>
      {kind === 'products' ? <AdminProductGrid products={page.items} onEdit={(item) => { setEditing(item); setMessage(''); }} /> : <>
        <div className="submission-list">{page.items.map((item) => <article key={item.id} className="catalog-card"><h2>{item.name}</h2><p>{item.cityMunicipality}, {item.province}</p><p>Status: {item.active ? 'Active' : 'Inactive'}</p><p>ID: {item.id}</p><button className="button" onClick={() => { setEditing(item); setMessage(''); }}>Edit {item.name}</button></article>)}</div>
        {!page.items.length && <p>No records on this page.</p>}
      </>}
      {page.hasMore && <button className="button" onClick={() => setCursor(page.cursor)}>Next 20 records</button>}
    </>}</CatalogStatus>
  </>;
}

function CatalogForm({ kind, existing, onCancel, onSaved }) {
  const product = kind === 'products';
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const [fields, setFields] = useState({ name: '', category: '', variety: '', brand: '', packageQuantity: '1', packageUnit: 'kg', region: '', province: '', cityMunicipality: '', description: '', active: true, ...existing, brand: existing?.brand || '', keywords: (existing?.keywords || []).join(', ') });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const definitions = product ? [['name','Product name'],['category','Category'],['variety','Variety'],['brand','Brand (optional)'],['packageQuantity','Package quantity'],['packageUnit','Package unit'],['keywords','Keywords (comma separated, up to 10)']] : [['name','Market name'],['region','Region'],['province','Province'],['cityMunicipality','City / municipality'],['description','Description (optional)']];
  const editable = product ? ['category', 'keywords'] : ['description'];
  async function save(event) {
    event.preventDefault(); const next = validateCatalogRecord(kind, fields); setErrors(next); setError('');
    if (Object.keys(next).length) { document.getElementById(`catalog-${Object.keys(next)[0]}`)?.focus(); return; }
    setBusy(true);
    try { await saveCatalogRecord(kind, fields, existing); onSaved(); }
    catch (failure) { setError(accountErrorMessage(failure)); }
    finally { setBusy(false); }
  }
  return <form className="account-form account-panel admin-editor" onSubmit={save} noValidate><h2 ref={heading} tabIndex={-1}>{existing ? 'Edit record' : 'New record'}</h2>
    {existing && <p>Identity fields are read-only to protect historical price comparisons.</p>}{error && <p role="alert">{error}</p>}
    <fieldset disabled={busy}><legend className="sr-only">Catalog fields</legend>{definitions.map(([key, label]) => {
      const id = `catalog-${key}`; const locked = !!existing && !editable.includes(key);
      const attributes = { id, value: fields[key], onChange: (event) => setFields({ ...fields, [key]: event.target.value }), 'aria-invalid': !!errors[key], 'aria-describedby': errors[key] ? `${id}-error` : undefined };
      return <FormField key={key} name={id} label={label} error={errors[key]}>{key === 'packageUnit' ? <select {...attributes} disabled={locked}>{['g','kg','ml','L', ...(fields.packageUnit === 'l' ? ['l'] : []), 'pcs'].map((unit) => <option key={unit}>{unit}</option>)}</select> : key === 'description' ? <textarea {...attributes} maxLength={500} /> : <input {...attributes} readOnly={locked} inputMode={key === 'packageQuantity' ? 'decimal' : undefined} maxLength={key === 'keywords' ? 500 : key === 'category' ? 60 : 100} />}</FormField>;
    })}<label className="market-choice"><input type="checkbox" checked={fields.active} onChange={(event) => setFields({ ...fields, active: event.target.checked })} />Active (available to shoppers)</label><div className="account-links"><button className="button button--primary">{busy ? 'Saving...' : 'Save record'}</button><button className="button" type="button" onClick={onCancel}>Cancel</button></div></fieldset>
  </form>;
}
