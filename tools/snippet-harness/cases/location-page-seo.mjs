/**
 * /pages/canada-location/ city pages: Canadian alternates, noindex off playlovetoys.ca, and
 * headings that come from the (translatable) metaobject fields. Live content is checked by
 * scripts/check-location-pages.mjs.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const theme = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export default async function build({engine}) {
  const settings = storeSettings();
  const render = (host) =>
    engine.parseAndRender("{% render '_theme-hreflang', request: request, metaobject: metaobject %}", {
      settings,
      request: {page_type: 'metaobject', host},
      metaobject: {system: {type: 'location_page', handle: 'whitehorse'}},
    });
  const alternates = (html) =>
    Object.fromEntries(
      [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
    );
  const page = 'pages/canada-location/whitehorse';
  const expected = {
    'x-default': `https://playlovetoys.ca/${page}`,
    'en-CA': `https://playlovetoys.ca/${page}`,
    'fr-CA': `https://playlovetoys.ca/fr/${page}`,
  };

  const ca = await render('playlovetoys.ca');
  assert.deepEqual(alternates(ca), expected);
  assert.doesNotMatch(ca, /noindex/);

  const us = await render('playlovetoys.com');
  assert.deepEqual(alternates(us), expected);
  assert.match(us, /<meta name="robots" content="noindex, follow">/);

  const template = fs.readFileSync(path.join(theme, 'templates', 'metaobject', 'location_page.json'), 'utf8');
  for (const [setting, field] of [['title', 'header1'], ['subtitle', 'header2']]) {
    assert.ok(
      template.includes(`"${setting}": "{{ closest.metaobject.location_page.${field}.value }}"`),
      `location_page.json: ${setting} must come from the ${field} field`,
    );
  }

  return '<section class="case"><h3>City page SEO</h3><p>Head tags and template wiring; see assertions.</p></section>';
}
