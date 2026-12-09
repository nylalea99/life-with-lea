// Mirrors the parts of src/content/shop/*.md frontmatter that functions/api/*.js
// need at request time (Pages Functions can't import Astro content collections).
// Runs as part of `npm run build`, so it never drifts from the shop content.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const contentDir = fileURLToPath(new URL('../src/content/shop/', import.meta.url));
const outDir = fileURLToPath(new URL('../functions/_data/', import.meta.url));
mkdirSync(outDir, { recursive: true });

function extractField(frontmatter, key) {
  const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  if (!match) return undefined;
  return match[1].trim().replace(/^["']|["']$/g, '');
}

const files = readdirSync(contentDir).filter(f => f.endsWith('.md') || f.endsWith('.mdx'));

const products = {};
for (const file of files) {
  const raw = readFileSync(`${contentDir}${file}`, 'utf-8');
  const frontmatterMatch = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) continue;

  const frontmatter = frontmatterMatch[1];
  const slug = basename(file, extname(file));
  const type = extractField(frontmatter, 'type');

  products[slug] = {
    type,
    stripePriceId: extractField(frontmatter, 'stripePriceId'),
    downloadUrl: extractField(frontmatter, 'downloadUrl'),
  };
}

writeFileSync(`${outDir}shop-products.json`, JSON.stringify(products, null, 2));
console.log(`[generate-shop-data] wrote ${Object.keys(products).length} product(s) to functions/_data/shop-products.json`);
