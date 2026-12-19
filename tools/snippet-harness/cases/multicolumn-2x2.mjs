// WP-06 (C44b): sections/multicolumn-2x2.liquid on the DS primitives of multicolumn (snippets/ds-multicolumn.liquid).
//
// Renders the real section (schema stripped) three ways: the only instance in the theme
// (templates/metaobject/html_pages.json, with the schema defaults it does not store), a 2x2 grid with an h1 heading
// and a mobile swipe. Static checks: no SliderComponent, Dawn sheets or classes, aria-disabled links or Shopify color
// scheme; heading_tag sets the tag and heading_size one of the five DS headline classes (h3 / h4 take the smallest);
// the schema keeps its setting ids and options. Browser checks: padding settings apply, the grid is 2x2 at 375 and
// 1440 px, the swipe scrolls on mobile and is a grid on desktop, and nothing overflows the page horizontally.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';
import {base, column, DAWN_CLASSES, DAWN_ROOT, DAWN_SHEETS, registerShopify} from './multicolumn-carousel.mjs';

const CASE = 'multicolumn-2x2';
const four = [1, 2, 3, 4].map((n) => column(n));
const SIZES = {
  h4: 'theme-headline-sm',
  h3: 'theme-headline-sm',
  h2: 'theme-headline-sm',
  h1: 'theme-headline-lg',
  h0: 'theme-headline-xl',
  hxl: 'theme-headline-2xl',
  hxxl: 'theme-headline-3xl',
};

export default async ({engine}) => {
  registerShopify(engine);
  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'sections/multicolumn-2x2.liquid'), 'utf8');
  const [liquid, schemaSource] = source.split('{% schema %}');
  const schema = JSON.parse(schemaSource.replace('{% endschema %}', ''));
  assert.match(liquid, /render 'ds-multicolumn', section: section, heading_tag: section\.settings\.heading_tag/);

  const option = (id) => schema.settings.find((s) => s.id === id).options.map((o) => o.value);
  assert.deepEqual(
    schema.settings.filter((s) => s.id).map((s) => s.id),
    ['title', 'heading_tag', 'heading_size', 'image_width', 'image_ratio', 'button_label', 'button_link', 'columns_desktop', 'column_alignment', 'background_style', 'columns_mobile', 'swipe_on_mobile', 'padding_top', 'padding_bottom'],
    'section setting ids (C80kc: color_scheme removed)',
  );
  assert.ok(!schema.settings.some((s) => s.id === 'color_scheme'), 'C80kc: no color_scheme setting');
  assert.deepEqual(
    schema.blocks[0].settings.map((s) => s.id),
    ['image_source', 'image', 'cloudinary_src', 'title', 'text', 'link_label', 'link'],
    'column setting ids',
  );
  assert.deepEqual(option('heading_size').sort(), Object.keys(SIZES).sort(), 'heading_size options');

  const template = JSON.parse(
    fs.readFileSync(path.join(root, 'templates/metaobject/html_pages.json'), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''),
  );
  const instance = Object.values(template.sections).find((s) => s.type === 'multicolumn-2x2');
  const defaults = Object.fromEntries(schema.settings.filter((s) => 'default' in s).map((s) => [s.id, s.default]));

  const SECTIONS = {
    'mc2-template': [
      'html_pages.json instance',
      {...defaults, ...instance.settings},
      instance.block_order.map((id) => ({...instance.blocks[id], shopify_attributes: `data-shopify-editor-block="${id}"`})),
    ],
    'mc2-grid': [
      '2x2 on every width, h1 heading, a column link missing',
      {...base, heading_tag: 'h1', heading_size: 'hxxl', columns_mobile: '2', columns_desktop: 2, padding_top: 40, padding_bottom: 20},
      [...four.slice(0, 3), column(4, {link: ''})],
    ],
    'mc2-swipe': [
      'Mobile swipe, two columns from 64rem',
      {...base, heading_tag: 'h3', heading_size: 'h4', swipe_on_mobile: true, columns_desktop: 2, button_label: 'See all', button_link: '/collections/all'},
      four,
    ],
  };
  const render = (id, settings, blocks) => engine.parseAndRender(liquid, {section: {id, settings, blocks}});

  const html = {};
  for (const [id, [, settings, blocks]] of Object.entries(SECTIONS)) {
    const out = await render(id, settings, blocks);
    assert.doesNotMatch(out, /slider-component|aria-disabled/, `${id}: Dawn slider or disabled link`);
    assert.doesNotMatch(out, DAWN_SHEETS, `${id}: Dawn sheet`);
    assert.doesNotMatch(out, DAWN_CLASSES, `${id}: Dawn class`);
    assert.doesNotMatch(out, /class="color-|\bgradient\b/, `${id}: no Shopify color scheme (EX-1)`);
    assert.equal((out.match(/<div class="plt-prose">/g) ?? []).length, blocks.length, `${id}: column text in plt-prose`);
    for (const b of blocks) assert.ok(out.includes(b.shopify_attributes), `${id}: ${b.shopify_attributes}`);
    html[id] = out;
  }

  assert.match(html['mc2-template'], /<h2 class="theme-headline-lg m-0">\s*Multicolumn\s*<\/h2>/, 'template heading');
  assert.match(html['mc2-template'], /grid-cols-1 lg:grid-cols-3" role="list"/, 'template columns');
  assert.doesNotMatch(html['mc2-template'], /d-btn/, 'template button has no link');
  assert.match(html['mc2-grid'], /<h1 class="theme-headline-3xl m-0">[\s\S]*?<\/h1>/, 'heading_tag h1');
  assert.equal((html['mc2-grid'].match(/>Learn more<\/a>/g) ?? []).length, 3, 'column button without a link not rendered');
  assert.match(html['mc2-swipe'], /class="plt-carousel plt-carousel--grid-lg"\s+style="--plt-carousel-columns: 2;"/, 'DS Carousel');
  assert.match(html['mc2-swipe'], /<a class="d-btn d-btn-primary" href="\/collections\/all">See all<\/a>/, 'section button');

  for (const tag of option('heading_tag')) {
    for (const [size, cls] of Object.entries(SIZES)) {
      const out = await render('mc2-size', {...base, heading_tag: tag, heading_size: size}, [column(1)]);
      assert.match(out, new RegExp(`<${tag} class="${cls} m-0">[\\s\\S]*?</${tag}>`), `${tag} ${size} → ${cls}`);
    }
  }

  return `${DAWN_ROOT}${Object.entries(SECTIONS)
    .map(
      ([id, [title]]) =>
        `<div class="case"><p>${title}</p><section id="shopify-section-${id}" class="shopify-section section">${html[id]}</section></div>`,
    )
    .join('\n')}`;
};

export async function verify({root}) {
  const out = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const at = `${width}px`;
      const tab = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
      const errors = [];
      tab.on('pageerror', (error) => errors.push(error.message));
      await tab.setContent(out, {waitUntil: 'load'});

      const got = await tab.evaluate(() => {
        const perRow = (selector) => {
          const tops = [...document.querySelector(selector).children].map((el) => Math.round(el.getBoundingClientRect().top));
          return tops.filter((t) => t === tops[0]).length;
        };
        const box = getComputedStyle(document.querySelector('#shopify-section-mc2-grid .plt-container'));
        const track = document.querySelector('#shopify-section-mc2-swipe [data-plt-carousel-track]');
        return {
          template: perRow('#shopify-section-mc2-template ul'),
          grid: perRow('#shopify-section-mc2-grid ul'),
          padding: [box.paddingTop, box.paddingBottom],
          swipeDisplay: getComputedStyle(track).display,
          swipeScrolls: track.scrollWidth > track.clientWidth + 1,
          swipePerRow: perRow('#shopify-section-mc2-swipe [data-plt-carousel-track]'),
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      });
      const mobile = width < 1024;
      assert.equal(got.template, mobile ? 1 : 3, `${at}: template columns`);
      assert.equal(got.grid, 2, `${at}: 2x2 grid`);
      assert.deepEqual(got.padding, mobile ? ['30px', '15px'] : ['40px', '20px'], `${at}: section padding`);
      assert.equal(got.swipeScrolls, mobile, `${at}: swipe scroll`);
      if (!mobile) {
        assert.equal(got.swipeDisplay, 'grid', `${at}: swipe is a grid on desktop`);
        assert.equal(got.swipePerRow, 2, `${at}: swipe columns on desktop`);
      }
      assert.equal(got.overflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
