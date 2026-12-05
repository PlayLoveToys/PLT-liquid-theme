// Fixtures for snippets/article-card.liquid → DS EditorialCard markup
// (d-card / theme-bordered / theme-elevated / plt-media-card / plt-editorial-card),
// rendered next to snippets/card-product.liquid so both card types can be compared.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DS_SHELL = 'd-card bg-base-100 theme-bordered theme-elevated plt-media-card plt-editorial-card';

const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`;
const IMG = 'https://cdn.shopify.com/s/files/1/0533/2089/files/placeholder-images-image_large.png';

export default async ({engine}) => {
  engine.registerFilter('image_url', (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || source.url || '';
  });
  engine.registerFilter('money', money);
  engine.registerFilter('money_with_currency', (cents) => `${money(cents)} USD`);
  engine.registerFilter('time_tag', (value) => `<time datetime="${value}">Nov 12, 2026</time>`);
  engine.registerFilter('truncate', (value, length = 50) => {
    const text = String(value ?? '');
    return text.length > length ? `${text.slice(0, length)}…` : text;
  });
  engine.registerFilter('truncatewords', (value, count = 50) => {
    const words = String(value ?? '')
      .split(/\s+/)
      .filter(Boolean);
    return words.length > count ? `${words.slice(0, count).join(' ')}…` : words.join(' ');
  });
  engine.registerFilter('strip_html', (value) =>
    String(value ?? '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );

  const article = {
    id: 42,
    title: 'How we pick materials for intimate toys',
    url: '/blogs/news/how-we-pick-materials',
    author: 'Play Love Toys',
    published_at: '2026-11-12',
    excerpt: 'A short look at body-safe materials and why we care about certifications.',
    content: '',
    comments_count: 3,
    blog: {title: 'News', url: '/blogs/news'},
    image: {src: {src: IMG, width: 1200, alt: 'Article cover'}, width: 1200, height: 800, aspect_ratio: 1.5},
  };
  const longArticle = {
    ...article,
    id: 43,
    title: 'A much longer article title that wraps onto several lines inside the card',
    excerpt: '',
    content: '<p>' + 'Body copy used as excerpt fallback when the article has no excerpt. '.repeat(8) + '</p>',
    comments_count: 0,
  };
  const noImage = {...article, id: 44, image: null, title: 'Article without cover image'};

  const product = {
    id: 1001,
    title: 'Cheesecake vibrator',
    url: '/products/cheesecake',
    vendor: 'Play Love Toys',
    available: true,
    price: 2499,
    price_min: 2499,
    price_max: 2499,
    compare_at_price: null,
    price_varies: false,
    compare_at_price_varies: false,
    quantity_price_breaks_configured: false,
    featured_media: {
      alt: 'Product photo',
      src: 'https://cdn.shopify.com/s/files/1/0533/2089/files/placeholder-images-product-1_large.png',
      width: 600,
      height: 600,
    },
    selected_or_first_available_variant: {price: 2499, compare_at_price: null, available: true},
    metafields: {reviews: {rating: {value: null}, rating_count: 0}},
  };

  const data = {
    settings: {badge_position: 'bottom left', page_width: 1200, currency_code_enabled: false},
    blog: {comments_enabled: true, title: 'News'},
    section: {id: 'harness-article-card'},
    article,
    longArticle,
    noImage,
    product,
  };
  const render = (tpl) => engine.parseAndRender(tpl, data);

  const featured = (a) =>
    render(`{% render 'article-card', blog: blog, article: ${a}, media_aspect_ratio: 1.66,
      show_image: true, show_date: true, show_author: false, show_excerpt: true %}`);

  const cards = {
    featured: await featured('article'),
    long: await featured('longArticle'),
    noImage: await featured('noImage'),
    search: await render(`{% render 'article-card', article: article, show_image: true,
      show_date: true, show_author: true, show_badge: true, media_aspect_ratio: 1 %}`),
  };
  const productCard = await render(`{% render 'card-product', card_product: product, show_vendor: true %}`);

  for (const [name, html] of Object.entries(cards)) {
    assert.ok(html.includes(`class="${DS_SHELL}"`), `${name}: DS EditorialCard shell`);
    assert.doesNotMatch(html, /\bcard__(?:inner|content|information|heading|badge)\b/, `${name}: no Dawn card shell`);
    assert.doesNotMatch(html, /\bstyle="/, `${name}: no inline styles`);
    assert.match(html, /class="d-btn d-btn-ghost theme-label-bold"/, `${name}: DS action`);
  }
  assert.match(cards.featured, /<img\b[^>]*srcset=/);
  assert.match(cards.search, /class="d-badge theme-label-bold">Blog</);
  assert.doesNotMatch(cards.noImage, /plt-media-card__media/);
  assert.match(cards.long, /Body copy used as excerpt fallback/);

  // Dawn component CSS that featured-blog / main-blog / main-collection still link (unlayered).
  const dawnCss = ['component-card.css', 'component-article-card.css', 'section-featured-blog.css']
    .map((f) => fs.readFileSync(path.join(root, 'assets', f), 'utf8'))
    .join('\n');

  const li = (html) => `<li class="blog__post grid__item article" style="list-style:none">${html}</li>`;
  const grid = (items) =>
    `<ul class="grid grid-cols-2 gap-4 sm:grid-cols-3 p-0 m-0" style="max-width:72rem">${items.map(li).join('')}</ul>`;

  return `
    <style data-source="dawn-component-css">${dawnCss}</style>
    <section class="case"><h3>Collection page: product card + featured-blog article cards</h3>
      ${grid([productCard, cards.featured, cards.long, cards.noImage])}</section>
    <section class="case"><h3>Search result (badge)</h3>
      <div class="row"><div style="width:18rem">${cards.search}</div></div></section>`;
};
