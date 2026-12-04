import { Link, useParams } from 'react-router';
import { CatalogStatus } from '../components/CatalogStatus.jsx';
import { PriceObservation } from '../components/PriceObservation.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { getMarket, getMarketPrices } from '../services/catalogService.js';
import { marketLocation, productUnit } from '../utils/format.js';

export function MarketDetailsPage() {
  const { marketId } = useParams();
  const request = useCatalogRequest(
    async () => ({ market: await getMarket(marketId), prices: await getMarketPrices(marketId) }),
    marketId,
  );

  return (
    <section className="detail-page" aria-labelledby="market-title">
      <Link className="text-link detail-back" to="/markets">Back to markets</Link>
      <CatalogStatus request={request}>{({ market, prices }) => {
        if (!market) return (
          <div className="empty-state"><h1 id="market-title">Market not found</h1><p>This market is not in the active catalog.</p><Link className="text-link" to="/markets">Browse markets</Link></div>
        );

        return (
          <>
            <header className="section-heading">
              <p className="eyebrow">Market · {market.region}</p>
              <h1 id="market-title">{market.name}</h1>
              <p>{marketLocation(market)}. {market.description}</p>
            </header>
            <div className="results-heading"><h2>Approved reports</h2><span>{prices.length} products</span></div>
            {prices.length ? (
              <div className="market-prices">
                {prices.map(({ product, report }) => (
                  <article className="market-price-row" key={product.id}>
                    <div>
                      <p className="catalog-card__type">{product.category}</p>
                      <h3><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
                      <p>{product.variety} · {productUnit(product)}</p>
                    </div>
                    <PriceObservation report={report} unit={productUnit(product)} />
                  </article>
                ))}
              </div>
            ) : <div className="empty-state"><h3>No approved reports yet</h3><p>Try another market.</p><Link className="text-link" to="/markets">Browse markets</Link></div>}
            <p className="estimate-note">Reported prices are estimates. Actual prices and availability may change.</p>
          </>
        );
      }}</CatalogStatus>
    </section>
  );
}
