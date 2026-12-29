/**
 * The glossary canonical and redirects (glossary-home-url, glossary-locale-guard) and the
 * language-pair guard (local-page-locale-guard) read their domains, paths and prefixes from
 * theme settings: another store gets its own URLs and nothing that names another store.
 */
import assert from 'node:assert/strict';

const settings = {
  hreflang_enabled: true,
  hreflang_alternates: [
    'x-default|https://shop.example',
    'en-GB|https://shop.example',
    'en-IE|https://shop.example.ie',
    'de-DE|https://shop.example.de',
  ].join('\n'),
  hreflang_language_pairs: 'metaobject.guide|guides|en-GB=gb-|de-DE=de-',
  glossary_path: '/wiki/',
};

export default async function build({engine}) {
  const term = (value, host, iso = 'en') => ({
    settings,
    request: {page_type: 'metaobject', host, locale: {iso_code: iso}},
    routes: {root_url: iso === 'en' ? '/' : `/${iso}`},
    canonical_url: `https://${host}/wiki/tea`,
    metaobject: {locale: {value}, system: {type: 'glossary_term', handle: 'tea'}},
  });
  const home = async (c) => {
    const out = (await engine.parseAndRender("{% render 'glossary-home-url', metaobject: metaobject, request: request %}", c)).trim();
    assert.doesNotMatch(out, /playlovetoys/);
    return out;
  };
  const guard = (c) =>
    engine.parseAndRender(
      "{% render 'glossary-locale-guard', metaobject: metaobject, request: request, canonical_url: canonical_url, routes: routes %}",
      c,
    );

  // A locale with a region matches its code; a language on one domain needs no host.
  assert.equal(await home(term('en-ie', 'shop.example')), 'https://shop.example.ie/wiki/tea');
  assert.equal(await home(term('de', 'shop.example')), 'https://shop.example.de/wiki/tea');
  // A language on several domains takes the serving domain, and none on an unknown host.
  assert.equal(await home(term('en', 'shop.example.ie')), 'https://shop.example.ie/wiki/tea');
  assert.equal(await home(term('en', 'preview.example')), '');
  // Unknown language: nothing.
  assert.equal(await home(term('ja', 'shop.example')), '');

  // German entry under the English storefront: redirect to its home, no noindex.
  const de = await guard(term('de', 'shop.example', 'en'));
  assert.match(de, /https:\/\/shop\.example\.de\/wiki\/tea/);
  assert.doesNotMatch(de, /noindex/);
  // No home: noindex and the glossary index on the setting's path.
  const unknown = await guard(term('ja', 'shop.example', 'de'));
  assert.match(unknown, /noindex/);
  assert.match(unknown, /\/de\/wiki\//);

  // Language pair guard: English entry under the German storefront on its domain.
  const pair = (handle, iso, host) =>
    engine.parseAndRender(
      "{% render 'local-page-locale-guard', request: request, metaobject: metaobject, metaobjects: metaobjects %}",
      {
        settings,
        request: {page_type: 'metaobject', host, locale: {iso_code: iso}},
        metaobject: {system: {type: 'guide', handle}},
        metaobjects: {guide: {'gb-tea': {system: {handle: 'gb-tea'}}, 'de-tea': {system: {handle: 'de-tea'}}}},
      },
    );
  assert.match(await pair('gb-tea', 'de', 'shop.example.de'), /location\.replace\("\/guides\/de-tea"\)/);
  // German entry with no English version, on the English domain: sent to its own domain.
  assert.match(await pair('de-coffee', 'en', 'shop.example'), /location\.replace\("https:\/\/shop\.example\.de\/guides\/de-coffee"\)/);
  assert.equal((await pair('gb-tea', 'en', 'shop.example')).trim(), '');
  // A type that is not a pair: nothing.
  assert.equal(
    (
      await engine.parseAndRender("{% render 'local-page-locale-guard', request: request, metaobject: metaobject %}", {
        settings,
        request: {page_type: 'metaobject', host: 'shop.example', locale: {iso_code: 'de'}},
        metaobject: {system: {type: 'recipe', handle: 'gb-tea'}},
      })
    ).trim(),
    '',
  );

  return '<section class="case"><h3>Market canonical and guards</h3><p>Head tags only; see assertions.</p></section>';
}
