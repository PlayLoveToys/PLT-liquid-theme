/**
 * location_map: the map iframe URL keeps url_encode, but the JSON-LD areaServed
 * must emit the plain (non-encoded) province/city names.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

export default async function build({engine}) {
  const source = fs
    .readFileSync(path.join(process.cwd(), 'blocks', 'location_map.liquid'), 'utf8')
    .replace(/{%-?\s*schema\s*-?%}[\s\S]*?{%-?\s*endschema\s*-?%}/, '')
    .replace(/{%-?\s*style\s*-?%}[\s\S]*?{%-?\s*endstyle\s*-?%}/, '');

  const baseSettings = {
    City: 'None',
    Province: 'British Columbia',
    Country: 'Canada',
    GoogleMapsAPIKey: 'KEY',
    map_zoom: '14',
    map_width: '600',
    map_height: '450',
    show_map: true,
    schema_area_served: true,
  };
  const render = (settings, metaobject, metaobjects = {}) =>
    engine.parseAndRender(source, {
      block: {id: 'map1', settings, shopify_attributes: ''},
      metaobject,
      metaobjects,
      request: {origin: 'https://plt.example', path: '/pages/bc'},
    });

  const jsonLd = (html) => {
    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(match, 'JSON-LD script present');
    return JSON.parse(match[1]);
  };

  const regionHtml = await render(baseSettings, {
    system: {type: 'region'},
    province_code: 'BC',
  });
  assert.ok(!regionHtml.includes('ai-map-'), 'no legacy ai-map-* classes (C62)');
  assert.ok(!regionHtml.includes('page-width'), 'no Dawn page-width wrapper (C62)');
  assert.ok(regionHtml.includes('plt-container'), 'DS plt-container wrapper (C62)');
  assert.ok(regionHtml.includes('theme-bordered'), 'map embed in a theme-bordered wrapper (C62)');
  const regionSchema = jsonLd(regionHtml);
  assert.equal(regionSchema.areaServed.name, 'British Columbia', 'plain province name in JSON-LD');
  assert.equal(regionSchema.areaServed.address.addressRegion, 'BC');
  assert.equal(regionSchema.areaServed['@type'], 'AdministrativeArea');
  assert.ok(regionHtml.includes('q=British+Columbia+Canada'), 'iframe URL still encoded');

  const cityHtml = await render(
    {...baseSettings, City: 'Halifax', Province: 'British Columbia'},
    {system: {type: 'location_page'}, province: 'Nova Scotia'},
    {region: {'Nova Scotia': {province_code: 'NS'}}},
  );
  const citySchema = jsonLd(cityHtml);
  assert.equal(citySchema.areaServed.name, 'Halifax', 'city wins on location pages');
  assert.equal(citySchema.areaServed.address.addressRegion, 'NS');
  assert.equal(citySchema.areaServed.address.addressLocality, 'Halifax');
  assert.equal(citySchema.areaServed['@type'], 'City');
  assert.ok(/q=Halifax\+/.test(cityHtml) && cityHtml.includes('+Canada'), 'iframe URL encodes each part');
  const cityIframe = cityHtml.match(/<iframe[^>]*src="([^"]*)"/)[1];
  assert.ok(!cityIframe.includes('Halifax,') && !cityIframe.includes('Nova Scotia,'), 'iframe stays url-encoded');
  assert.ok(!jsonLd(cityHtml).areaServed.name.includes('+'), 'JSON-LD name is never url-encoded');

  return `<section class="case"><h3>Location map JSON-LD</h3>${regionHtml}</section>`;
}
