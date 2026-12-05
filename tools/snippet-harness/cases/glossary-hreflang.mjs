/**
 * _theme-hreflang on glossary_term pages: alternates come from the entry's `translations`
 * references, and every page of a translation group shares the English x-default.
 */
import assert from 'node:assert/strict';

export default async function build({engine}) {
  const entry = (locale, handle, url = `https://example.test/pages/glossary/${handle}`) => ({
    locale: {value: locale},
    system: {type: 'glossary_term', handle, url},
  });
  const en = entry('en', 'lingerie');
  const es = entry('es', 'lenceria');
  const fr = entry('fr', 'lingerie-fr');
  const render = async (current, translations) => {
    const html = await engine.parseAndRender("{% render '_theme-hreflang', request: request, metaobject: metaobject %}", {
      request: {page_type: 'metaobject', host: 'example.test'},
      metaobject: {...current, translations: {value: translations}},
    });
    return Object.fromEntries(
      [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
    );
  };
  const group = {
    'x-default': en.system.url,
    en: en.system.url,
    es: es.system.url,
    fr: fr.system.url,
  };

  assert.deepEqual(await render(en, [es, fr]), group);
  assert.deepEqual(await render(es, [en, fr]), group);
  assert.deepEqual(await render(fr, [es, en]), group);

  // A second entry in an already listed locale, or one without URL, is ignored.
  assert.deepEqual(
    await render(es, [en, fr, entry('es', 'lingerie-es-us'), entry('de', 'no-url', '')]),
    group,
  );

  // Without English, or without translations, the page is its own x-default.
  assert.deepEqual(await render(es, [fr]), {'x-default': es.system.url, es: es.system.url, fr: fr.system.url});
  assert.deepEqual(await render(es, undefined), {'x-default': es.system.url, es: es.system.url});

  return '<section class="case"><h3>Glossary hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
