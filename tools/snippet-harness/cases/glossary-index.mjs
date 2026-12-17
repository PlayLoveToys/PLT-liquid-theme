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
  entries['glossary-en-ca'].index.value.locale='en-us';
  assert.ok(!(await render('en','CA')).includes('data-item-title='));
  return html;
}
