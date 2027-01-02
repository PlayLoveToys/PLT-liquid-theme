#!/usr/bin/env node
/**
 * A Shopify theme sync can drop image references from templates/index.json (commit 1cad12c): the brand
 * logos, the motto logo and the "Our Values" icons. Every brand block needs a logo and a link; the original brands keep
 * their logo, collection and relative order. Brands added in the theme editor are allowed.
 *
 * Which brands a store expects is store data: it is read from tooling/store-checks/home-images.json on the
 * store's own branch (store/<name>). Without that file (neutral branches such as dev-ai and main) there is
 * nothing to check and the script says so.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';

const expectationsUrl = new URL('../tooling/store-checks/home-images.json', import.meta.url);
if (!fs.existsSync(expectationsUrl)) {
  console.log('check:home-images: no tooling/store-checks/home-images.json on this branch, nothing to check');
  process.exit(0);
}
const BRANDS = JSON.parse(fs.readFileSync(expectationsUrl, 'utf8')).brands.map(({image, link}) => `${image} ${link}`);

const template = JSON.parse(
  fs.readFileSync(new URL('../templates/index.json', import.meta.url), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''),
);
const section = template.sections.multicolumn;
assert.ok(section && !section.disabled && template.order.includes('multicolumn'), 'home Brands section is missing or disabled');

const cards = section.block_order
  .map((id) => section.blocks[id])
  .filter((block) => !block.disabled)
  .map(({settings}) => {
    assert.ok(settings.image, `brand card without logo: ${settings.link}`);
    assert.ok(settings.link, `brand card without link: ${settings.image}`);
    return `${settings.image} ${settings.link}`;
  });

assert.deepEqual(cards.filter((card) => BRANDS.includes(card)), BRANDS, 'original brands, logos or order changed');
assert.ok(template.sections.a_logo_motto_47YBzW?.settings.logo, 'motto section without logo');
const values = template.sections.multicolumn2;
for (const id of values.block_order) {
  assert.ok(values.blocks[id].settings.image, `"Our Values" card without icon: ${id}`);
}
console.log(`check:home-images OK (${cards.length} brand cards, motto logo, ${values.block_order.length} value icons)`);
