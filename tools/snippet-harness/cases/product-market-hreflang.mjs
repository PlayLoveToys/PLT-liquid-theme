/**
 * _theme-hreflang on products published in one market only. product.metafields.plt.markets
 * lists the markets ("CA", "US"); alternates must not point to a domain where the product
 * is not published (it returns 404 there). With no usable value, only the market serving the page
 * (request.host) is emitted; an unknown host (theme preview) keeps both.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';

export default async function build({engine}) {
  const settings = storeSettings();
  const render = async (markets, host = 'playlovetoys.ca') => {
    const metafields = markets === undefined ? {} : {plt: {markets: {value: markets}}};
    const html = await engine.parseAndRender("{% render '_theme-hreflang', request: request, product: product %}", {
      settings,
      request: {page_type: 'product', host},
      product: {handle: 'kiiroo-lumen', metafields},
    });
    return Object.fromEntries(
      [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
    );
  };
  const path = 'products/kiiroo-lumen';
  const both = {
    'x-default': `https://playlovetoys.com/${path}`,
    'en-US': `https://playlovetoys.com/${path}`,
    'es-US': `https://playlovetoys.com/es/${path}`,
    'en-CA': `https://playlovetoys.ca/${path}`,
    'fr-CA': `https://playlovetoys.ca/fr/${path}`,
  };
  const caOnly = {
    'x-default': `https://playlovetoys.ca/${path}`,
    'en-CA': `https://playlovetoys.ca/${path}`,
    'fr-CA': `https://playlovetoys.ca/fr/${path}`,
  };
  const usOnly = {
    'x-default': `https://playlovetoys.com/${path}`,
    'en-US': `https://playlovetoys.com/${path}`,
    'es-US': `https://playlovetoys.com/es/${path}`,
  };

  // No usable value: only the market serving the page.
  assert.deepEqual(await render(undefined), caOnly);
  assert.deepEqual(await render([]), caOnly);
  assert.deepEqual(await render(['MX']), caOnly);
  assert.deepEqual(await render(undefined, 'playlovetoys.com'), usOnly);
  assert.deepEqual(await render([], 'playlovetoys.com'), usOnly);
  assert.deepEqual(await render(undefined, 'example.myshopify.com'), both);
  // A value wins over the host.
  assert.deepEqual(await render(['CA', 'US']), both);
  assert.deepEqual(await render(['CA', 'US'], 'playlovetoys.com'), both);
  assert.deepEqual(await render(['CA']), caOnly);
  assert.deepEqual(await render(['ca']), caOnly);
  assert.deepEqual(await render(['CA'], 'playlovetoys.com'), caOnly);
  assert.deepEqual(await render(['US'], 'playlovetoys.com'), usOnly);
  assert.deepEqual(await render('US'), usOnly);

  return '<section class="case"><h3>Product market hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
