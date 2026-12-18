import assert from 'node:assert/strict';
export default async function build({engine}) {
  const entries = {
    'glossary-en-us': {locale:{value:'en-US'}, index:{value:{version:1,locale:'en-US',count:1,sections:[{key:'A',items:[{term:'Aftercare',handle:'aftercare',path:'/pages/glossary/aftercare'}]}]}}},
    'glossary-en-ca': {locale:{value:'en-CA'}, index:{value:{version:1,locale:'en-CA',count:0,sections:[]}}},
    'glossary-fr-ca': {locale:{value:'fr-CA'}, index:{value:{version:1,locale:'fr-CA',count:1,sections:[{key:'A',items:[{term:'Accessoires',handle:'accessoires',path:'/pages/glossary/accessoires'}]}]}}},
  };
  const render = (language,country,root='/') => engine.parseAndRender("{% render 'docs-shell-glossary-nav', current_handle: 'aftercare', localization: localization, shop: shop, routes: routes %}",{localization:{language:{iso_code:language},country:{iso_code:country}},shop:{metaobjects:{root_page:entries}},routes:{root_url:root}});
  const html = await render('en','CA');
  assert.ok(html.includes('Aftercare'));
  assert.ok(html.includes('href="/pages/glossary/aftercare"'));
  assert.ok(html.includes('aria-current="page"'));
  const fr = await render('fr','CA','/fr');
  assert.ok(fr.includes('Accessoires') && !fr.includes('Aftercare'));
  return html;
}
