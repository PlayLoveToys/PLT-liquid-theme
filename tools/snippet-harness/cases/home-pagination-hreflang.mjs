/**
 * _theme-hreflang on the home page and on paginated listings. Locale roots have no trailing
 * slash (their canonicals are https://playlovetoys.com/es and https://playlovetoys.ca/fr),
 * and page 2+ alternates carry the same "?page=N" as the page's own canonical.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';

export default async function build({engine}) {
  const settings = storeSettings();
  const render = async (vars) => {
    const html = await engine.parseAndRender(
      "{% render '_theme-hreflang', request: request, collection: collection, current_page: current_page %}",
      {...vars, settings},
    );
    return Object.fromEntries(
      [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
    );
  };

  assert.deepEqual(await render({request: {page_type: 'index'}}), {
    'x-default': 'https://playlovetoys.com/',
    'en-US': 'https://playlovetoys.com/',
    'es-US': 'https://playlovetoys.com/es',
    'en-CA': 'https://playlovetoys.ca/',
    'fr-CA': 'https://playlovetoys.ca/fr',
  });

  const collection = {handle: 'vibrators'};
  const page1 = {
    'x-default': 'https://playlovetoys.com/collections/vibrators',
    'en-US': 'https://playlovetoys.com/collections/vibrators',
    'es-US': 'https://playlovetoys.com/es/collections/vibrators',
    'en-CA': 'https://playlovetoys.ca/collections/vibrators',
    'fr-CA': 'https://playlovetoys.ca/fr/collections/vibrators',
  };
  assert.deepEqual(await render({request: {page_type: 'collection'}, collection}), page1);
  assert.deepEqual(await render({request: {page_type: 'collection'}, collection, current_page: 1}), page1);
  assert.deepEqual(
    await render({request: {page_type: 'collection'}, collection, current_page: 2}),
    Object.fromEntries(Object.entries(page1).map(([code, url]) => [code, `${url}?page=2`])),
  );

  return '<section class="case"><h3>Home and pagination hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
