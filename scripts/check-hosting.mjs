import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const base = 'http://127.0.0.1:5000';
const expected = await readFile('client/dist/index.html', 'utf8');
for (const route of ['/', '/products/rice-well-milled-1kg', '/basket', '/sign-in', '/admin/reports', '/missing-page']) {
  const response = await fetch(base + route);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), expected);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('cache-control'), 'no-cache');
}
const asset = expected.match(/src="([^"]+\.js)"/)[1];
const response = await fetch(base + asset);
assert.equal(response.status, 200);
assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
console.log('PASS: Hosting emulator SPA deep links, HTML cache policy, asset cache policy, and security headers. Nothing deployed.');
