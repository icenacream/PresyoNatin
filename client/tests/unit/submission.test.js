import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePriceCentavos, validateSubmission } from '../../src/utils/submissionValidation.js';

test('peso input stays exact and rejects invalid or out-of-range values', () => {
  for (const [input, expected] of [['0.01', 1], ['52.50', 5250], ['1.1', 110], ['100000.00', 10000000]]) assert.equal(parsePriceCentavos(input), expected);
  for (const input of ['0', '-1', '1.001', '1e3', '100000.01', '', 'NaN', '1,000', null]) assert.throws(() => parsePriceCentavos(input));
});

test('submission validation associates failures with fields and prevents future observations', () => {
  const now = new Date('2026-11-29T10:00:00Z');
  const valid = { productId: 'rice', marketId: 'market', price: '52.50', observedAt: '2026-11-29T09:00:00Z', notes: '' };
  assert.deepEqual(validateSubmission(valid, now), {});
  const errors = validateSubmission({ productId: '', marketId: '', price: '0', observedAt: '2026-11-30T09:00:00Z', notes: 'x'.repeat(301) }, now);
  assert.deepEqual(Object.keys(errors), ['productId', 'marketId', 'price', 'observedAt', 'notes']);
  assert.ok(validateSubmission({ ...valid, observedAt: 'invalid' }, now).observedAt);
});
