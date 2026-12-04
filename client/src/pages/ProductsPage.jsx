import { isDemoMode } from '../config/dataMode.js';
import { Link, useSearchParams } from 'react-router';
import { CatalogStatus } from '../components/CatalogStatus.jsx';
import { PriceObservation } from '../components/PriceObservation.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { getCatalogOptions, searchProducts } from '../services/catalogService.js';
import { marketLocation, productUnit } from '../utils/format.js';

export function ProductsPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const marketId = searchParams.get('market') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const request = useCatalogRequest(
    async () => ({
      options: await getCatalogOptions(),
      results: await searchProducts({ query, category, marketId, page }),
    }),
    searchParams.toString(),
  );

  function pageLink(target) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(target));
    return `/products?${next}`;
  }

  return (
    <section className="discovery-page" aria-labelledby="products-title">
      <header className="section-heading">
        <p className="eyebrow">Shop with context</p>
        <h1 id="products-title">Explore products</h1>
        <p>Compare the same variety and package size across markets.</p>
      </header>
      <CatalogStatus request={request}>{({ options, results }) => (
        <div className="discovery-layout">
          <aside className="filter-panel">
            <details open>
              <summary>Search and filters</summary>
              <form method="get" action="/products" key={searchParams.toString()}>
                <label htmlFor="product-search">Product name</label>
                <input id="product-search" name="q" type="search" defaultValue={query} placeholder="Try rice or onion" />
                <label htmlFor="product-category">Category</label>
                <select id="product-category" name="category" defaultValue={category}>
                  <option value="">All categories</option>
                  {options.categories.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
                <label htmlFor="product-market">Market</label>
                <select id="product-market" name="market" defaultValue={marketId}>
                  <option value="">All markets</option>
                  {options.markets.map((market) => <option key={market.id} value={market.id}>{market.name} — {marketLocation(market)}</option>)}
                </select>
                <button className="button button--primary" type="submit">Apply filters</button>
                <Link className="text-link text-link--button" to="/products">Clear filters</Link>
              </form>
            </details>
          </aside>
          <div className="discovery-results">
            <div className="results-heading">
              <h2>{results.total} {results.total === 1 ? 'product' : 'products'}</h2>
              <span>{isDemoMode() ? 'Local examples only' : 'Pilot catalog: up to 100 products; search covers this catalog only.'}</span>
            </div>
            {results.items.length ? (
              <div className="catalog-grid">
                {results.items.map((product) => (
                  <article className="catalog-card" key={product.id}>
                    <p className="catalog-card__type">{product.category}</p>
                    <h3><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
                    <p>{product.variety}{product.brand ? ` · ${product.brand}` : ''} · {productUnit(product)}</p>
                    <div className="catalog-card__footer">
                      {product.selectedMarketReport
                        ? <PriceObservation report={product.selectedMarketReport} unit={productUnit(product)} compact />
                        : <span>{product.marketCount} {product.marketCount === 1 ? 'market' : 'markets'} with an approved report</span>}
                      <Link className="text-link text-link--button" to={`/products/${product.id}`}>Compare markets</Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h3>No matching products</h3>
                <p>Try a different name, category, or market.</p>
                <Link className="text-link" to="/products">Show all products</Link>
              </div>
            )}
            <nav className="pagination" aria-label="Product result pages">
              {results.page > 1 && <Link className="button" to={pageLink(results.page - 1)}>Previous page</Link>}
              {results.hasMore && <Link className="button" to={pageLink(results.page + 1)}>Next page</Link>}
            </nav>
          </div>
        </div>
      )}</CatalogStatus>
    </section>
  );
}
