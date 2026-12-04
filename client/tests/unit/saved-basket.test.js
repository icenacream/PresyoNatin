import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBasketDraft, decodeSavedBasket } from '../../src/utils/savedBasket.js';

test('saved basket validation bounds quantities, IDs, distinct items and market selection', () => {
  const valid = { items: [{ productId: 'rice', quantity: 2 }], marketIds: ['market'] };
  assert.doesNotThrow(() => validateBasketDraft(valid));
  for (const items of [[{ productId: 'rice', quantity: 0 }], [{ productId: 'rice', quantity: 100 }], [{ productId: 'rice', quantity: 1.5 }], [{ productId: '../private', quantity: 1 }], [{ quantity: 1 }], [valid.items[0], valid.items[0]], Array.from({ length: 21 }, (_, index) => ({ productId: `p${index}`, quantity: 1 }))]) assert.throws(() => validateBasketDraft({ ...valid, items }));
  assert.throws(() => validateBasketDraft({ ...valid, marketIds: ['market', 'market'] }));
  assert.throws(() => validateBasketDraft({ ...valid, marketIds: Array.from({ length: 11 }, (_, index) => `m${index}`) }));
});

test('loaded baskets preserve unavailable canonical IDs rather than silently dropping items', () => {
  const saved = decodeSavedBasket({ items: { retired: 2 }, preferredMarketIds: ['closed-market'], revision: 3 });
  assert.deepEqual(saved, { items: [{ productId: 'retired', quantity: 2 }], marketIds: ['closed-market'], revision: 3 });
  assert.throws(() => decodeSavedBasket({ items: { rice: '2' }, preferredMarketIds: [], revision: 1 }));
});
