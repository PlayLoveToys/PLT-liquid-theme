/**
 * json-ld-raw prints a pasted JSON-LD metafield only when it is a JSON object or array.
 * A paste that lost its opening brace (Search Console: "Invalid top level element 'string'"),
 * a handle or URL, or a JSON string in a json metafield prints nothing, so the page keeps its
 * other rich results. global_seo_snippets uses it for collection and article FAQ metafields.
 */
import assert from 'node:assert/strict';

const FAQ = '{ "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [ { "@type": "Question", "name": "Q?", "acceptedAnswer": { "@type": "Answer", "text": "A." } } ] }';
const text = (value) => ({type: 'single_line_text_field', value});

export default async function build({engine}) {
  const render = (value, label = '') =>
    engine.parseAndRender("{% render 'json-ld-raw', value: value, label: label %}", {value, label});
  const blocks = (html) =>
    [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1].trim());

  // A whole object, from a text metafield, prints and parses.
  const ok = await render(text(`  ${FAQ}  `), 'FAQ');
  assert.equal(blocks(ok).length, 1);
  assert.equal(JSON.parse(blocks(ok)[0])['@type'], 'FAQPage');
  assert.match(ok, /<!-- FAQ -->/);

  // An array prints too.
  assert.equal(blocks(await render(text(`[${FAQ}]`))).length, 1);

  // The broken paste: no opening brace, so the top level is the string "@context".
  const broken = FAQ.slice(1, -1).trim();
  assert.equal(blocks(await render(text(broken))).length, 0);
  // Missing its last closing brace (ends in ]).
  assert.equal(blocks(await render(text(FAQ.slice(0, -1)))).length, 0);
  // A handle or URL stored by mistake.
  assert.equal(blocks(await render(text('after-page-content/emojibator'))).length, 0);
  // Empty.
  assert.equal(blocks(await render(text('   '))).length, 0);

  // json metafield: an object is serialized; a JSON string is left out.
  const jsonObj = await render({type: 'json', value: JSON.parse(FAQ)});
  assert.equal(JSON.parse(blocks(jsonObj)[0]).mainEntity.length, 1);
  assert.equal(blocks(await render({type: 'json', value: FAQ})).length, 0);

  // Plain text (not a metafield) works the same way.
  assert.equal(blocks(await render(FAQ)).length, 1);

  // A closing script tag inside a value would end the block early, so it prints nothing.
  const xss = await render(text('{"@type":"Thing","name":"</SCRIPT><b>x</b>"}'));
  assert.doesNotMatch(xss, /<b>x<\/b>/);
  assert.equal(blocks(xss).length, 0);

  // global_seo_snippets: a broken collection FAQ prints no block and no block opens with a
  // bare string; a whole one prints its FAQPage. (CollectionPage reads globals the harness
  // render scope does not pass, so only the FAQ blocks are checked here.)
  const seo = async (faqs) =>
    blocks(
      await engine.parseAndRender("{% render 'global_seo_snippets', collection: collection %}", {
        collection: {metafields: {custom: {faqs}}},
      }),
    );
  const seoBroken = await seo(text(broken));
  assert.equal(seoBroken.filter((b) => b.includes('FAQPage')).length, 0);
  assert.equal(seoBroken.filter((b) => b.startsWith('"')).length, 0);
  const seoOk = await seo(text(FAQ));
  assert.equal(seoOk.filter((b) => b.includes('FAQPage')).length, 1);
  assert.equal(JSON.parse(seoOk.find((b) => b.includes('FAQPage')))['@type'], 'FAQPage');

  return `<section class="case"><h3>json-ld-raw</h3><pre>${ok.replace(/</g, '&lt;')}</pre></section>`;
}
