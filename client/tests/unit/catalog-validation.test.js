import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCatalogRecord } from '../../src/utils/catalogValidation.js';

test('catalog validation rejects invalid package quantities and oversized keyword input', () => {
  const product = { name: 'Oil', category: 'Pantry', variety: 'Palm', brand: '', packageQuantity: '1', packageUnit: 'L', keywords: 'oil', active: true };
  assert.deepEqual(validateCatalogRecord('products', product), {});
  for (const packageQuantity of ['', '-1', '0', 'NaN', '100001']) assert.ok(validateCatalogRecord('products', { ...product, packageQuantity }).packageQuantity);
  assert.ok(validateCatalogRecord('products', { ...product, packageUnit: 'incompatible' }).packageUnit);
  assert.ok(validateCatalogRecord('products', { ...product, keywords: Array(11).fill('word').join(',') }).keywords);
  assert.ok(validateCatalogRecord('products', { ...product, keywords: 'x'.repeat(101) }).keywords);
});

test('market validation requires canonical location and limits descriptions', () => {
  const market = { name: 'Market', region: 'NCR', province: 'Metro Manila', cityMunicipality: 'Manila', description: '' };
  assert.deepEqual(validateCatalogRecord('markets', market), {});
  assert.ok(validateCatalogRecord('markets', { ...market, cityMunicipality: ' ' }).cityMunicipality);
  assert.ok(validateCatalogRecord('markets', { ...market, description: 'x'.repeat(501) }).description);
});
