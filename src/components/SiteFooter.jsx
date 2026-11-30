import { Link } from 'react-router';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p><strong>PresyoNatin</strong> <span>Community reported prices for better shopping decisions.</span></p>
      <div>
        <Link to="/about">How it works</Link>
        <Link to="/submit">Share a price</Link>
      </div>
      <small>Prices are estimates based on observations. Availability may change.</small>
    </footer>
  );
}
