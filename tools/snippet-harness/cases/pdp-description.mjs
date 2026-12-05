import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

export default async ({engine}) => {
  const description = '<p>Merchant <strong>formatted content</strong>.</p><ul><li>Feature one</li></ul>';
  const collections = [
    {title: 'Alpha & Beta', url: '/collections/alpha'},
    {title: 'Second', url: '/collections/second'},
    {title: 'Third', url: '/collections/third'},
  ];
  const template = "{% render 'product-description', product: product, block: block %}";
  const render = (count, body = description) => engine.parseAndRender(template, {
    product: {description: body, collections: collections.slice(0,count)},
    block: {shopify_attributes: 'data-shopify-editor-block="demo"'},
  });
  assert.equal((await render(0, '')).trim(), '');
  const html = [];
  for (const count of [0,1,2,3]) {
    const result = await render(count);
    assert.match(result, /class="plt-prose"/);
    assert.match(result, /data-shopify-editor-block="demo"/);
    assert.match(result, /<strong>formatted content<\/strong>/);
    assert.match(result, /quick-add-hidden/);
    assert.equal((result.match(/href="\/collections\//g) || []).length, count);
    assert.doesNotMatch(result, /class="[^"]*\brte\b/);
    if (count) assert.match(result, /Alpha &amp; Beta/);
    if (count === 3) assert.match(result, /<\/a>\s*and\s*<a/);
    html.push('<section class="case" id="description-'+count+'">'+result+'</section>');
  }
  const section = fs.readFileSync(path.join(process.cwd(),'sections/main-product.liquid'),'utf8');
  assert.match(section, /render 'product-description', product: product, block: block/);
  return html.join('\n');
};
export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless:true});
  try {
    for (const width of [375,1440]) {
      const page = await browser.newPage({viewport:{width,height:900}});
      await page.goto(pathToFileURL(harnessOutPath(root,'pdp-description')).href);
      const prose = page.locator('#description-3 .plt-prose');
      assert.equal(await prose.locator('a').count(),3);
      assert.equal(await prose.locator('strong').innerText(),'formatted content');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth+2),'horizontal overflow');
      await page.close();
    }
  } finally {await browser.close();}
}
