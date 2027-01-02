// WP-05 (C33a, 2026-12-20): sections/featured-blog.liquid on the DS Carousel (plt-carousel--grid-lg)
// instead of Dawn SliderComponent / component-slider.css.
//
// Renders the real featured-blog section (schema stripped) twice: with articles (3-col desktop) and the
// onboarding placeholder (no blog). Static checks: no <slider-component>, no component-slider.css, the DS
// Carousel with plt-carousel--grid-lg and the translated nav labels; slides carry Slide-<id>-<n> ids.
// Browser checks at 375 and 1440 px: below 64rem the track scrolls on one row with visible nav; from 64rem
// it is a grid of columns_desktop columns; nothing overflows horizontally.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'featured-blog-slider';

const photo = (fill, label) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="${fill}"/><text x="300" y="210" font-size="48" text-anchor="middle">${label}</text></svg>`,
  )}`;

const article = (i) => ({
  id: 100 + i,
  title: `Blog post ${i}`,
  url: `/blogs/news/post-${i}`,
  author: 'Play Love Toys',
  published_at: '2026-12-01',
  excerpt: `<p>Excerpt ${i}</p>`,
  content: '',
  comments_count: 0,
  blog: {title: 'News', url: '/blogs/news'},
  image: {src: photo('#c4b5a0', `Post ${i}`), alt: `Post ${i}`},
});

const blog = (n) => ({
  title: 'News',
  url: '/blogs/news',
  articles_count: n,
  articles: Array.from({length: n}, (_, i) => article(i + 1)),
});

const baseSettings = {
  blog: blog(4),
  post_limit: 4,
  heading: 'Latest news',
  heading_size: 'h1',
  columns_desktop: 3,
  show_view_all: true,
  show_image: true,
  show_date: true,
  show_author: false,
  color_scheme: 'scheme-1',
  padding_top: 36,
  padding_bottom: 36,
};

export default async ({engine}) => {
  engine.registerFilter('image_url', (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || source.url || '';
  });
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    return `<img src="${url}" alt="${opts.alt ?? ''}" loading="lazy">`;
  });
  engine.registerFilter('date', () => 'December 1, 2026');
  engine.registerFilter('t', (key) => key);
  engine.registerFilter('escape', (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;'),
  );
  engine.registerFilter('stylesheet_tag', (url) => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('inline_asset_content', () => '');
  engine.registerTag('style', {
    parse(_token, remaining) {
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remaining);
      stream
        .on('tag:endstyle', () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error('style: missing endstyle');
        });
      stream.start();
    },
    *render(ctx, emitter) {
      emitter.write('<style>');
      yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
      emitter.write('</style>');
    },
  });
  engine.registerTag('endstyle', {parse() {}, *render() {}});

  const root = process.cwd();
  const source = fs.readFileSync(path.join(root, 'sections/featured-blog.liquid'), 'utf8');
  const sourceCode = source.replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, '');
  assert.doesNotMatch(sourceCode, /<slider-component/, 'source still has slider-component');
  assert.doesNotMatch(sourceCode, /component-slider\.css/, 'source still loads component-slider.css');
  assert.match(source, /render 'ds-carousel'/);
  // Shopify Liquid keeps a backslash inside a string literal (liquidjs drops it), so `w-4\/5` reaches the page as a
  // class no Tailwind rule matches: the mobile slides lost their width (2026-12-20 regression).
  assert.doesNotMatch(source, /'[^'\n]*\\\/[^'\n]*'/, 'featured-blog: backslash-escaped slash in a Liquid string');
  const liquid = source.replace(/\{% schema %\}[\s\S]*/, '');

  const render = (id, settings) =>
    engine.parseAndRender(liquid, {
      section: {id, settings: {...baseSettings, ...settings}},
      settings: {animations_reveal_on_scroll: false, blog_card_style: 'standard', color_schemes: {'scheme-1': {settings: {}}}},
    });

  const html = {};
  html['fb-posts'] = await render('fb-posts', {});
  assert.doesNotMatch(html['fb-posts'], /<slider-component|slider-buttons|slider-counter/, 'fb-posts: no Dawn SliderComponent');
  assert.doesNotMatch(html['fb-posts'], /component-slider\.css/, 'fb-posts: no component-slider.css');
  assert.match(html['fb-posts'], /<section\s+class="plt-carousel plt-carousel--grid-lg"\s+style="--plt-carousel-columns: 3;"\s+data-plt-carousel\s*>/, 'fb-posts: DS grid-lg carousel');
  assert.equal((html['fb-posts'].match(/<li id="Slide-fb-posts-\d+" class="[^"]*">/g) ?? []).length, 4, 'fb-posts: 4 slides');
  assert.match(html['fb-posts'], /data-plt-carousel-prev/, 'fb-posts: prev button');
  assert.match(html['fb-posts'], /data-plt-carousel-next/, 'fb-posts: next button');

  html['fb-placeholder'] = await render('fb-placeholder', {blog: null, post_limit: 3});
  assert.match(html['fb-placeholder'], /<section\s+class="plt-carousel plt-carousel--grid-lg"/, 'fb-placeholder: carousel');
  assert.equal((html['fb-placeholder'].match(/<li id="Slide-fb-placeholder-\d+" class="[^"]*">/g) ?? []).length, 3, 'fb-placeholder: 3 placeholder slides');

  const section = (id, title, body) =>
    `<div class="case"><h3>${title}</h3><section id="shopify-section-${id}" class="shopify-section section">${body}</section></div>`;

  return `${Object.entries(html).map(([id, out]) => section(id, id, out)).join('\n')}`;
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

      const result = await tab.evaluate(() => {
        const host = document.getElementById('shopify-section-fb-posts');
        const track = host.querySelector('[data-plt-carousel-track]');
        const nav = host.querySelector('[data-plt-carousel-nav]');
        const slides = [...track.children];
        const tops = slides.map((li) => Math.round(li.getBoundingClientRect().top));
        const cols = new Set(slides.map((li) => Math.round(li.getBoundingClientRect().left))).size;
        return {
          rows: new Set(tops).size,
          cols,
          scrolls: track.scrollWidth > track.clientWidth + 1,
          navVisible: nav && getComputedStyle(nav).display !== 'none',
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      });

      assert.ok(width < 1024 ? result.navVisible : true, `${at}: nav hidden below 64rem`);
      if (width < 1024) {
        assert.equal(result.rows, 1, `${at}: carousel wraps rows`);
        assert.ok(result.scrolls, `${at}: track does not scroll below 64rem`);
      } else {
        assert.equal(result.cols, 3, `${at}: expected 3 columns from 64rem, got ${result.cols}`);
      }
      assert.equal(result.overflow, false, `${at}: horizontal overflow`);
      assert.deepEqual(errors, [], `${at}: page errors`);
      await tab.close();
    }
  } finally {
    await browser.close();
  }
}
