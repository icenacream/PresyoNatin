import test from 'node:test';
import assert from 'node:assert/strict';
import { compareBasket } from '../../src/utils/basket.js';
const now = new Date('2026-11-28T04:00:00Z');
const report = { productId: 'rice', marketId: 'a', status: 'approved', quantity: 1, unit: 'package', priceCentavos: 5250, observedAt: '2026-11-26T04:00:00Z', publishedAt: '2026-11-27T04:00:00Z', sourceReportId: 'r' };
test('basket multiplies integer centavos and never totals missing prices', () => {
  const result = compareBasket([{ productId: 'rice', quantity: 3 }], ['b', 'a'], [report], now);
  assert.equal(result[0].total, 15750);
  assert.equal(result[1].total, null);
  assert.equal(result[1].complete, false);
});
test('stale, incompatible and empty baskets cannot be ranked complete', () => {
  for (const change of [{ observedAt: '2026-11-01T04:00:00Z' }, { unit: 'kg' }, { status: 'pending' }]) {
    assert.equal(compareBasket([{ productId: 'rice', quantity: 1 }], ['a'], [{ ...report, ...change }], now)[0].complete, false);
  }
  assert.equal(compareBasket([], ['a'], [report], now)[0].complete, false);
});
