import { Link, useParams } from 'react-router';
import { CatalogStatus } from '../components/CatalogStatus.jsx';
import { PriceObservation } from '../components/PriceObservation.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { getProduct, getProductComparison } from '../services/catalogService.js';
import { formatObservedDate, formatPeso, marketLocation, productUnit } from '../utils/format.js';
import { isStaleReport } from '../utils/reportSelection.js';

export function ProductDetailsPage() {
  const { productId } = useParams();
  const request = useCatalogRequest(
    async () => ({ product: await getProduct(productId), comparison: await getProductComparison(productId) }),
    productId,
  );

  return (
    <section className="detail-page" aria-labelledby="product-title">
      <Link className="text-link detail-back" to="/products">Back to products</Link>
      <CatalogStatus request={request}>{({ product, comparison }) => {
        if (!product) return (
          <div className="empty-state"><h1 id="product-title">Product not found</h1><p>This product is not in the active catalog.</p><Link className="text-link" to="/products">Browse products</Link></div>
        );

        return (
          <>
            <header className="section-heading">
              <p className="eyebrow">{product.category}</p>
              <h1 id="product-title">{product.name}</h1>
              <p>{product.variety}{product.brand ? ` · ${product.brand}` : ''} · {productUnit(product)}. Prices below are approved observations for this exact package.</p>
            </header>
            <div className="detail-note">Latest approved observation per market. An older report is shown with its date and should be treated cautiously. Missing reports have no price.</div>
            <div className="comparison-table-wrap">
              <table className="comparison-table">
                <caption>Market prices for {product.name}, {productUnit(product)}</caption>
                <thead><tr><th scope="col">Market</th><th scope="col">Reported price</th><th scope="col">Observed</th><th scope="col">Freshness</th></tr></thead>
                <tbody>
                  {comparison.map(({ market, report }) => (
                    <tr key={market.id}>
                      <th scope="row"><Link to={`/markets/${market.id}`}>{market.name}</Link><small>{marketLocation(market)}</small></th>
                      <td>{report ? formatPeso(report.priceCentavos) : 'No approved report'}</td>
                      <td>{report ? formatObservedDate(report.observedAt) : '—'}</td>
                      <td>{report ? (isStaleReport(report) ? 'Older than 14 days' : 'Within 14 days') : 'Missing'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="comparison-cards">
              {comparison.map(({ market, report }) => (
                <article className="comparison-card" key={market.id}>
                  <h2><Link to={`/markets/${market.id}`}>{market.name}</Link></h2>
                  <p>{marketLocation(market)}</p>
                  <PriceObservation report={report} unit={productUnit(product)} />
                </article>
              ))}
            </div>
            <p className="estimate-note">Reported prices are estimates. Actual prices and availability may change.</p>
          </>
        );
      }}</CatalogStatus>
    </section>
  );
}
