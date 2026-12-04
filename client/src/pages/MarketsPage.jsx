import { isDemoMode } from '../config/dataMode.js';
import { Link, useSearchParams } from 'react-router';
import { CatalogStatus } from '../components/CatalogStatus.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { searchMarkets } from '../services/catalogService.js';
import { marketLocation } from '../utils/format.js';

export function MarketsPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const request = useCatalogRequest(
    () => searchMarkets({ query, page }),
    searchParams.toString(),
  );

  function pageLink(target) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(target));
    return `/markets?${next}`;
  }

  return (
    <section className="discovery-page" aria-labelledby="markets-title">
      <header className="section-heading">
        <p className="eyebrow">Browse by place</p>
        <h1 id="markets-title">Explore markets</h1>
        <p>{isDemoMode() ? 'These sample markets are fictional records for review.' : 'Search the pilot catalog of up to 50 active markets.'}</p>
      </header>
      <form className="market-search" method="get" action="/markets" key={searchParams.toString()} role="search">
        <label htmlFor="market-search">Market or city</label>
        <div>
          <input id="market-search" name="q" type="search" defaultValue={query} placeholder="Try Manila or North" />
          <button className="button button--primary" type="submit">Search markets</button>
        </div>
      </form>
      <CatalogStatus request={request}>{(results) => (
        <>
          <div className="results-heading">
            <h2>{results.total} {results.total === 1 ? 'market' : 'markets'}</h2>
            {query && <Link className="text-link" to="/markets">Clear search</Link>}
          </div>
          {results.items.length ? (
            <div className="market-grid">
              {results.items.map((market) => (
                <article className="catalog-card" key={market.id}>
                  <p className="catalog-card__type">{market.region}{isDemoMode() ? ' · Fictional sample' : ''}</p>
                  <h3><Link to={`/markets/${market.id}`}>{market.name}</Link></h3>
                  <p>{marketLocation(market)}</p>
                  <div className="catalog-card__footer">
                    <span>{market.productCount} products with approved reports</span>
                    <Link className="text-link" to={`/markets/${market.id}`}>View market</Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No matching markets</h3>
              <p>Try another market name or city.</p>
              <Link className="text-link" to="/markets">Show all markets</Link>
            </div>
          )}
          <nav className="pagination" aria-label="Market result pages">
            {results.page > 1 && <Link className="button" to={pageLink(results.page - 1)}>Previous page</Link>}
            {results.hasMore && <Link className="button" to={pageLink(results.page + 1)}>Next page</Link>}
          </nav>
        </>
      )}</CatalogStatus>
    </section>
  );
}
