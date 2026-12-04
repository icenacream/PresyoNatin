import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const iconDirectory = resolve(projectRoot, 'client/src/assets/icons');

const requestedBrands = {
  NASA: 'nasa',
  SpaceX: 'spacex',
  Uber: 'uber',
  Visa: 'visa',
  Grab: 'grab',
  Bose: 'bose',
  Discover: 'discover',
  DJI: 'dji',
  Nikon: 'nikon',
  Craftsman: 'craftsman',
  Sony: 'sony',
};

function loadCollection(packageName) {
  const path = resolve(projectRoot, 'node_modules', '@iconify-json', packageName, 'icons.json');
  return JSON.parse(readFileSync(path, 'utf8'));
}

function selectIcon(collection, name) {
  const data = collection.icons[name];
  if (!data) return null;
  return {
    body: data.body,
    width: data.width || collection.width,
    height: data.height || collection.height,
  };
}

const simpleIcons = loadCollection('simple-icons');
const lucide = loadCollection('lucide');
const brands = Object.entries(requestedBrands).map(([label, name]) => ({
  label,
  identifier: `${simpleIcons.prefix}:${name}`,
  icon: selectIcon(simpleIcons, name),
}));
const controls = {
  menu: selectIcon(lucide, 'menu'),
  close: selectIcon(lucide, 'x'),
};

if (Object.values(controls).some((icon) => !icon)) {
  throw new Error('Required Lucide control icon is missing.');
}

mkdirSync(iconDirectory, { recursive: true });
writeFileSync(
  resolve(iconDirectory, 'brandIcons.js'),
  `// Generated from the installed @iconify-json/simple-icons collection.\nexport const brandIcons = ${JSON.stringify(brands, null, 2)};\n`,
);
writeFileSync(
  resolve(iconDirectory, 'controlIcons.js'),
  `// Generated from the installed @iconify-json/lucide collection.\nexport const controlIcons = ${JSON.stringify(controls, null, 2)};\n`,
);

for (const brand of brands) {
  console.log(`${brand.label}: ${brand.icon ? brand.identifier : 'unavailable'}`);
}
