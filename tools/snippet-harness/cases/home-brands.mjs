// The home Brands section rendered from templates/index.json (example brands when none are configured). Image files are stubbed (no store here): what is
// checked is that every configured brand produces a visible, linked logo card at mobile and desktop widths.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';
import {DAWN_ROOT, registerShopify} from './multicolumn-carousel.mjs';

const CASE = 'home-brands';

const readBrands = (root) => {
  const section = JSON.parse(
    fs.readFileSync(path.join(root, 'templates/index.json'), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''),
  ).sections.multicolumn;
  const configured = section.block_order.some((id) => section.blocks[id].settings.image && section.blocks[id].settings.link);
  if (configured) return section;
  // The theme's neutral templates configure no brands: fill the section's own blocks with example brands so the
  // rendering is still checked. A store branch with its own brands is checked with those.
  const blocks = Object.fromEntries(
    section.block_order.map((id, i) => [
      id,
      {
        ...section.blocks[id],
        settings: {
          ...section.blocks[id].settings,
          image: `shopify://shop_images/brand-${i + 1}.png`,
          link: `shopify://collections/brand-${i + 1}`,
        },
      },
    ]),
  );
  return {...section, blocks};
};

const logo = (name) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="80"><rect width="300" height="80" fill="#999"/></svg>`,
  )}#${name}`,
  aspect_ratio: 3.75,
});

export default async ({engine}) => {
  registerShopify(engine);
  const root = process.cwd();
  const data = readBrands(root);
  const blocks = data.block_order.map((id) => {
    const {settings} = data.blocks[id];
    return {
      shopify_attributes: '',
      settings: {...settings, image: settings.image ? logo(settings.image.split('/').pop()) : null},
    };
  });
  const source = fs.readFileSync(path.join(root, 'sections/multicolumn.liquid'), 'utf8').replace(/\{% schema %\}[\s\S]*/, '');
  const html = await engine.parseAndRender(source, {
    section: {id: CASE, blocks, settings: data.settings},
    settings: {color_schemes: {}},
  });
  return `${DAWN_ROOT}<section id="shopify-section-${CASE}">${html}</section>`;
};

export async function verify({root}) {
  const html = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const data = readBrands(root);
  const expected = data.block_order.map((id) => data.blocks[id].settings.link);
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      await page.setContent(html, {waitUntil: 'load'});
      const cards = await page.$$eval(`#shopify-section-${CASE} a:has(img)`, (links) =>
        links.map((a) => {
          const img = a.querySelector('img');
          const box = img.getBoundingClientRect();
          return {
            link: a.getAttribute('href'),
            visible: img.checkVisibility({opacityProperty: true, visibilityProperty: true}) &&
              box.width > 0 && box.height > 0 && box.left >= 0 && box.right <= window.innerWidth,
          };
        }),
      );
      assert.deepEqual(cards.map((c) => c.link), expected, `${width}px: brand cards`);
      assert.deepEqual(cards.filter((c) => !c.visible), [], `${width}px: hidden logos`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
