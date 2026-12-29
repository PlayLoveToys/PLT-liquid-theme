/**
 * location_map: the map iframe URL keeps url_encode, but the JSON-LD areaServed
 * must emit the plain (non-encoded) province/city names. Provider, country and
 * currency come from the shop, the market and the cart; the store's own texts
 * are block settings with [area] (FIND-0022), so another store never names
 * PlayLoveToys, Canada or CAD.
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
  const render = (settings, metaobject, metaobjects = {}, store = {}) =>
    engine.parseAndRender(source, {
      block: {id: 'map1', settings, shopify_attributes: ''},
      metaobject,
      metaobjects,
      request: {origin: 'https://plt.example', path: '/pages/bc'},
      shop: {name: 'Plt Test', currency: 'CAD'},
      cart: {currency: {iso_code: 'CAD'}},
      localization: {country: {iso_code: 'CA', name: 'Canada'}},
      ...store,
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

  // Another store with no store texts: shop name, its market and currency, nothing of PlayLoveToys.
  const otherHtml = await render(
    {...baseSettings, City: 'Austin', Province: 'Texas', Country: ''},
    {system: {type: 'location_page'}, province: 'Texas'},
    {region: {Texas: {province_code: 'TX'}}},
    {
      shop: {name: 'Other Shop', currency: 'USD'},
      cart: {currency: {iso_code: 'USD'}},
      localization: {country: {iso_code: 'US', name: 'United States'}},
      settings: {logo: 'shopify://shop_images/other-logo.png'},
    },
  );
  assert.ok(!/PlayLoveToys|Canada|CAD|Couples/.test(otherHtml), 'no PlayLoveToys text, country or currency in another store');
  const other = jsonLd(otherHtml);
  assert.equal(other.name, 'Other Shop in Austin, TX', 'default service name from the shop name');
  assert.equal(other.provider.name, 'Other Shop');
  assert.equal(other.provider.logo, 'https://cdn.example/files/other-logo.png?width=768', 'theme logo as provider logo');
  assert.equal(other.areaServed.address.addressCountry, 'US', 'country from the market');
  assert.equal(other.offers.priceCurrency, 'USD', 'currency from the cart');
  assert.ok(!('description' in other) && !('serviceType' in other), 'empty store texts are left out');
  assert.ok(!('audienceType' in other.audience), 'empty audience is left out');
  assert.ok(otherHtml.includes('-Service-Area-Other+Shop'), 'map alt uses the shop name');

  // PlayLoveToys texts as its templates set them: [area] becomes the city or province.
  const storeTexts = {
    country_code: 'CA',
    schema_name: 'Retail in [area]',
    schema_description: 'Serving couples across [area].',
    schema_service_type: 'E-commerce',
    schema_channel_description: 'Shipping to all of [area].',
    schema_audience: 'Couples aged 25-55',
    schema_logo: 'shopify://shop_images/square-logo.png',
  };
  const plt = jsonLd(await render({...baseSettings, ...storeTexts}, {system: {type: 'region'}, province_code: 'BC'}));
  assert.equal(plt.name, 'Retail in British Columbia, Canada');
  assert.equal(plt.description, 'Serving couples across British Columbia, Canada.');
  assert.equal(plt.serviceType, 'E-commerce');
  assert.equal(plt.availableChannel.description, 'Shipping to all of British Columbia, Canada.');
  assert.equal(plt.audience.audienceType, 'Couples aged 25-55');
  assert.equal(plt.provider.logo, 'https://cdn.example/files/square-logo.png?width=768', 'block logo wins over the theme logo');
  assert.equal(plt.areaServed.address.addressCountry, 'CA');

  return `<section class="case"><h3>Location map JSON-LD</h3>${regionHtml}</section>`;
}
