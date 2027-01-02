/**
 * _theme-hreflang on glossary_term pages: terms are independent entries per locale (no translation
 * links), so a page only declares itself, and only when the entry locale matches the served locale.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';

export default async function build({engine}) {
  const settings = storeSettings();
  const render = async (entryLocale, storeLocale) => {
    const html = await engine.parseAndRender(
      "{% render '_theme-hreflang', request: request, metaobject: metaobject, canonical_url: canonical_url %}",
      {
        settings,
        request: {page_type: 'metaobject', host: 'example.test', locale: {iso_code: storeLocale}},
        canonical_url: 'https://example.test/pages/glossary/term',
        metaobject: {
          locale: {value: entryLocale},
          system: {type: 'glossary_term', handle: 'term', url: 'https://example.test/pages/glossary/term'},
        },
      },
    );
    return Object.fromEntries(
      [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
    );
  };
  const url = 'https://example.test/pages/glossary/term';

  // English entry on the English storefront: self plus x-default.
  assert.deepEqual(await render('en', 'en'), {en: url, 'x-default': url});
  // Other locales declare only themselves.
  assert.deepEqual(await render('es', 'es'), {es: url});
  assert.deepEqual(await render('fr', 'fr'), {fr: url});
  // An entry served under another locale prefix declares nothing (glossary-locale-guard noindexes it).
  assert.deepEqual(await render('en', 'es'), {});

  return '<section class="case"><h3>Glossary hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
