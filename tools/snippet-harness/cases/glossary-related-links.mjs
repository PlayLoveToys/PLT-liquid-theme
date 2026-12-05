/**
 * glossary-term-related-links: builds each URL from type + handles (the JSON has no `url`)
 * and renders nothing, heading included, when no item can be linked.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export default async function build({engine}) {
  const source = fs
    .readFileSync(path.join(process.cwd(), 'blocks', 'glossary-term-related-links.liquid'), 'utf8')
    .replace(/{%-?\s*schema\s*-?%}[\s\S]*?{%-?\s*endschema\s*-?%}/, '')
    .replace(/{%-?\s*style\s*-?%}[\s\S]*?{%-?\s*endstyle\s*-?%}/, '');
  const render = (links, rootUrl = '/') =>
    engine.parseAndRender(source, {
      metaobject: {related_links: {value: links}},
      routes: {root_url: rootUrl},
      block: {id: 'related', settings: {heading: 'Related topics'}, shopify_attributes: ''},
    });
  const hrefs = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1]);

  const links = [
    {type: 'product', handle: 'a-product', label: 'Product'},
    {type: 'collection', handle: 'a-collection', label: 'Collection'},
    {type: 'article', blog_handle: 'a-blog', handle: 'a-post', label: 'Article'},
    {type: 'metaobject', url_handle: 'glossary', handle: 'a-term', label: 'Term'},
    {type: 'product', handle: 'ignored', url: '/explicit', label: 'Explicit url wins'},
  ];
  const html = await render(links);
  assert.deepEqual(hrefs(html), [
    '/products/a-product',
    '/collections/a-collection',
    '/blogs/a-blog/a-post',
    '/pages/glossary/a-term',
    '/explicit',
  ]);

  const localized = await render(links.slice(0, 4), '/fr-ca');
  assert.deepEqual(hrefs(localized), [
    '/fr-ca/products/a-product',
    '/fr-ca/collections/a-collection',
    '/fr-ca/blogs/a-blog/a-post',
    '/fr-ca/pages/glossary/a-term',
  ]);

  const unlinkable = await render([
    {type: 'article', handle: 'no-blog', label: 'Article without blog'},
    {type: 'metaobject', handle: 'no-url-handle', label: 'Term without url_handle'},
    {type: 'unknown', handle: 'x', label: 'Unknown type'},
    {type: 'product', label: 'No handle'},
    {type: 'product', handle: 'no-label'},
  ]);
  assert.equal(unlinkable.trim(), '', 'no linkable item must render nothing, heading included');
  assert.equal((await render([])).trim(), '');

  return `<section class="case"><h3>Glossary related links</h3>${html}</section>`;
}
