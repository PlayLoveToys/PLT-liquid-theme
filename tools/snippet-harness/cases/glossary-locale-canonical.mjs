/**
 * Glossary term served under another language (Shopify serves every entry on every domain
 * and prefix): the canonical and the visitor redirect point at the term's own page in its
 * language (glossary-home-url), with no noindex, so the ranking moves there instead of
 * being dropped. Unknown locales or hosts keep the old noindex + glossary index redirect.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';

export default async function build({engine}) {
  const settings = storeSettings();
  const ctx = (entryLocale, storeLocale, host, path) => ({
    settings,
    request: {page_type: 'metaobject', host, locale: {iso_code: storeLocale}},
    canonical_url: `https://${host}${path}`,
    routes: {root_url: storeLocale === 'en' ? '/' : `/${storeLocale}`},
    metaobject: {
      locale: {value: entryLocale},
      system: {type: 'glossary_term', handle: 'muneca-sexual'},
    },
  });
  const home = (c) =>
    engine.parseAndRender(
      "{% render 'glossary-home-url', metaobject: metaobject, request: request %}",
      c,
    );
  const guard = (c) =>
    engine.parseAndRender(
      "{% render 'glossary-locale-guard', metaobject: metaobject, request: request, canonical_url: canonical_url, routes: routes %}",
      c,
    );

  const esHome = 'https://playlovetoys.com/es/pages/glossary/muneca-sexual';
  // Spanish entry served on the English roots of both domains.
  for (const host of ['playlovetoys.ca', 'playlovetoys.com']) {
    const c = ctx('es', 'en', host, '/pages/glossary/muneca-sexual');
    assert.equal((await home(c)).trim(), esHome);
    const out = await guard(c);
    assert.ok(out.includes(JSON.stringify(esHome)), `redirects to the Spanish page on ${host}`);
    assert.ok(!out.includes('noindex'), `no noindex on ${host}`);
  }
  // Spanish entry served under /fr on .ca.
  {
    const out = await guard(ctx('es', 'fr', 'playlovetoys.ca', '/fr/pages/glossary/muneca-sexual'));
    assert.ok(out.includes(JSON.stringify(esHome)));
  }
  // French entry served on the .ca English root goes to /fr on .ca.
  assert.equal(
    (await home(ctx('fr', 'en', 'playlovetoys.ca', '/pages/glossary/muneca-sexual'))).trim(),
    'https://playlovetoys.ca/fr/pages/glossary/muneca-sexual',
  );
  // English entry served under /es goes to the English root of the same domain.
  assert.equal(
    (await home(ctx('en', 'es', 'playlovetoys.com', '/es/pages/glossary/muneca-sexual'))).trim(),
    'https://playlovetoys.com/pages/glossary/muneca-sexual',
  );
  // Matching locale: the guard does nothing.
  assert.equal((await guard(ctx('es', 'es', 'playlovetoys.com', '/es/pages/glossary/muneca-sexual'))).trim(), '');
  // Unknown host (theme preview) with an English entry: old behaviour, noindex + index redirect.
  {
    const out = await guard(ctx('en', 'es', 'preview.example', '/es/pages/glossary/muneca-sexual'));
    assert.ok(out.includes('noindex'));
    assert.ok(out.includes('/es/pages/glossary/'));
  }

  return '<section class="case"><h3>Glossary locale canonical</h3><p>Head tags only; see assertions.</p></section>';
}
