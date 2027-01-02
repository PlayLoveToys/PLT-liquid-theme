/**
 * glossary-related-products: DS product cards only — no Dawn card-product snippet,
 * no component-card.css, no Dawn grid classes. Hides entirely when the product
 * list is empty and respects the products_to_show limit.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export default async function build({engine}) {
  engine.registerFilter('money', (cents) => `$${(Number(cents || 0) / 100).toFixed(2)}`);
  engine.registerFilter('image_url', (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || source.url || '';
  });
  engine.registerFilter('image_tag', (url, ...rest) => {
    const opts = Object.fromEntries(rest.filter(Array.isArray));
    return `<img src="${url}" alt="${opts.alt ?? ''}" loading="${opts.loading ?? 'lazy'}">`;
  });

  const source = fs
    .readFileSync(path.join(process.cwd(), 'sections', 'glossary-related-products.liquid'), 'utf8')
    .replace(/{%-?\s*schema\s*-?%}[\s\S]*?{%-?\s*endschema\s*-?%}/, '')
    .replace(/{%-?\s*style\s*-?%}[\s\S]*?{%-?\s*endstyle\s*-?%}/, '');

  const product = (n) => ({
    title: `Product ${n}`,
    url: `/products/product-${n}`,
    vendor: 'Play Love Toys',
    price: 1000 * n,
    price_min: 1000 * n,
    price_max: 1000 * n,
    price_varies: false,
    compare_at_price: null,
    available: true,
    featured_image: {src: `https://cdn.example.com/p${n}.jpg`, alt: `Product ${n}`},
  });
  const render = (products, settings = {}) =>
    engine.parseAndRender(source, {
      section: {
        id: 'glossary-products',
        settings: {
          products,
          title: 'Related products',
          products_to_show: 4,
          show_vendor: true,
          color_scheme: 'scheme-1',
          padding_top: 36,
          padding_bottom: 36,
          ...settings,
        },
      },
    });

  const products = Array.from({length: 6}, (_, i) => product(i + 1));
  const html = await render(products);

  assert.match(html, /plt-product-card/, 'renders DS product cards');
  assert.doesNotMatch(html, /component-card\.css/, 'no Dawn component CSS');
  assert.doesNotMatch(html, /contains-card|grid--\d-col|card-product/, 'no Dawn card/grid classes');
  const hrefs = [...html.matchAll(/href="(\/products\/[^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, [
    '/products/product-1',
    '/products/product-1',
    '/products/product-2',
    '/products/product-2',
    '/products/product-3',
    '/products/product-3',
    '/products/product-4',
    '/products/product-4',
  ], 'media + title links, capped at products_to_show (4 of 6)');
  assert.match(html, /Product 1/);
  assert.match(html, /\$10\.00/);
  assert.match(html, /Play Love Toys/, 'vendor shown when enabled');

  const noVendor = await render(products.slice(0, 1), {show_vendor: false});
  assert.doesNotMatch(noVendor, /Play Love Toys/);

  // Commercial states the card must keep showing (parity with the former card-product).
  const onSale = await render([{...product(1), compare_at_price: 1500}]);
  assert.match(onSale, /class="plt-product-card__compare-price" data-plt-price-compare>\$15\.00</, 'compare-at price on sale');
  assert.match(onSale, /class="d-badge d-badge-secondary theme-label-bold">Sale</, 'sale badge visible');

  const soldOut = await render([{...product(1), available: false}]);
  assert.match(soldOut, /class="d-badge theme-label-bold">Sold out</, 'sold-out badge');

  const varies = await render([{...product(1), price_varies: true, price_max: 3000}]);
  assert.match(varies, /From \$10\.00/, '"From" price when variants differ');

  const regular = await render(products.slice(0, 1));
  assert.doesNotMatch(regular, /plt-product-card__compare-price/);
  assert.doesNotMatch(regular, /d-badge/, 'no badge at regular price');
  // C80e: the card sits on its own base surface, so the price is the DS adapter, not the Dawn price sheet hooks.
  assert.doesNotMatch(html + onSale + soldOut, /class="[^"]*(?<![\w-])price(?:__|--)?(?=[\s"_-])/, 'no Dawn price hooks');

  assert.equal((await render([])).trim(), '', 'empty list renders nothing');
  assert.equal((await render(null)).trim(), '', 'blank list renders nothing');

  return `<section class="case"><h3>Glossary related products</h3>${html}</section>
    <section class="case"><h3>On sale / sold out / varying price</h3>${onSale}${soldOut}${varies}</section>`;
}
