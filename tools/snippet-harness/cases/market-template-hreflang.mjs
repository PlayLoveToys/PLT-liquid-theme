/**
 * _theme-hreflang takes one-market templates and language pairs from theme settings
 * (hreflang_market_templates, hreflang_language_pairs), not from the code: another store
 * names its own templates, paths and handle prefixes, and a metaobject type in neither list
 * gets no alternates.
 */
import assert from 'node:assert/strict';

const settings = {
  hreflang_enabled: true,
  hreflang_alternates: [
    'x-default|https://shop.example',
    'en-GB|https://shop.example',
    'de-DE|https://shop.example.de',
    'fr-DE|https://shop.example.de/fr',
  ].join('\n'),
  hreflang_market_templates: ['page.stores-de|DE', 'metaobject.store|DE|/pages/stores/'].join('\n'),
  hreflang_language_pairs: 'metaobject.guide|/guides/|en-GB=gb-|de-DE=de-',
};

export default async function build({engine}) {
  const render = async (vars, extra = {}) => {
    const html = await engine.parseAndRender(
      "{% render '_theme-hreflang', request: request, page: page, template: template, metaobject: metaobject, metaobjects: metaobjects %}",
      {...vars, settings: {...settings, ...extra}},
    );
    assert.doesNotMatch(html, /playlovetoys|canada|en-us-|es-us-/);
    return {
      alternates: [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
      noindex: /noindex/.test(html),
    };
  };
  const de = [
    ['x-default', 'https://shop.example.de/pages/stores/berlin'],
    ['de-DE', 'https://shop.example.de/pages/stores/berlin'],
    ['fr-DE', 'https://shop.example.de/fr/pages/stores/berlin'],
  ];
  const store = {metaobject: {system: {type: 'store', handle: 'berlin'}}};

  // One-market metaobject: only DE locales, on the path from the setting; noindex off its domain.
  assert.deepEqual(await render({request: {page_type: 'metaobject', host: 'shop.example.de'}, ...store}), {alternates: de, noindex: false});
  assert.deepEqual(await render({request: {page_type: 'metaobject', host: 'shop.example'}, ...store}), {alternates: de, noindex: true});

  // One-market page template.
  const page = await render({request: {page_type: 'page', host: 'shop.example'}, page: {handle: 'stores'}, template: {suffix: 'stores-de'}});
  assert.deepEqual(page.alternates.map(([code]) => code), ['x-default', 'de-DE', 'fr-DE']);
  assert.equal(page.noindex, true);
  // A page template that is not listed keeps every market.
  const plain = await render({request: {page_type: 'page', host: 'shop.example'}, page: {handle: 'about'}, template: {suffix: 'other'}});
  assert.deepEqual(plain.alternates.map(([code]) => code), ['x-default', 'en-GB', 'de-DE', 'fr-DE']);

  // Language pair: "gb-tea" and "de-tea" pair up on each language's base URL.
  const guide = (handle, iso, host = 'shop.example') => ({
    request: {page_type: 'metaobject', host, locale: {iso_code: iso}},
    metaobject: {system: {type: 'guide', handle}},
    metaobjects: {guide: {'gb-tea': {system: {handle: 'gb-tea'}}, 'de-tea': {system: {handle: 'de-tea'}}}},
  });
  assert.deepEqual(await render(guide('gb-tea', 'en')), {
    alternates: [
      ['x-default', 'https://shop.example/guides/gb-tea'],
      ['en-GB', 'https://shop.example/guides/gb-tea'],
      ['de-DE', 'https://shop.example.de/guides/de-tea'],
    ],
    noindex: false,
  });
  // The German entry on the German domain is indexable too: the pair spans both markets.
  assert.equal((await render(guide('de-tea', 'de', 'shop.example.de'))).noindex, false);

  // A metaobject type in neither list: nothing.
  assert.deepEqual(await render({request: {page_type: 'metaobject', host: 'shop.example'}, metaobject: {system: {type: 'recipe', handle: 'x'}}}), {
    alternates: [],
    noindex: false,
  });
  // With both lists empty, a one-market metaobject gets nothing either.
  assert.deepEqual(
    await render({request: {page_type: 'metaobject', host: 'shop.example.de'}, ...store}, {hreflang_market_templates: '', hreflang_language_pairs: ''}),
    {alternates: [], noindex: false},
  );

  return '<section class="case"><h3>Market templates hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
