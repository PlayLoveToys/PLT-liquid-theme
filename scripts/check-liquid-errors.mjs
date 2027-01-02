#!/usr/bin/env node
/**
 * Checks a fixed smoke set of live storefront URLs for Shopify Liquid render errors.
 * CI runs --self-test; run without flags after a production promotion.
 *
 *   npm run check:liquid-errors                 # live stores
 *   npm run check:liquid-errors -- --self-test  # offline fixtures
 */
import assert from 'node:assert/strict';

const STORES = [
  {name: 'ca', origin: 'https://playlovetoys.ca', locales: ['', '/fr']},
  {name: 'com', origin: 'https://playlovetoys.com', locales: ['', '/es']},
];

const PATHS = [
  '/',
  '/collections/all',
  '/products/lovense-solace-pro-ai-thrusting-stroker',
  '/search?q=toy',
  '/cart',
  '/pages/canada-location/toronto',
  '/blogs/playful-connect',
];

export function buildUrls() {
  return STORES.flatMap((store) =>
    store.locales.flatMap((locale) =>
      PATHS.map((pathname) => ({
        store: store.name,
        locale: locale || 'default',
        url: `${store.origin}${locale}${pathname}`,
      })),
    ),
  );
}

export function findLiquidErrors(html) {
  return [...html.matchAll(/Liquid\s+(?:syntax\s+)?error[^<]*/gi)].map((match) => match[0].trim());
}

async function get(url, attempt = 1) {
  try {
    const response = await fetch(url, {
      redirect: 'manual',
      headers: {'accept-language': ''},
      signal: AbortSignal.timeout(30000),
    });
    if ((response.status === 429 || response.status >= 500) && attempt < 3) {
      throw new Error(`HTTP ${response.status}`);
    }
    return {status: response.status, body: await response.text()};
  } catch (error) {
    if (attempt >= 3) return {status: 0, body: '', error: error.message};
    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    return get(url, attempt + 1);
  }
}

async function run() {
  const failures = [];
  for (const target of buildUrls()) {
    const {status, body, error} = await get(target.url);
    if (status !== 200) {
      failures.push(`${target.store}/${target.locale} ${target.url}: ${error ?? `HTTP ${status}`}`);
      continue;
    }
    for (const message of findLiquidErrors(body)) {
      failures.push(`${target.store}/${target.locale} ${target.url}: ${message}`);
    }
  }

  for (const failure of failures) console.error(`check:liquid-errors: ${failure}`);
  console.log(`check:liquid-errors: ${buildUrls().length} URLs, ${failures.length} problem(s)`);
  if (failures.length > 0) process.exitCode = 1;
}

function selfTest() {
  assert.deepEqual(findLiquidErrors('<html><body>OK</body></html>'), []);
  assert.deepEqual(findLiquidErrors('<p>Liquid error: template failed</p>'), ['Liquid error: template failed']);
  assert.deepEqual(findLiquidErrors('<p>Liquid syntax error: unexpected endif</p>'), ['Liquid syntax error: unexpected endif']);
  assert.equal(buildUrls().length, 28);
  assert.ok(buildUrls().some(({url}) => url === 'https://playlovetoys.ca/fr/products/lovense-solace-pro-ai-thrusting-stroker'));
  assert.ok(buildUrls().some(({url}) => url === 'https://playlovetoys.com/es/blogs/playful-connect'));
  console.log('check:liquid-errors: self-test OK');
}

if (process.argv.includes('--self-test')) selfTest();
else await run();
