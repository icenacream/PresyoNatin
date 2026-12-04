import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('client/dist');
const files = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(fullPath);
    else files.push(fullPath);
  }
}

await walk(root);
const failures = [];
const allowedAsset = /^assets\/[A-Za-z0-9_-]+\.(?:js|css|svg|png|webp|avif|woff2?)$/;
const brandAssets = new Set(['presyonatin-logo.svg', 'presyonatin-logo-white.svg', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png']);
const forbiddenContent = [
  ['private key', /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|["']private_key["']\s*:/],
  ['internal document', /AGENTS\.md|PROJECT_PLAN\.md|PROGRESS\.md|PROMPT_SYSTEM\.md/],
  ['demo fixture', /Sample North Market|demo-north/],
  ['development logo specimen', /Brand logo specimen|simple-icons:nasa/],
];
for (const fullPath of files) {
  const relative = path.relative(root, fullPath).replaceAll('\\', '/');
  if (relative !== 'index.html' && !allowedAsset.test(relative) && !brandAssets.has(relative)) failures.push(`${relative}: unexpected public file`);
  const contents = await readFile(fullPath, 'utf8');
  for (const [label, pattern] of forbiddenContent) {
    if (pattern.test(contents)) failures.push(`${relative}: ${label} marker`);
  }
}
if (!files.some((file) => path.relative(root, file) === 'index.html')) failures.push('index.html: missing');
if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exitCode = 1;
} else console.log(`PASS: ${files.length} intended build files; no identified private key, internal document, demo fixture, or development specimen markers.`);
