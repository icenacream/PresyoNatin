import { Link } from 'react-router';

const footerGroups = [
  { title: 'Product', links: [['Browse products', '/products'], ['Explore markets', '/markets'], ['Compare my basket', '/basket']] },
  { title: 'Company', links: [['About PresyoNatin', '/about']] },
  { title: 'Resources', links: [['How it works', '/about#about-how'], ['Share a price', '/submit'], ['My submissions', '/my-submissions']] },
  { title: 'Legal', links: [['Price disclaimer', '/about#price-disclaimer']] },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__top">
        <div className="site-footer__identity">
          <Link className="brand" to="/" aria-label="PresyoNatin home"><span className="brand__mark" aria-hidden="true">P</span><span>PresyoNatin</span></Link>
          <p>Community reported prices for better shopping decisions.</p>
        </div>
        <nav className="site-footer__sitemap" aria-label="Footer">
          {footerGroups.map(({ title, links }) => <div className="site-footer__group" key={title}>
            <h2>{title}</h2>
            <ul>{links.map(([label, to]) => <li key={label}><Link to={to}>{label}</Link></li>)}</ul>
          </div>)}
        </nav>
      </div>
      <div className="site-footer__bottom">
        <small>© {new Date().getFullYear()} PresyoNatin.</small>
        <small>Prices are estimates based on observations. Availability may change.</small>
      </div>
    </footer>
  );
}
