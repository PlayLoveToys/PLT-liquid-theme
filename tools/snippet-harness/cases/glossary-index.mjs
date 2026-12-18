import assert from 'node:assert/strict';
export default async function build({engine}) {
  const entries = {};
  for (const locale of ['en-us','es-us','en-ca','fr-ca']) {
    entries['glossary-'+locale] = {locale:{value:locale}, index:{value:{version:1,locale,count:1,sections:[{key:'A',items:[{term:'Term '+locale,handle:locale,path:'/pages/glossary/'+locale}]}]}}};
  }
  const render = (language,country,root='/') => engine.parseAndRender("{% render 'wagtail-glossary-index', section_id: 'test', localization: localization, shop: shop, routes: routes %}",{localization:{language:{iso_code:language},country:{iso_code:country}},shop:{metaobjects:{root_page:entries,glossary_term:{}}},routes:{root_url:root}});
  let html;
  for (const locale of ['en-us','es-us','en-ca','fr-ca']) {
    const [language,country]=locale.split('-');
    html=await render(language,country.toUpperCase(),'/'+locale);
    assert.ok(html.includes('Term '+locale));
    assert.ok(html.includes('class="d-card d-card-body theme-bordered bg-base-100 d-link d-link-hover plt-glossary-card"'));
    assert.ok(html.includes('href="/'+locale+'/pages/glossary/'+locale+'"'));
    for(const other of Object.keys(entries).map(x=>x.slice(9)).filter(x=>x!==locale)) assert.ok(!html.includes('Term '+other));
  }
  assert.ok(!(await render('de','DE')).includes('data-item-title='));
  // A payload whose locale does not match its entry is never shown; English Canada
  // then uses the English US index instead.
  entries['glossary-en-ca'].index.value.locale='en-us';
  html=await render('en','CA');
  assert.ok(!html.includes('Term en-ca'));
  assert.ok(html.includes('Term en-us'));
  // Empty market index (glossary-en-ca with count 0): same-language fallback to en-us.
  entries['glossary-en-ca'] = {locale:{value:'en-CA'}, index:{value:{version:1,locale:'en-CA',count:0,sections:[]}}};
  html=await render('en','CA','/');
  assert.ok(html.includes('Term en-us'));
  assert.ok(html.includes('href="/pages/glossary/en-us"'));
  assert.ok(html.includes('data-glossary-locale="en-ca"'));
  for (const other of ['es-us','fr-ca']) assert.ok(!html.includes('Term '+other));
  // Never falls back across languages: French Canada and Spanish US keep their own index,
  // and an empty French index shows the empty state rather than English terms.
  assert.ok((await render('fr','CA','/fr')).includes('Term fr-ca'));
  assert.ok((await render('es','US','/es')).includes('Term es-us'));
  const frca = entries['glossary-fr-ca'];
  entries['glossary-fr-ca'] = {locale:{value:'fr-ca'}, index:{value:{version:1,locale:'fr-ca',count:0,sections:[]}}};
  assert.ok(!(await render('fr','CA','/fr')).includes('data-item-title='));
  entries['glossary-fr-ca'] = frca;
  // Missing en-us entry: no fallback content for English Canada.
  const enus = entries['glossary-en-us'];
  delete entries['glossary-en-us'];
  assert.ok(!(await render('en','CA')).includes('data-item-title='));
  entries['glossary-en-us'] = enus;
  return html;
}
