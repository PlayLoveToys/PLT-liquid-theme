import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const sample = '<h2>Collection description</h2><p>Editorial content.</p>';
const names = ['after-page-content', 'after-page-richtext-content'];

export default async function build({engine}) {
  const render = async (name, content, asHtml = true) => {
    const source = fs.readFileSync(path.join('sections', name + '.liquid'), 'utf8');
    assert.doesNotMatch(source, /content_width|class="page-width/);
    const liquid = source.split('{% schema %}')[0]
      .replace(/{%-? style -?%}/g, '<style>')
      .replace(/{%-? endstyle -?%}/g, '</style>');
    return engine.parseAndRender(liquid, {
      collection: {metafields: {custom: {collection_description: content ? {value: content} : null}}},
      section: {id: name, settings: {after_page_content: content, as_html: asHtml, content_width: 650, content_padding: 20}},
    });
  };

  const sections = [];
  for (const name of names) {
    const html = await render(name, sample);
    assert.match(html, /class="plt-container"/);
    assert.match(html, /padding-block: 20px/);
    assert.ok(html.includes(sample));
    assert.equal((await render(name, '')).trim(), '');
    sections.push('<div data-section="' + name + '">' + html + '</div>');
  }
  const escaped = await render(names[1], sample, false);
  assert.ok(escaped.includes('&lt;h2&gt;'));
  const sanity = fs.readFileSync('sections/main-collection-sanity.liquid', 'utf8')
    .split('<!-- After Page Content -->')[1].split('<!-- SEO FAQs -->')[0];
  assert.match(sanity, /class="plt-container"/);
  assert.doesNotMatch(sanity, /max-w-screen|class="page-width/);
  return '<div class="plt-container" data-home>Home width</div>' + sections.join('');
}

export async function verify({root}) {
  const file = path.join(root, 'tools/snippet-harness/.out', 'collection-description-width.layered.html');
  const html = fs.readFileSync(file, 'utf8');
  const browser = await chromium.launch({headless: true, executablePath: process.env.PLT_CHROME_PATH || undefined});
  try {
    for (const width of [375, 768, 1440, 1920, 2560]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      try {
        await page.setContent(html);
        const result = await page.evaluate(() => {
          const box = e => {
            const r = e.getBoundingClientRect();
            const s = getComputedStyle(e);
            return {left: r.left, width: r.width, paddingInline: parseFloat(s.paddingInlineStart), paddingBlock: parseFloat(s.paddingBlockStart)};
          };
          return {home: box(document.querySelector('[data-home]')),
            sections: [...document.querySelectorAll('[data-section] .plt-container')].map(box),
            overflow: document.documentElement.scrollWidth > innerWidth};
        });
        assert.equal(result.sections.length, 2);
        for (const section of result.sections) {
          assert.ok(Math.abs(section.width - result.home.width) < 1, width + ': width');
          assert.ok(Math.abs(section.left - result.home.left) < 1, width + ': left');
          assert.equal(section.paddingInline, result.home.paddingInline, width + ': gutter');
          assert.equal(section.paddingBlock, 20, width + ': vertical padding');
        }
        assert.equal(result.overflow, false, width + ': overflow');
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
}
