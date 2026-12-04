import { dataMode } from '../config/dataMode.js';
import { compareReportRecency, latestApprovedByPair } from '../utils/reportSelection.js';

const PAGE_SIZE = 6;
const loadDemoCatalog = import.meta.env?.PROD ? null : () => import('../fixtures/demoCatalog.js');

export async function getBasketCatalog() {
  const { products, markets, reports: allReports } = await loadCatalog();
  return { products: products.filter((p) => p.active), markets: markets.filter((m) => m.active), reports: latestApprovedByPair(allReports) };
}

async function loadCatalog() {
  if (dataMode === 'demo') {
    if (!loadDemoCatalog) throw new Error('Demo fixtures are unavailable in a production build.');
    const { demoMarkets, demoPriceReports, demoProducts } = await loadDemoCatalog();
    return { products: demoProducts, markets: demoMarkets, reports: demoPriceReports };
  }
  if (dataMode !== 'live') throw new Error('Unknown data mode. Choose demo or live.');
  const { getLiveCatalog } = await import('./liveCatalogService.js');
  return getLiveCatalog();
}

function paginate(items, page, pageSize = PAGE_SIZE) {
  const requestedPage = Number.isInteger(page) && page > 0 ? page : 1;
  const safePage = Math.min(requestedPage, Math.max(1, Math.ceil(items.length / pageSize)));
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    total: items.length,
    hasMore: start + pageSize < items.length,
  };
}

function matchesSearch(values, query) {
  const needle = query.trim().toLocaleLowerCase('en-PH');
  return !needle || values.some((value) => String(value || '').toLocaleLowerCase('en-PH').includes(needle));
}

export async function getCatalogOptions() {
  const { products, markets, reports: allReports } = await loadCatalog();
  return {
    categories: [...new Set(products.filter((product) => product.active).map((product) => product.category))].sort(),
    markets: markets.filter((market) => market.active),
  };
}

export async function searchProducts({ query = '', category = '', marketId = '', page = 1 } = {}) {
  const { products, markets, reports: allReports } = await loadCatalog();
  const reports = latestApprovedByPair(allReports);
  const matching = products
    .filter((product) => product.active)
    .filter((product) => !category || product.category === category)
    .filter((product) => matchesSearch([product.name, product.variety, product.brand, product.category, ...(product.keywords || [])], query))
    .filter((product) => !marketId || reports.some((report) => report.productId === product.id && report.marketId === marketId))
    .sort((left, right) => left.name.localeCompare(right.name));

  const result = paginate(matching, page);
  return {
    ...result,
    items: result.items.map((product) => ({
      ...product,
      marketCount: reports.filter((report) => report.productId === product.id).length,
      selectedMarketReport: marketId
        ? reports.find((report) => report.productId === product.id && report.marketId === marketId) || null
        : null,
    })),
  };
}

export async function searchMarkets({ query = '', page = 1 } = {}) {
  const { products, markets, reports: allReports } = await loadCatalog();
  const reports = latestApprovedByPair(allReports);
  const matching = markets
    .filter((market) => market.active)
    .filter((market) => matchesSearch([market.name, market.cityMunicipality, market.province, market.region], query))
    .sort((left, right) => left.name.localeCompare(right.name));
  const result = paginate(matching, page);
  return {
    ...result,
    items: result.items.map((market) => ({
      ...market,
      productCount: reports.filter((report) => report.marketId === market.id).length,
    })),
  };
}

export async function getProduct(productId) {
  const { products, markets, reports: allReports } = await loadCatalog();
  return products.find((product) => product.active && product.id === productId) || null;
}

export async function getMarket(marketId) {
  const { products, markets, reports: allReports } = await loadCatalog();
  return markets.find((market) => market.active && market.id === marketId) || null;
}

export async function getProductComparison(productId) {
  const { products, markets, reports: allReports } = await loadCatalog();
  const reports = latestApprovedByPair(allReports);
  return markets.filter((market) => market.active).map((market) => ({
    market,
    report: reports.find((item) => item.productId === productId && item.marketId === market.id) || null,
  }));
}

export async function getMarketPrices(marketId) {
  const { products, markets, reports: allReports } = await loadCatalog();
  const reports = latestApprovedByPair(allReports);
  return reports
    .filter((report) => report.marketId === marketId)
    .map((report) => ({
      report,
      product: products.find((product) => product.id === report.productId),
    }))
    .filter((entry) => entry.product?.active)
    .sort((left, right) => left.product.name.localeCompare(right.product.name));
}

export async function getRecentUpdates(limit = 5) {
  const { products, markets, reports: allReports } = await loadCatalog();
  return latestApprovedByPair(allReports)
    .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt) || compareReportRecency(left, right))
    .slice(0, Math.max(0, Math.min(limit, 10)))
    .map((report) => ({
      report,
      product: products.find((product) => product.id === report.productId),
      market: markets.find((market) => market.id === report.marketId),
    }))
    .filter((entry) => entry.product?.active && entry.market?.active);
}

// A compact homepage preview of the most recently published item's prices.
// Reuses the same approved-report selection and bounded cache as product pages.
export async function getHomePriceOverview() {
  const [latest] = await getRecentUpdates(1);
  if (!latest) return null;
  const comparison = await getProductComparison(latest.product.id);
  comparison.sort((left, right) => Number(!!right.report) - Number(!!left.report)
    || left.market.name.localeCompare(right.market.name));
  return { product: latest.product, markets: comparison.slice(0, 3), totalMarkets: comparison.length };
}
