import { useReveal } from '../hooks/useReveal.js';
import { isDemoMode } from '../config/dataMode.js';
import { Link } from 'react-router';
import { CatalogStatus } from '../components/CatalogStatus.jsx';
import { PriceObservation } from '../components/PriceObservation.jsx';
import { WordReveal } from '../components/WordReveal.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { getCatalogOptions, getRecentUpdates } from '../services/catalogService.js';
import { productUnit } from '../utils/format.js';
import { BasketBuilder } from '../components/BasketBuilder.jsx';
import { HomePriceOverview } from '../components/HomePriceOverview.jsx';

export function HomePage() {
  const motionRef = useReveal();
  const request = useCatalogRequest(
    async () => ({ options: await getCatalogOptions(), updates: await getRecentUpdates(4) }),
    'home-discovery',
  );

  return (
    <div ref={motionRef}>
      <section className="hero" aria-labelledby="home-title">
        <span className="eyebrow eyebrow--pill" data-motion="fade"><span className="status-dot" aria-hidden="true" /> Plan your next market visit</span>
        <h1 id="home-title" data-motion="blur">Know the price.<br /><em>Shop with confidence.</em></h1>
        <p data-motion="slide">PresyoNatin brings community reported market prices together, so you can compare essentials before you shop.</p>
        <CatalogStatus request={request}>{({ options }) => (
          <form className="hero-search" method="get" action="/products" role="search">
            <div><label htmlFor="home-product-search">Search a product</label><input id="home-product-search" name="q" type="search" placeholder="Try rice, eggs, or onion" /></div>
            <div><label htmlFor="home-market-filter">Market</label><select id="home-market-filter" name="market" defaultValue=""><option value="">All markets</option>{options.markets.map((market) => <option key={market.id} value={market.id}>{market.name}</option>)}</select></div>
            <button className="button button--primary" type="submit">Find prices</button>
          </form>
        )}</CatalogStatus>
        <p className="hero__note">{isDemoMode() ? 'Fictional local examples for design review.' : 'Compare approved observations. Check dates and package sizes before shopping.'}</p>
      </section>

      <HomePriceOverview />

      <section className="basket-feature" aria-labelledby="basket-title">
        <div className="basket-feature__intro" data-motion="slide" data-stagger>
          <p className="eyebrow">Your usual shop, made clearer</p>
          <h2 id="basket-title">Compare your usual basket</h2>
          <p>Choose your usual products and compare complete estimates across markets.</p>
          <Link className="button button--light" to="/basket">Open my basket</Link>
        </div>
        <div className="basket-feature__panel" aria-label="Basket comparison">
          <BasketBuilder compact />
        </div>
      </section>

      <section className="updates-section" aria-labelledby="updates-title">
        <div className="section-heading section-heading--split" data-motion="fade">
          <div><p className="eyebrow">Price observations</p><h2 id="updates-title">Recent price updates</h2><p>Only published approved reports appear here. Check the observation date before using a price.</p></div>
          <Link className="text-link" to="/products">Explore products</Link>
        </div>
        <CatalogStatus request={request}>{({ updates }) => (
          updates.length ? <div className="updates-grid">
            {updates.map(({ report, product, market }) => (
              <article className="update-card" key={report.id}>
                <p className="catalog-card__type">{market.name}</p>
                <h3><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
                <PriceObservation report={report} unit={productUnit(product)} compact />
              </article>
            ))}
          </div> : <div className="empty-state"><h3>No approved updates</h3><p>Approved observations will appear here when available.</p></div>
        )}</CatalogStatus>
      </section>

      <section className="how-section" aria-labelledby="how-title">
        <p className="eyebrow">A clearer way to compare</p>
        <WordReveal id="how-title" text="How it works" />
        <div data-motion="slide" data-stagger className="home-grid" aria-label="Three steps to compare prices">
          <article className="home-grid__card"><span className="home-grid__index">01 / Find</span><h3>Choose an essential</h3><p>Search by product and check its exact variety and package size.</p><Link className="text-link" to="/products">Browse products</Link></article>
          <article className="home-grid__card"><span className="home-grid__index">02 / Compare</span><h3>See market reports</h3><p>Read the reported price and when it was observed.</p><Link className="text-link" to="/markets">Browse markets</Link></article>
          <article className="home-grid__card"><span className="home-grid__index">03 / Share</span><h3>Help your community</h3><p>Members can submit an observation for administrator review.</p><Link className="text-link" to="/about">Learn how it works</Link></article>
        </div>
      </section>

      <section data-motion="blur" className="contribute-section" aria-labelledby="contribute-title">
        <div><p className="eyebrow">Community contribution</p><h2 id="contribute-title">Saw a price worth sharing?</h2><p>Sign in to submit a price observation. Each report is reviewed before it becomes public.</p></div>
        <Link className="button" to="/submit">Submit a price</Link>
      </section>
    </div>
  );
}
