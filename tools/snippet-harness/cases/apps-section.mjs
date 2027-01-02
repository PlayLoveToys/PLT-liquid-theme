// Shopify app blocks are opaque: the theme must not impose a second card or
// alter widget typography. The fixture substitutes only Shopify's render tag.
import assert from 'node:assert/strict';
import fs from 'node:fs';

export default async ({engine}) => {
  const source = fs.readFileSync('sections/apps.liquid', 'utf8')
    .replace(/{% schema %}[\s\S]*?{% endschema %}/, '')
    .replace('{% render block %}', '{{ block.content }}');
  const blocks = [
    {content: '<div class="jdgm-widget">Medals</div>'},
    {content: '<div class="jdgm-widget">Reviews</div>'},
  ];
  const render = (include_margins) => engine.parseAndRender(source, {
    section: {settings: {include_margins}, blocks},
  });

  const withMargins = await render(true);
  const withoutMargins = await render(false);
  for (const html of [withMargins, withoutMargins]) {
    assert.equal((html.match(/class="jdgm-widget"/g) ?? []).length, 2);
    assert.ok(html.indexOf('Medals') < html.indexOf('Reviews'));
    assert.doesNotMatch(html, /d-card|d-card-body|theme-elevated/);
  }
  assert.equal((withMargins.match(/class="page-width py-4"/g) ?? []).length, 2);
  assert.equal((withoutMargins.match(/class="py-4"/g) ?? []).length, 2);
  assert.doesNotMatch(withoutMargins, /page-width/);
  return withMargins;
};
