import '../styles/skeleton.css';

function Block({ kind = 'line', width }) {
  return <span className={`skeleton-block skeleton-block--${kind}`} style={width ? { width } : undefined} />;
}

function FormShape({ submission }) {
  return <div className="skeleton-form">
    {submission && <><Block width="95%" /><Block width="70%" /></>}
    {Array.from({ length: submission ? 5 : 1 }, (_, index) => <div className="skeleton-field" key={index}>
      <Block width="38%" /><Block kind={submission && index === 4 ? 'textarea' : 'input'} />
    </div>)}
    <Block kind="button" />
  </div>;
}

function ReportsShape() {
  return <div className="user-report-list skeleton-reports">
    {[0, 1, 2].map((index) => <div className="skeleton-report" key={index}>
      <Block kind="badge" /><Block width="80%" /><Block width="65%" />
      <Block kind="price" /><Block width="85%" />
    </div>)}
  </div>;
}

// Decorative shapes never become controls or duplicate screen-reader content.
export function LoadingSkeleton({ variant = 'reports', shell = false }) {
  const submission = variant === 'submit';
  const reports = variant === 'reports';
  const content = reports ? <ReportsShape /> : <FormShape submission={submission} />;
  return <div className="skeleton-loading">
    <span className="sr-only" role="status">{shell ? 'Loading your PresyoNatin dashboard…' : reports ? 'Loading your reports…' : submission ? 'Loading submission options…' : 'Loading your profile…'}</span>
    <div aria-hidden="true" aria-busy="true">
      {shell ? <div className="user-dashboard skeleton-dashboard">
        <div className="user-sidebar skeleton-sidebar">
          <div className="skeleton-brand"><Block kind="mark" /><Block width="65%" /></div>
          <div className="skeleton-navigation"><Block width="65%" />{[0, 1, 2, 3].map((index) => <Block kind="input" key={index} />)}</div>
        </div>
        <div className={reports ? 'user-feed' : 'user-detail'}>
          <div className="skeleton-heading"><Block width="10rem" /><Block kind="title" /><Block width="65%" /></div>
          {reports ? <><div className="user-feed__toolbar"><Block width="9rem" /><Block kind="button" /></div>{content}</> : <div className="account-panel"><Block width="55%" />{content}</div>}
        </div>
      </div> : content}
    </div>
  </div>;
}
