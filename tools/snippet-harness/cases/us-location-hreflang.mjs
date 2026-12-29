/**
 * US city pages (local_page, /pages/location/<handle>): each city has independent entries
 * "en-us-<city>" (English) and "es-us-<city>" (Spanish). _theme-hreflang pairs the two
 * handles; local-page-locale-guard noindexes and redirects an entry served under the other
 * language's prefix on playlovetoys.com.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';

const EN = 'https://playlovetoys.com/pages/location/en-us-new-york-new-york';
const ES = 'https://playlovetoys.com/es/pages/location/es-us-new-york-new-york';

export default async function build({engine}) {
  const settings = storeSettings();
  const context = (handle, storeLocale, host = 'playlovetoys.com', entries = null) => ({
    settings,
    request: {page_type: 'metaobject', host, locale: {iso_code: storeLocale}},
    metaobject: {system: {type: 'local_page', handle}},
    metaobjects: {
      local_page: Object.fromEntries(
        (entries ?? ['en-us-new-york-new-york', 'es-us-new-york-new-york', 'es-us-akron-ohio']).map((h) => [
          h,
          {system: {handle: h}},
        ]),
      ),
    },
  });
  const hreflang = async (...args) => {
    const html = await engine.parseAndRender(
      "{% render '_theme-hreflang', request: request, metaobject: metaobject, metaobjects: metaobjects %}",
      context(...args),
    );
    return {
      alternates: Object.fromEntries(
        [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
      ),
      noindex: /noindex/.test(html),
    };
  };
  const guard = (...args) =>
    engine.parseAndRender(
      "{% render 'local-page-locale-guard', request: request, metaobject: metaobject, metaobjects: metaobjects %}",
      context(...args),
    );
  const pair = {'x-default': EN, 'en-US': EN, 'es-US': ES};

  // Entry served in its own language: both versions paired, indexable, no guard.
  assert.deepEqual(await hreflang('en-us-new-york-new-york', 'en'), {alternates: pair, noindex: false});
  assert.deepEqual(await hreflang('es-us-new-york-new-york', 'es'), {alternates: pair, noindex: false});
  assert.equal((await guard('en-us-new-york-new-york', 'en')).trim(), '');
  assert.equal((await guard('es-us-new-york-new-york', 'es')).trim(), '');

  // Entry served under the other language's prefix: no alternates; guard noindexes and
  // sends the visitor to the same city in the storefront language.
  assert.deepEqual(await hreflang('en-us-new-york-new-york', 'es'), {alternates: {}, noindex: false});
  assert.deepEqual(await hreflang('es-us-new-york-new-york', 'en'), {alternates: {}, noindex: false});
  const enOnEs = await guard('en-us-new-york-new-york', 'es');
  assert.match(enOnEs, /<meta name="robots" content="noindex, follow">/);
  assert.match(enOnEs, /location\.replace\("\/es\/pages\/location\/es-us-new-york-new-york"\)/);
  const esOnEn = await guard('es-us-new-york-new-york', 'en');
  assert.match(esOnEn, /location\.replace\("\/pages\/location\/en-us-new-york-new-york"\)/);

  // City with only a Spanish entry: no en-US alternate; x-default is the Spanish page, and the
  // English storefront sends the visitor to that page.
  const akron = 'https://playlovetoys.com/es/pages/location/es-us-akron-ohio';
  assert.deepEqual(await hreflang('es-us-akron-ohio', 'es'), {
    alternates: {'x-default': akron, 'es-US': akron},
    noindex: false,
  });
  assert.match(await guard('es-us-akron-ohio', 'en'), /location\.replace\("\/es\/pages\/location\/es-us-akron-ohio"\)/);

  // Off playlovetoys.com: noindex from _theme-hreflang, alternates to .com, no guard.
  assert.deepEqual(await hreflang('en-us-new-york-new-york', 'en', 'playlovetoys.ca'), {
    alternates: pair,
    noindex: true,
  });
  assert.equal((await guard('es-us-new-york-new-york', 'en', 'playlovetoys.ca')).trim(), '');

  // No alternate may point to the old, non-existent /pages/en-us/ path.
  for (const [handle, locale] of [
    ['en-us-new-york-new-york', 'en'],
    ['es-us-new-york-new-york', 'es'],
  ]) {
    for (const url of Object.values((await hreflang(handle, locale)).alternates)) {
      assert.doesNotMatch(url, /\/pages\/en-us\//);
    }
  }

  return '<section class="case"><h3>US city hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
