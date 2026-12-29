/**
 * _theme-hreflang reads its domains and locales from the theme setting "Alternate locales"
 * (settings.hreflang_alternates), not from the code: a store with other domains gets its own
 * alternates and nothing that names another store, and with the setting off or the map
 * empty the snippet prints nothing.
 */
import assert from 'node:assert/strict';

const MAP = [
  '# test store',
  'x-default|https://shop.example/',
  'en-GB|https://shop.example',
  'de-DE|https://shop.example.de',
  'fr-DE|https://shop.example.de/fr',
].join('\n');

export default async function build({engine}) {
  const render = async (vars, settings = {hreflang_enabled: true, hreflang_alternates: MAP}) => {
    const html = await engine.parseAndRender(
      "{% render '_theme-hreflang', request: request, product: product, collection: collection, page: page, template: template, metaobject: metaobject, current_page: current_page %}",
      {...vars, settings},
    );
    assert.doesNotMatch(html, /playlovetoys/);
    return {
      alternates: [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
      noindex: /noindex/.test(html),
    };
  };

  // Home: bare domains keep their slash, locale roots have none; line order is kept.
  assert.deepEqual((await render({request: {page_type: 'index', host: 'shop.example'}})).alternates, [
    ['x-default', 'https://shop.example/'],
    ['en-GB', 'https://shop.example/'],
    ['de-DE', 'https://shop.example.de/'],
    ['fr-DE', 'https://shop.example.de/fr'],
  ]);

  // Paginated collection.
  assert.deepEqual(
    (await render({request: {page_type: 'collection', host: 'shop.example'}, collection: {handle: 'tea'}, current_page: 2}))
      .alternates,
    [
      ['x-default', 'https://shop.example/collections/tea?page=2'],
      ['en-GB', 'https://shop.example/collections/tea?page=2'],
      ['de-DE', 'https://shop.example.de/collections/tea?page=2'],
      ['fr-DE', 'https://shop.example.de/fr/collections/tea?page=2'],
    ],
  );

  // Product published in DE only: GB is left out and x-default falls to the first DE locale.
  const deOnly = await render({
    request: {page_type: 'product', host: 'shop.example'},
    product: {handle: 'mug', metafields: {plt: {markets: {value: ['DE']}}}},
  });
  assert.deepEqual(deOnly.alternates, [
    ['x-default', 'https://shop.example.de/products/mug'],
    ['de-DE', 'https://shop.example.de/products/mug'],
    ['fr-DE', 'https://shop.example.de/fr/products/mug'],
  ]);

  // Product with no market list, served by the DE domain: only the DE market.
  const byHost = await render({request: {page_type: 'product', host: 'shop.example.de'}, product: {handle: 'mug'}});
  assert.deepEqual(byHost.alternates.map(([code]) => code), ['x-default', 'de-DE', 'fr-DE']);

  // A page scoped to a market the map does not have: nothing.
  assert.deepEqual(
    await render(
      {request: {page_type: 'page', host: 'shop.example'}, page: {handle: 'our-locations'}, template: {suffix: 'our-locations'}},
      {hreflang_enabled: true, hreflang_alternates: MAP, hreflang_market_templates: 'page.our-locations|CA'},
    ),
    {alternates: [], noindex: false},
  );

  // Setting off, or no map: nothing at all.
  const home = {request: {page_type: 'index', host: 'shop.example'}};
  assert.deepEqual(await render(home, {hreflang_enabled: false, hreflang_alternates: MAP}), {alternates: [], noindex: false});
  assert.deepEqual(await render(home, {hreflang_enabled: true, hreflang_alternates: ''}), {alternates: [], noindex: false});
  assert.deepEqual(await render(home, {}), {alternates: [], noindex: false});

  return '<section class="case"><h3>Market map hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
