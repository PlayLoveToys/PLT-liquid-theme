/**
 * Service area index pages belong to one market: the Canada index (template page.our-locations)
 * declares only playlovetoys.ca alternates and is noindexed elsewhere; the US index (template
 * page.locations) declares only playlovetoys.com alternates and is noindexed elsewhere. Other
 * pages keep the five alternates.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';

export default async function build({engine}) {
  const settings = storeSettings();
  const render = async (handle, suffix, host) => {
    const html = await engine.parseAndRender(
      "{% render '_theme-hreflang', request: request, page: page, template: template %}",
      {settings, request: {page_type: 'page', host}, page: {handle}, template: {suffix}},
    );
    return {
      alternates: Object.fromEntries(
        [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
      ),
      noindex: /noindex/.test(html),
    };
  };

  const us = {
    'x-default': 'https://playlovetoys.com/pages/locations',
    'en-US': 'https://playlovetoys.com/pages/locations',
    'es-US': 'https://playlovetoys.com/es/pages/locations',
  };
  assert.deepEqual(await render('locations', 'locations', 'playlovetoys.com'), {alternates: us, noindex: false});
  assert.deepEqual(await render('locations', 'locations', 'playlovetoys.ca'), {alternates: us, noindex: true});

  const ca = {
    'x-default': 'https://playlovetoys.ca/pages/our-locations',
    'en-CA': 'https://playlovetoys.ca/pages/our-locations',
    'fr-CA': 'https://playlovetoys.ca/fr/pages/our-locations',
  };
  assert.deepEqual(await render('our-locations', 'our-locations', 'playlovetoys.ca'), {alternates: ca, noindex: false});
  assert.deepEqual(await render('our-locations', 'our-locations', 'playlovetoys.com'), {alternates: ca, noindex: true});

  const other = await render('about-us', null, 'playlovetoys.com');
  assert.equal(Object.keys(other.alternates).length, 5);
  assert.equal(other.noindex, false);

  return '<section class="case"><h3>Service area index hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
