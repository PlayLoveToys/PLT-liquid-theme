/**
 * service-area-link-list: the city loop is wrapped in paginate (250/page) so a
 * region with more than 50 locations lists all of them.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export default async function build({engine}) {
  const source = fs
    .readFileSync(path.join(process.cwd(), 'blocks', 'service-area-link-list.liquid'), 'utf8')
    .replace(/{%-?\s*schema\s*-?%}[\s\S]*?{%-?\s*endschema\s*-?%}/, '')
    .replace(/{%-?\s*style\s*-?%}[\s\S]*?{%-?\s*endstyle\s*-?%}/, '');

  const locations = Array.from({length: 120}, (_, i) => ({
    city: `City ${i + 1}`,
    system: {url: `/pages/city-${i + 1}`},
  }));
  const html = await engine.parseAndRender(source, {
    ai_gen_id: 'test',
    block: {
      id: 'list1',
      shopify_attributes: '',
      settings: {
        title: 'Service areas',
        description: '',
        region: {province: 'Ontario', system: {url: '/pages/ontario'}, location_pages: {value: locations}},
      },
    },
  });

  const links = [...html.matchAll(/href="(\/pages\/city-\d+)"/g)].map((m) => m[1]);
  assert.equal(links.length, 120, 'all 120 locations render (no 50-item truncation)');
  assert.ok(html.includes('City 120'));
  assert.ok(html.includes('plt-location-card'), 'each location renders as a DS LocationCard');
  assert.ok(!html.includes('region-locations__'), 'no legacy ai-* region classes (C62)');
  assert.ok(html.includes('plt-section-header'), 'DS SectionHeader anatomy for the title (C62)');

  const empty = await engine.parseAndRender(source, {
    ai_gen_id: 'test',
    block: {
      id: 'list2',
      shopify_attributes: '',
      settings: {title: '', description: '', region: {province: 'Empty', system: {url: '/pages/empty'}, location_pages: {value: null}}},
    },
  });
  assert.match(empty, /No locations found/);

  return `<section class="case"><h3>Service area link list</h3>${html}</section>`;
}
