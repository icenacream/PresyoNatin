import { useAccount } from '../hooks/useAccount.jsx';
import { useBasketDraft } from '../hooks/useBasketDraft.jsx';
const CloudBasketControls = lazy(() => import('./CloudBasketControls.jsx').then((module) => ({ default: module.CloudBasketControls })));
import { isDemoMode } from '../config/dataMode.js';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';
import { getBasketCatalog } from '../services/catalogService.js';
import { CatalogStatus } from './CatalogStatus.jsx';
import { compareBasket } from '../utils/basket.js';
import { formatObservedDate, formatPeso, productUnit } from '../utils/format.js';

export function BasketBuilder({ compact = false }) {
  const request = useCatalogRequest(getBasketCatalog, 'basket');
  return <CatalogStatus request={request}>{(data) => <BasketEditor data={data} compact={compact} />}</CatalogStatus>;
}

function BasketEditor({ data, compact }) {
  const { user } = useAccount();
  const { draft, setDraft, storageError } = useBasketDraft();
  const items = draft.items;
  const markets = draft.marketIds ?? data.markets.slice(0, 10).map((market) => market.id);
  const setItems = (next) => setDraft({ items: next, marketIds: markets });
  const setMarkets = (next) => setDraft({ ...draft, marketIds: next });
  const [selected, setSelected] = useState(data.products[0]?.id || '');
  const [baseline, setBaseline] = useState('');
  const results = compareBasket(items, markets, data.reports);
  const baselineResult = results.find((r) => r.marketId === baseline && r.complete);
  const name = (id) => data.markets.find((m) => m.id === id)?.name || `Unavailable market (${id})`;
  function addProduct(event) {
    event.preventDefault();
    if (!selected || items.length >= 20 || items.some((item) => item.productId === selected)) return;
    setItems([...items, { productId: selected, quantity: 1 }]);
  }
  return <div className="basket-builder">
    <p>{isDemoMode() ? 'Fictional demo prices. ' : ''}Quantities are whole packages of the displayed size.</p>
    <form onSubmit={addProduct} className="basket-add">
      <label>Product<select value={selected} onChange={(e) => setSelected(e.target.value)}>{data.products.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.variety}, {productUnit(p)}</option>)}</select></label>
      <button className="button button--primary" disabled={!selected || items.length >= 20 || items.some((i) => i.productId === selected)}>Add product</button>
    </form>
    {!items.length && <p>Add a product to begin comparing.</p>}
    {items.map((item) => {
      const product = data.products.find((p) => p.id === item.productId) || { name: `Unavailable product (${item.productId})`, packageQuantity: '', packageUnit: '' };
      return <div className="basket-item" key={item.productId}><span>{product.name} · {productUnit(product)}</span><label>Packages<input type="number" min="1" max="99" step="1" value={item.quantity} aria-label={`Packages of ${product.name}`} onChange={(e) => { const quantity = Number(e.target.value); if (Number.isInteger(quantity) && quantity >= 1 && quantity <= 99) setItems(items.map((i) => i.productId === item.productId ? { ...i, quantity } : i)); }} /></label><button className="button" type="button" onClick={() => setItems(items.filter((i) => i.productId !== item.productId))}>Remove <span className="sr-only">{product.name}</span></button></div>;
    })}
    <p role="status">{user ? 'This draft stays in memory until you save it to your account.' : storageError ? 'Browser storage is unavailable. This basket lasts only while this page is open.' : 'Products and quantities are saved on this browser.'}</p>
    <p>Choose up to 20 products and 10 markets.</p>
    {!isDemoMode() && <Suspense fallback={<p role="status">Loading account basket controls...</p>}><CloudBasketControls marketIds={markets} onLoaded={() => setBaseline('')} /></Suspense>}
    <fieldset><legend>Compare markets</legend>{data.markets.map((market) => <label className="market-choice" key={market.id}><input type="checkbox" disabled={!markets.includes(market.id) && markets.length >= 10} checked={markets.includes(market.id)} onChange={(e) => setMarkets(e.target.checked ? [...markets, market.id] : markets.filter((id) => id !== market.id))} />{market.name}</label>)}{markets.filter((id) => !data.markets.some((market) => market.id === id)).map((id) => <label className="market-choice" key={id}><input type="checkbox" checked onChange={() => setMarkets(markets.filter((value) => value !== id))} />Unavailable market ({id})</label>)}</fieldset>
    {!markets.length && <p>Select at least one market.</p>}
    {items.length > 0 && <><label>Savings baseline<select value={baselineResult ? baseline : ''} onChange={(e) => setBaseline(e.target.value)}><option value="">No baseline selected</option>{results.filter((r) => r.complete).map((r) => <option key={r.marketId} value={r.marketId}>{name(r.marketId)}</option>)}</select></label>
    <div className="basket-results">{results.map((result) => <article key={result.marketId} className="basket-result"><h3>{name(result.marketId)}</h3><strong>{result.complete ? `${formatPeso(result.total)} estimated total` : 'Incomplete basket — no total'}</strong>{result.complete && baselineResult && result.marketId !== baseline && <p>{result.total <= baselineResult.total ? `${formatPeso(baselineResult.total - result.total)} less` : `${formatPeso(result.total - baselineResult.total)} more`} than {name(baseline)}.</p>}
      <details open={!compact}><summary>Items and observation dates</summary>{result.lines.map((line) => <p key={line.productId}>{data.products.find((p) => p.id === line.productId)?.name || `Unavailable product (${line.productId})`}: {line.subtotal === null ? line.status : formatPeso(line.subtotal)}{line.report && <> · observed {formatObservedDate(line.report.observedAt)}</>}</p>)}</details>
    </article>)}</div></>}
    <p>Only complete baskets are ordered by total. Reports older than 14 days and missing prices are excluded. Prices and availability may change.</p>
    {compact && <Link className="button" to="/basket">Open detailed comparison</Link>}
  </div>;
}
