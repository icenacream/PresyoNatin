import { Link } from 'react-router';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { getHomePriceOverview } from '../services/catalogService.js';
import { isDemoMode } from '../config/dataMode.js';
import { productUnit, marketLocation } from '../utils/format.js';
import { PriceObservation } from './PriceObservation.jsx';
import { LoadingSkeleton } from './LoadingSkeleton.jsx';

export function HomePriceOverview() {
  const request = useCatalogRequest(getHomePriceOverview, 'home-price-overview');
  const overview = request.data;

  return <section className="home-price-overview" aria-labelledby="overview-title">
    <header className="section-heading" data-motion="fade">
      <p className="eyebrow">A quick price check</p>
      <h2 id="overview-title">One item. Prices by market.</h2>
      <p>See the item, its reported price, and where it was found—all in one place.</p>
    </header>
    <div className="price-preview">
      {isDemoMode() && <p className="price-preview__demo">Demo preview · Fictional products, markets, and prices.</p>}
      {request.status === 'loading' ? <LoadingSkeleton variant="reports" /> : request.status === 'error' ? <div className="form-notice"><p role="alert">{request.error}</p><button className="button" onClick={request.retry}>Try again</button></div> : !overview ? <div className="empty-state"><h3>No approved prices yet</h3><p>A market comparison will appear here when approved reports are available.</p><Link className="text-link" to="/products">Browse products</Link></div> : <>
        <div className="price-preview__heading">
          <div><p className="eyebrow">Latest reported item</p><h3>{overview.product.name}</h3><p>{[overview.product.variety, overview.product.brand, productUnit(overview.product)].filter(Boolean).join(' · ')}</p></div>
          <Link className="text-link" to={`/products/${overview.product.id}`}>See full comparison</Link>
        </div>
        <div className="price-preview__markets">
          {overview.markets.map(({ market, report }) => <article className="price-preview__market" key={market.id}>
            <h4><Link to={`/markets/${market.id}`}>{market.name}</Link></h4>
            <p>{marketLocation(market)}</p>
            <PriceObservation report={report} unit={productUnit(overview.product)} />
          </article>)}
        </div>
        <p className="price-preview__note">{overview.totalMarkets > 3 && `Showing 3 of ${overview.totalMarkets} markets. `}Latest approved observations for the same item and package. Prices are estimates and may change.</p>
      </>}
    </div>
    <div className="shopping-comparison" aria-label="Shopping before and with PresyoNatin">
      <div className="shopping-comparison__before">
        <p className="eyebrow">Before</p><h3>Without PresyoNatin</h3>
        <ul><li>Check prices market by market.</li><li>Keep separate notes of prices and dates.</li><li>Check that varieties and package sizes match.</li></ul>
      </div>
      <div className="shopping-comparison__after">
        <p className="eyebrow">After</p><h3>With PresyoNatin</h3>
        <ul><li>View approved market prices side by side.</li><li>See the market and observation date together.</li><li>Compare the same item and package size.</li></ul>
      </div>
    </div>
  </section>;
}
