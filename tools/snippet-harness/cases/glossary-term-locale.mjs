import assert from 'node:assert/strict';
import fs from 'node:fs';
export default async function build({engine}) {
  const source = fs.readFileSync(new URL('../../../sections/glossary-term.liquid', import.meta.url), 'utf8');
  const start = source.indexOf('{% liquid');
  const end = source.indexOf('{% if locale_matches %}', start);
  const probe = source.slice(start, end) + '{% if locale_matches %}{{ term.term.value }}{% else %}unavailable{% endif %}';
  const entry = (locale, title) => ({locale:{value:locale},term:{value:title}});
  const render = (lang,country,term,translations=[]) => engine.parseAndRender(probe,{localization:{language:{iso_code:lang},country:{iso_code:country}},metaobject:{...term,translations:{value:translations}}});
  for (const [lang,country] of [['en','US'],['en','CA'],['es','US'],['fr','CA']]) {
    assert.equal((await render(lang,country,entry(lang,'correct'))).trim(),'correct');
    assert.equal((await render(lang,country,entry(lang+'-'+country,'regional'))).trim(),'regional');
  }
  assert.equal((await render('es','US',entry('en','English'),[entry('es','Spanish')])).trim(),'Spanish');
  assert.equal((await render('es','US',entry('en','English'))).trim(),'unavailable');
  assert.equal((await render('en','US',entry('en-CA','Canada'))).trim(),'unavailable');
  return '<p>Glossary term locale assertions passed.</p>';
}
