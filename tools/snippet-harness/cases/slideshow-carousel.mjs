// WP-06 (C42): sections/slideshow.liquid on the DS Carousel (snippets/ds-carousel.liquid + assets/plt-carousel.js)
// with one DS Hero per slide (snippets/ds-hero.liquid), trimmed scope (no autoplay, no page indicator, no per-slide
// style overrides).
//
// Renders the real section (schema stripped) three times: three slides as the first section of the page (image +
// primary action; image + secondary action; no image, action without a link, rich-text heading with an entity),
// one slide (Hero without the carousel controls) and the editor preset (two blank slides) further down the page.
// Static checks: no slideshow-component, Dawn sheets, inline <style> or Dawn banner/slider classes; the carousel
// root has no autoplay interval; every slide is a `d-hero plt-hero` with an `h2`, a group role and "n of N" label;
// the first image is eager (fetchpriority high only on the first section) and the rest lazy; the region keeps the
// accessibility label; rich text is reduced to escaped plain text. Browser checks at 375 and 1440 px: slides take
// the full track width, Previous/Next have accessible names and Next brings slide 2 to the start of the track,
// copy over media is light (DS rule): body, heading and outline action are white (DS U2/U9, from pin P1/P9),
// and nothing overflows the page horizontally.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'slideshow-carousel';

const photo = (fill, label) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="800"><rect width="1600" height="800" fill="${fill}"/><text x="800" y="420" font-size="80" text-anchor="middle">${label}</text></svg>`,
  )}`;
const image = (fill, label, alt = '') => ({src: photo(fill, label), alt, width: 1600, height: 800, aspect_ratio: 2});

const slide = (settings) => ({
  type: 'slide',
  shopify_attributes: '',
  settings: {
    image: null,
    heading: '',
    subheading: '',
    button_label: '',
    link: '',
    button_style_secondary: false,
    ...settings,
  },
});

// id → [title, section.index, blocks]
const SECTIONS = {
  'ss-three': [
    'Three slides, first section of the page',
    1,
    [
      slide({
        image: image('#3a6ea5', 'Slide 1', 'Couple on a beach'),
        heading: 'Summer <em>collection</em>',
        subheading: 'New toys for the season',
        button_label: 'Shop now',
        link: '/collections/summer',
      }),
      slide({
        image: image('#a53a6e', 'Slide 2'),
        heading: 'Gift guide',
        subheading: 'Ideas for every budget',
        button_label: 'See gifts',
        link: '/collections/gifts',
        button_style_secondary: true,
      }),
      slide({
        heading: '<strong>Fast</strong> &amp; discreet shipping',
        subheading: 'Plain boxes, <a href="/pages/shipping">always</a>',
        button_label: 'No link',
      }),
    ],
  ],
  'ss-single': [
    'One slide: Hero without carousel controls',
    3,
    [slide({image: image('#6ea53a', 'Single'), heading: 'Only one', button_label: 'Go', link: '/'})],
  ],
  'ss-preset': [
    'Editor preset: two blank slides with the schema defaults',
    4,
    [
      slide({heading: 'Image slide', subheading: 'Tell your brand story through images', button_label: 'Button label'}),
      slide({heading: 'Image slide', subheading: 'Tell your brand story through images', button_label: 'Button label'}),
    ],
  ],
};

const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; --page-width: 160rem; }
  html { font-size: calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%); } }
  @media screen and (min-width: 1024px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%); } }
  @media screen and (min-width: 1216px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%); } }
  @media screen and (min-width: 1408px) { html { font-size: calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%); } }
</style>`;

const DAWN_SHEETS = /(?:section-image-banner|component-slider|component-slideshow)\.css/;
const DAWN_CLASSES =
  /class="[^"]*(?<![\w-])(?:slideshow[\w-]*|slider[\w-]*|banner[\w-]*|button|button--[\w-]+|content-container[\w-]*|gradient|color-[\w-]+|placeholder|h[0-6]|hxl|hxxl|inline-richtext|rte|page-width)(?=[\s"])/;

export default async ({engine}) => {
  engine.registerFilter('image_url', (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || '';
  });
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    const attrs = [`src="${url}"`, `alt="${String(opts.alt ?? '').replace(/"/g, '&quot;')}"`, 'width="1600"', 'height="800"'];
    if (opts.loading) attrs.push(`loading="${opts.loading}"`);
    if (opts.fetchpriority) attrs.push(`fetchpriority="${opts.fetchpriority}"`);
    if (opts.sizes) attrs.push(`sizes="${opts.sizes}"`);
    return `<img ${attrs.join(' ')}>`;
  });

  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'sections/slideshow.liquid'), 'utf8');
  assert.match(source, /render 'ds-carousel'/);
  assert.match(source, /render 'ds-hero'/);
  // R4: the Dawn sheet is retired from the theme, not merely unused by this section.
  assertRetiredAsset(root, 'component-slideshow.css');
  // R35: the Dawn slider sheet is retired too; the .slider--* nowrap parity comes from theme.css (styles/global.css).
  assertRetiredAsset(root, 'component-slider.css');
  // R25: Dawn's pause icon is retired. snippets/icon-accordion.liquid builds file names from the merchant's icon setting
  // (pause -> icon-pause.svg), so no section, block, snippet or template may offer or save that value.
  assertRetiredAsset(root, 'icon-pause.svg');
  for (const dir of ['sections', 'blocks', 'snippets', 'templates']) {
    for (const file of fs.readdirSync(path.join(root, dir), {recursive: true})) {
      if (!/\.(?:liquid|json)$/.test(file)) continue;
      assert.doesNotMatch(fs.readFileSync(path.join(root, dir, file), 'utf8'), /['"]pause['"]/, `${dir}/${file}`);
    }
  }
  const liquid = source.replace(/\{% schema %\}[\s\S]*/, '');

  const render = (id, index, blocks) =>
    engine.parseAndRender(liquid, {
      section: {id, index, blocks, settings: {accessibility_info: 'Slideshow about our brand'}},
      settings: {animations_reveal_on_scroll: false},
    });

  const html = {};
  for (const [id, [, index, blocks]] of Object.entries(SECTIONS)) {
    const out = await render(id, index, blocks);
    const n = blocks.length;
    assert.doesNotMatch(out, /slideshow-component/, `${id}: slideshow-component`);
    assert.doesNotMatch(out, DAWN_SHEETS, `${id}: Dawn sheet`);
    assert.doesNotMatch(out, /<style/, `${id}: inline style block`);
    assert.doesNotMatch(out, DAWN_CLASSES, `${id}: Dawn banner/slider class`);
    assert.equal((out.match(/class="d-hero plt-hero/g) ?? []).length, n, `${id}: heroes`);
    assert.equal((out.match(/<h2 class="theme-headline-lg">/g) ?? []).length, n, `${id}: h2 headings`);
    assert.doesNotMatch(out, /<h1/, `${id}: h1 in a slide`);
    if (n > 1) {
      assert.match(out, /<section\s+class="plt-carousel"\s+data-plt-carousel\s*>/, `${id}: carousel root without interval`);
      assert.doesNotMatch(out, /data-plt-carousel-interval/, `${id}: autoplay`);
      assert.match(out, /role="region"\s+aria-roledescription="Carousel"\s+aria-label="Slideshow about our brand"/, `${id}: region`);
      assert.match(out, /data-plt-carousel-prev\s+aria-label="Previous slide"/, `${id}: previous label`);
      assert.match(out, /data-plt-carousel-next\s+aria-label="Next slide"/, `${id}: next label`);
      assert.match(out, /data-plt-carousel-prev\s+aria-label="Previous slide"\s*><svg[^>]*aria-hidden="true"/, `${id}: previous icon`);
      assert.match(out, /data-plt-carousel-next\s+aria-label="Next slide"\s*><svg[^>]*aria-hidden="true"/, `${id}: next icon`);
      for (let i = 1; i <= n; i += 1) {
        assert.match(
          out,
          new RegExp(`id="Slide-${id}-${i}" role="group" aria-roledescription="Slide" aria-label="${i} of ${n}"`),
          `${id}: slide ${i} group`,
        );
      }
    } else {
      assert.doesNotMatch(out, /plt-carousel|role="region"|role="group"/, `${id}: carousel for one slide`);
    }
    const imgs = [...out.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    imgs.forEach((img, i) => {
      if (i === 0) {
        assert.doesNotMatch(img, /loading=/, `${id}: first image lazy`);
        assert.match(img, new RegExp(`fetchpriority="${index === 1 ? 'high' : 'auto'}"`), `${id}: first image priority`);
      } else {
        assert.match(img, /loading="lazy"/, `${id}: image ${i + 1} not lazy`);
        assert.doesNotMatch(img, /fetchpriority/, `${id}: image ${i + 1} priority`);
      }
      assert.match(img, /sizes="100vw"/, `${id}: image ${i + 1} sizes`);
    });
    html[id] = out;
  }

  const three = html['ss-three'];
  assert.match(three, /alt="Couple on a beach"/, 'image alt');
  assert.match(three, /alt="Gift guide"/, 'alt falls back to the heading');
  assert.match(three, /<h2 class="theme-headline-lg">Summer collection<\/h2>/, 'rich text heading as plain text');
  assert.match(three, /<h2 class="theme-headline-lg">Fast &amp; discreet shipping<\/h2>/, 'entity kept, not escaped twice');
  assert.match(three, /<div class="theme-body-lg">Plain boxes, always<\/div>/, 'rich text body as plain text');
  assert.match(three, /class="d-btn d-btn-primary[^"]*" href="\/collections\/summer">Shop now<\/a>/, 'primary action');
  assert.match(three, /class="d-btn d-btn-outline[^"]*" href="\/collections\/gifts">See gifts<\/a>/, 'secondary action');
  assert.doesNotMatch(three, /No link/, 'action without a link');
  assert.equal((three.match(/plt-hero--media/g) ?? []).length, 2, 'media presentation only with an image');
  assert.doesNotMatch(html['ss-preset'], /<img|plt-hero__actions/, 'preset: no media, no action without a link');

  const section = (id, title, body) =>
    `<div class="case"><h3>${title}</h3><section id="shopify-section-${id}" class="shopify-section section">${body}</section></div>`;

  return `${DAWN_ROOT}
    ${Object.entries(SECTIONS)
      .map(([id, [title]]) => section(id, title, html[id]))
      .join('\n')}`;
};

export async function verify({root}) {
  const out = fs.readFileSync(harnessOutPath(root, CASE), 'utf8');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const tab = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
      const errors = [];
      tab.on('pageerror', (error) => errors.push(error.message));
      await tab.setContent(out, {waitUntil: 'load'});
      const at = `${width}px`;

      for (const id of ['ss-three', 'ss-preset']) {
        const layout = await tab.evaluate((sectionId) => {
          const host = document.getElementById(`shopify-section-${sectionId}`);
          const track = host.querySelector('[data-plt-carousel-track]');
          const trackBox = track.getBoundingClientRect();
          const slides = [...track.children].map((el) => {
            const box = el.getBoundingClientRect();
            return {width: box.width, left: box.left - trackBox.left, hero: el.matches('.d-hero.plt-hero')};
          });
          const nav = [...host.querySelectorAll('[data-plt-carousel-nav] button')].map((b) => ({
            name: b.getAttribute('aria-label'),
            visible: b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== 'hidden',
          }));
          const media = host.querySelector('.plt-hero--media');
          const probe = document.createElement('span');
          probe.style.color = 'var(--plt-color-neutral)';
          document.body.append(probe);
          const neutral = getComputedStyle(probe).color;
          probe.remove();
          return {
            track: trackBox.width,
            slides,
            nav,
            neutral,
            mediaBody: media ? getComputedStyle(media.querySelector('.theme-body-lg')).color : null,
            mediaHeading: media ? getComputedStyle(media.querySelector('h2')).color : null,
            mediaOutline: (() => {
              const outline = host.querySelector('.plt-hero--media .d-btn-outline');
              return outline ? getComputedStyle(outline).color : null;
            })(),
          };
        }, id);
        assert.ok(layout.slides.length >= 2, `${at} ${id}: slides`);
        for (const [i, s] of layout.slides.entries()) {
          assert.ok(s.hero, `${at} ${id}: slide ${i + 1} is not a Hero`);
          assert.ok(Math.abs(s.width - layout.track) <= 1, `${at} ${id}: slide ${i + 1} is ${s.width}px in a ${layout.track}px track`);
        }
        assert.ok(Math.abs(layout.slides[0].left) <= 1, `${at} ${id}: first slide not at the start`);
        assert.deepEqual(
          layout.nav.map((b) => b.name),
          ['Previous slide', 'Next slide'],
          `${at} ${id}: nav names`,
        );
        assert.ok(layout.nav.every((b) => b.visible), `${at} ${id}: nav hidden`);
        if (id === 'ss-three') {
          // DS rules, not Dawn's: light copy over media (.plt-hero--media .plt-hero__content). Since U2/U9 the
          // heading and the outline action follow it instead of the element rules for h1–h4 and a (P9).
          assert.equal(layout.mediaBody, 'rgb(255, 255, 255)', `${at} ${id}: body over media`);
          assert.equal(layout.mediaHeading, 'rgb(255, 255, 255)', `${at} ${id}: heading over media`);
          assert.notEqual(layout.mediaHeading, layout.neutral, `${at} ${id}: heading over media keeps the neutral color`);
          assert.equal(layout.mediaOutline, 'rgb(255, 255, 255)', `${at} ${id}: outline action over media`);
        }

        await tab.click(`#shopify-section-${id} [data-plt-carousel-next]`);
        await tab.waitForFunction(
          (sectionId) => {
            const track = document.querySelector(`#shopify-section-${sectionId} [data-plt-carousel-track]`);
            const second = track.children[1];
            return Math.abs(second.getBoundingClientRect().left - track.getBoundingClientRect().left) <= 1;
          },
          id,
          {timeout: 5000},
        );
      }

      const single = await tab.evaluate(() => {
        const host = document.getElementById('shopify-section-ss-single');
        const hero = host.querySelector('.d-hero.plt-hero');
        return {
          carousel: Boolean(host.querySelector('.plt-carousel')),
          hero: hero ? hero.getBoundingClientRect().width : 0,
          host: host.getBoundingClientRect().width,
        };
      });
      assert.equal(single.carousel, false, `${at}: single slide inside a carousel`);
      assert.ok(Math.abs(single.hero - single.host) <= 1, `${at}: single Hero is ${single.hero}px of ${single.host}px`);

      const pageOverflow = await tab.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(pageOverflow, false, `${at}: horizontal page overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
