#!/usr/bin/env node
/**
 * A Shopify theme sync can drop image references from templates/index.json (commit 1cad12c): the brand
 * logos, the motto logo and the "Our Values" icons. Every brand block needs a logo and a link; the original brands keep
 * their logo, collection and relative order. Brands added in the theme editor are allowed.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';

const BRANDS = [
  ['kiiroo.webp', 'kiiroo-sex-toys-for-men-strokers'],
  ['Womanizer_logo.png', 'womanizer'],
  ['dorcel.webp', 'dorcel'],
  ['satisfyer_b3a89b80-25b3-4ec5-8a57-a3b1ca9b27e1.webp', 'satisfyer'],
  ['b-vibe-Photoroom_1.webp', 'b-vibe'],
  ['love-to-love.webp', 'sex-toys-love-to-love-toys'],
  ['tenga_logo_9b39df2f-48d0-4861-9228-aa7b025da25b.png', 'tenga'],
  ['jo-lubricants.avif', 'jo-lubricants'],
  ['je-joue_d4c59e83-0441-490c-8cc3-e4cdf3fb1d4b.webp', 'je-joue-sex-toys-collection'],
  ['emojibator.avif', 'emojibator'],
  ['LELO_Logo.png', 'shop-by-brand-lelo'],
  ['We-Vibe_logo_2018.png', 'we-vibe'],
  ['lovense-logo.webp', 'shop-by-brand-lovense'],
].map(([file, handle]) => `shopify://shop_images/${file} shopify://collections/${handle}`);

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
