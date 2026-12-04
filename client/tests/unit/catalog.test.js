import test from 'node:test';
import assert from 'node:assert/strict';
import { getHomePriceOverview, getProductComparison, getRecentUpdates, searchProducts } from '../../src/services/catalogService.js';
import { demoMarkets, demoPriceReports, demoProducts } from '../../src/fixtures/demoCatalog.js';
import { isStaleReport, latestApprovedByPair, reportAgeDays } from '../../src/utils/reportSelection.js';

test('public comparison excludes pending and rejected demo reports', async () => {
  const rows = await getProductComparison('rice-well-milled-1kg');
  assert.deepEqual(rows.map(({ report }) => report.priceCentavos), [5200, 5500, 5100]);
  const updates = await getRecentUpdates(10);
  assert.equal(updates.some(({ report }) => report.status !== 'approved'), false);
});

test('homepage preview uses one canonical item and latest approved market reports', async () => {
  const overview = await getHomePriceOverview();
  assert.ok(overview.product.active);
  assert.ok(overview.markets.length > 0 && overview.markets.length <= 3);
  assert.equal(overview.totalMarkets, demoMarkets.filter((market) => market.active).length);
  for (const { market, report } of overview.markets) {
    assert.ok(market.active);
    if (!report) continue;
    assert.equal(report.productId, overview.product.id);
    assert.equal(report.marketId, market.id);
    assert.equal(report.status, 'approved');
    const eligible = demoPriceReports.filter((item) => item.status === 'approved' && item.productId === report.productId && item.marketId === market.id);
    assert.ok(eligible.every((item) => item.observedAt <= report.observedAt));
  }
});

test('sample reports use valid canonical references and integer centavos', () => {
  const products = new Set(demoProducts.map((product) => product.id));
  const markets = new Set(demoMarkets.map((market) => market.id));
  for (const report of demoPriceReports) {
    assert.equal(products.has(report.productId), true, report.id);
    assert.equal(markets.has(report.marketId), true, report.id);
    assert.equal(Number.isSafeInteger(report.priceCentavos) && report.priceCentavos > 0, true, report.id);
  }
});

test('equal observation dates use publish time then stable report ID', () => {
  const base = { productId: 'a', marketId: 'b', status: 'approved', observedAt: '2026-11-20T00:00:00Z' };
  const reports = [
    { ...base, sourceReportId: 'a', publishedAt: '2026-11-21T00:00:00Z' },
    { ...base, sourceReportId: 'b', publishedAt: '2026-11-22T00:00:00Z' },
    { ...base, sourceReportId: 'c', publishedAt: '2026-11-22T00:00:00Z' },
    { ...base, sourceReportId: 'pending', publishedAt: '2026-11-23T00:00:00Z', status: 'pending' },
  ];
  assert.equal(latestApprovedByPair(reports)[0].sourceReportId, 'c');
});

test('product search filters and bounds pages', async () => {
  const filtered = await searchProducts({ query: 'bigas', marketId: 'demo-north' });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0].id, 'rice-well-milled-1kg');
  const lastPage = await searchProducts({ page: 100 });
  assert.equal(lastPage.page, 2);
  assert.equal(lastPage.items.length, 2);
  assert.equal(lastPage.hasMore, false);
});

test('stale threshold uses Manila calendar days', () => {
  const now = new Date('2026-11-28T04:00:00Z');
  assert.equal(reportAgeDays('2026-11-14T04:00:00Z', now), 14);
  assert.equal(isStaleReport({ observedAt: '2026-11-14T04:00:00Z' }, now), false);
  assert.equal(isStaleReport({ observedAt: '2026-11-13T04:00:00Z' }, now), true);
});
