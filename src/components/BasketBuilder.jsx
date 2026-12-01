import { lazy, Suspense, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAccount } from '../hooks/useAccount.jsx';
import { useBasketDraft } from '../hooks/useBasketDraft.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { isDemoMode } from '../config/dataMode.js';
import { getBasketCatalog } from '../services/catalogService.js';
import { CatalogStatus } from './CatalogStatus.jsx';
import { compareBasket } from '../utils/basket.js';
import { MAX_BASKET_ITEMS, MAX_BASKET_MARKETS } from '../utils/savedBasket.js';
import { formatObservedDate, formatPeso, productUnit } from '../utils/format.js';

const CloudBasketControls = lazy(() => import('./CloudBasketControls.jsx').then((module) => ({ default: module.CloudBasketControls })));

export function BasketBuilder({ compact = false }) {
  const request = useCatalogRequest(getBasketCatalog, 'basket');
  return <CatalogStatus request={request}>{(data) => <BasketEditor data={data} compact={compact} />}</CatalogStatus>;
}

function BasketEditor({ data, compact }) {
  const { user, loading } = useAccount();
  const { draft, setDraft, storageError } = useBasketDraft();
  const searchId = useId();
  const baselineId = useId();
  const searchInput = useRef(null);
  const [query, setQuery] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [baseline, setBaseline] = useState('');
  const items = draft.items;
  const markets = draft.marketIds ?? data.markets.slice(0, MAX_BASKET_MARKETS).map((market) => market.id);
  const setItems = (next) => setDraft({ items: next, marketIds: markets });
  const setMarkets = (next) => setDraft({ ...draft, marketIds: next });
  const results = compareBasket(items, markets, data.reports);
  const completeResults = results.filter((result) => result.complete);
  const baselineResult = completeResults.find((result) => result.marketId === baseline);
  const canCompare = completeResults.length >= 2;
  const productName = (id) => data.products.find((product) => product.id === id)?.name || `Unavailable product (${id})`;
  const marketName = (id) => data.markets.find((market) => market.id === id)?.name || `Unavailable market (${id})`;
  const productDescription = (product) => [product.variety, product.brand, productUnit(product)].filter(Boolean).join(' · ');
  const needle = query.trim().toLocaleLowerCase('en-PH');
  const matches = needle ? data.products.filter((product) =>
    [product.name, product.variety, product.brand, productUnit(product), ...(product.keywords || [])]
      .some((value) => String(value || '').toLocaleLowerCase('en-PH').includes(needle))) : [];

  function addProduct(product) {
    if (items.length >= MAX_BASKET_ITEMS || items.some((item) => item.productId === product.id)) return;
    setItems([...items, { productId: product.id, quantity: 1 }]);
    setQuery('');
    setAnnouncement(`${product.name} added to your basket.`);
    searchInput.current?.focus();
  }

  function changeQuantity(item, quantity) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    setItems(items.map((value) => value.productId === item.productId ? { ...value, quantity } : value));
    setAnnouncement(`${productName(item.productId)}: ${quantity} ${quantity === 1 ? 'package' : 'packages'}.`);
  }

  function removeProduct(item) {
    setItems(items.filter((value) => value.productId !== item.productId));
    setAnnouncement(`${productName(item.productId)} removed from your basket.`);
    searchInput.current?.focus();
  }

  return <div className="basket-builder">
    {isDemoMode() && <p className="basket-demo">Fictional demo prices.</p>}
    <div className="basket-search">
      <label htmlFor={searchId}>Search products</label>
      <input ref={searchInput} id={searchId} type="search" value={query} placeholder="Search rice, eggs, cooking oil…" autoComplete="off" aria-controls={`${searchId}-results`} onChange={(event) => setQuery(event.target.value)} />
      <div id={`${searchId}-results`}>
        {needle && <>
          <p className="sr-only" role="status">{matches.length ? `${matches.length} matching products. Tab to a result to add it.` : 'No matching products. Try another search.'}</p>
          {matches.length ? <ul className="basket-search-results" aria-label="Matching products">{matches.slice(0, 6).map((product) => {
            const added = items.some((item) => item.productId === product.id);
            return <li key={product.id}><button type="button" disabled={added || items.length >= MAX_BASKET_ITEMS} onClick={() => addProduct(product)}>
              <span><strong>{product.name}</strong><small>{productDescription(product)}</small></span><span>{added ? 'Added' : 'Add'}<span className="sr-only"> {product.name} to basket</span></span>
            </button></li>;
          })}</ul> : <p>No matching products. Try another search.</p>}
          {matches.length > 6 && <p>Keep typing to narrow your results.</p>}
        </>}
      </div>
    </div>
    <p className="sr-only" role="status">{announcement}</p>
    {!items.length ? <p className="basket-empty">Search for a product to start</p> : <ul className="basket-items" aria-label="Your basket">{items.map((item) => {
      const product = data.products.find((value) => value.id === item.productId);
      const name = productName(item.productId);
      return <li className="basket-item" key={item.productId}>
        <div className="basket-item__name"><strong>{name}</strong>{product && <small>{productDescription(product)}</small>}</div>
        <div className="basket-quantity" role="group" aria-label={`Packages of ${name}`}>
          <button type="button" className="button" aria-label={`Decrease quantity of ${name}`} disabled={item.quantity <= 1} onClick={() => changeQuantity(item, item.quantity - 1)}>−</button>
          <input type="number" min="1" max="99" step="1" inputMode="numeric" value={item.quantity} aria-label={`Packages of ${name}`} onChange={(event) => changeQuantity(item, Number(event.target.value))} />
          <button type="button" className="button" aria-label={`Increase quantity of ${name}`} disabled={item.quantity >= 99} onClick={() => changeQuantity(item, item.quantity + 1)}>+</button>
        </div>
        <button className="basket-remove" type="button" onClick={() => removeProduct(item)}>Remove<span className="sr-only"> {name}</span></button>
      </li>;
    })}</ul>}
    {items.length >= MAX_BASKET_ITEMS && <p role="status">You’ve reached the {MAX_BASKET_ITEMS}-product limit. Remove an item to add another.</p>}

    {items.length > 0 && <>
      <fieldset className="basket-markets"><legend>Compare markets</legend>
        <div className="basket-market-buttons">{[...data.markets, ...markets.filter((id) => !data.markets.some((market) => market.id === id)).map((id) => ({ id, name: marketName(id) }))].map((market) => {
          const selected = markets.includes(market.id);
          return <button className="basket-market" type="button" key={market.id} aria-pressed={selected} disabled={!selected && markets.length >= MAX_BASKET_MARKETS} onClick={() => setMarkets(selected ? markets.filter((id) => id !== market.id) : [...markets, market.id])}>
            <span aria-hidden="true">{selected ? '✓' : '+'}</span> {market.name}
          </button>;
        })}</div>
        {markets.length >= MAX_BASKET_MARKETS && <p role="status">You’ve reached the {MAX_BASKET_MARKETS}-market limit. Deselect a market to choose another.</p>}
      </fieldset>
      {!markets.length && <p>Select a market to see its estimated total.</p>}
      {canCompare && <details className="basket-options"><summary>More options</summary>
        <label htmlFor={baselineId}>Compare savings with</label>
        <select id={baselineId} value={baselineResult ? baseline : ''} onChange={(event) => setBaseline(event.target.value)}>
          <option value="">Automatic comparison</option>
          {completeResults.map((result) => <option key={result.marketId} value={result.marketId}>{marketName(result.marketId)}</option>)}
        </select>
      </details>}
      <div className="basket-results">{results.map((result) => {
        const lowest = canCompare && result.complete && result.total === completeResults[0].total;
        // The cheapest compares with the next complete market; others compare with the cheapest.
        const comparison = canCompare && result.complete ? baselineResult || completeResults.find((value) => value.marketId !== result.marketId) : null;
        const difference = comparison ? comparison.total - result.total : 0;
        return <article key={result.marketId} className={`basket-result${lowest ? ' basket-result--lowest' : ''}`}>
          <h3>{marketName(result.marketId)}</h3>
          {lowest && <span className="basket-lowest">Lowest total</span>}
          {result.complete && <p className="basket-total"><strong>{formatPeso(result.total)}</strong><span>Estimated total</span></p>}
          {comparison && comparison.marketId !== result.marketId && <p className="basket-savings">{difference > 0 ? `Save ${formatPeso(difference)} compared with` : difference < 0 ? `${formatPeso(-difference)} more than` : 'Same total as'} {marketName(comparison.marketId)}.</p>}
          {!result.complete && <ul className="basket-missing">{result.lines.filter((line) => line.subtotal === null).map((line) => <li key={line.productId}>
            <span>No price for {productName(line.productId)}</span>
            {line.status === 'Stale' && <small>The last report is older than 14 days.</small>}
            {line.status === 'Incompatible unit' && <small>The reported package doesn’t match.</small>}
            <Link to="/submit">Submit a price<span className="sr-only"> for {productName(line.productId)} at {marketName(result.marketId)}</span></Link>
          </li>)}</ul>}
          <details><summary>View details</summary><ul className="basket-price-details">{result.lines.map((line) => <li key={line.productId}>
            <strong>{productName(line.productId)}</strong>
            <span>{line.quantity} {line.quantity === 1 ? 'package' : 'packages'} · {line.subtotal === null ? 'No price available' : formatPeso(line.subtotal)}</span>
            {line.report && <small>Price reported {formatObservedDate(line.report.observedAt)}</small>}
          </li>)}</ul></details>
        </article>;
      })}</div>
    </>}

    {!isDemoMode() && user && <Suspense fallback={<p role="status">Loading account basket controls...</p>}><CloudBasketControls marketIds={markets} onLoaded={() => { setBaseline(''); setQuery(''); }} /></Suspense>}
    <footer className="basket-footer">
      <p>Uses prices from the last 14 days. Prices may change.</p>
      <p>{loading ? 'Checking account access…' : user ? 'Draft stays in memory. Save to your account to keep it.' : storageError ? <>Browser storage is unavailable. <Link to="/sign-in?next=/basket">Sign in</Link> to save to your account.</> : <>Saved on this browser. <Link to="/sign-in?next=/basket">Sign in</Link> to save to your account.</>}</p>
    </footer>
    {compact && <Link className="button" to="/basket">Open detailed comparison</Link>}
  </div>;
}
