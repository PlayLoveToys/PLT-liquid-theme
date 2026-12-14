#!/usr/bin/env node
/**
 * Checks every /pages/canada-location/ city page on the live storefront (English and French),
 * discovered through the sitemaps. Needs network access; only --self-test runs in CI.
 *
 *   npm run check:location-pages                 # all pages
 *   npm run check:location-pages -- --limit 5    # first 5 cities
 *   npm run check:location-pages -- --self-test  # offline fixtures
 */
import assert from 'node:assert/strict';

const ORIGIN = 'https://playlovetoys.ca';
const NOINDEX_ORIGIN = 'https://playlovetoys.com';
const SEGMENT = '/pages/canada-location/';

const decode = (text) =>
  text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const attr = (tag, name) => decode(tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? '');
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? [];

export function parsePage(html) {
  const markup = html.replace(/<!--[\s\S]*?-->/g, '');
  const metas = tags(markup, 'meta');
  const links = tags(markup, 'link');
  return {
    lang: attr(tags(markup, 'html')[0] ?? '', 'lang'),
    title: decode(markup.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ''),
    description: attr(metas.find((tag) => attr(tag, 'name') === 'description') ?? '', 'content'),
    noindex: metas.some((tag) => attr(tag, 'name') === 'robots' && attr(tag, 'content').includes('noindex')),
    canonical: attr(links.find((tag) => attr(tag, 'rel') === 'canonical') ?? '', 'href'),
    alternates: Object.fromEntries(
      links.filter((tag) => attr(tag, 'hreflang')).map((tag) => [attr(tag, 'hreflang'), attr(tag, 'href')]),
    ),
    h1: [...markup.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => decode(m[1].replace(/<[^>]*>/g, ' '))),
    jsonLd: [...markup.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]),
  };
}

/** Problems of one indexable .ca page. `locale` is 'en' or 'fr'. */
export function pageProblems(page, handle, locale) {
  const en = `${ORIGIN}${SEGMENT}${handle}`;
  const fr = `${ORIGIN}/fr${SEGMENT}${handle}`;
  const self = locale === 'fr' ? fr : en;
  const problems = [];
  if (!page.lang.startsWith(locale)) problems.push(`html lang is "${page.lang}"`);
  if (!page.title) problems.push('no title');
  if (!page.description) problems.push('no meta description');
  if (page.noindex) problems.push('noindex');
  if (page.canonical !== self) problems.push(`canonical is "${page.canonical}"`);
  for (const [code, url] of [['x-default', en], ['en-CA', en], ['fr-CA', fr]]) {
    if (page.alternates[code] !== url) problems.push(`hreflang ${code} is "${page.alternates[code] ?? ''}"`);
  }
  if (page.h1.length !== 1 || !page.h1[0]) problems.push(`expected one non-empty H1, found ${JSON.stringify(page.h1)}`);
  if (page.jsonLd.length === 0) problems.push('no JSON-LD');
  for (const block of page.jsonLd) {
    try {
      JSON.parse(block);
    } catch {
      problems.push('invalid JSON-LD');
    }
  }
  return problems;
}

/** The French page must not repeat the English title, H1 or meta description. */
export function translationProblems(en, fr) {
  return ['title', 'h1', 'description']
    .filter((key) => String(en[key]) && String(en[key]) === String(fr[key]))
    .map((key) => `French ${key} is still the English one`);
}

async function get(url, attempt = 1) {
  try {
    // An empty accept-language keeps Shopify from geo-redirecting visitors outside Canada to .com.
    const response = await fetch(url, {
      redirect: 'manual',
      headers: {'accept-language': ''},
      signal: AbortSignal.timeout(30000),
    });
    if ((response.status === 429 || response.status >= 500) && attempt < 5) throw new Error(`HTTP ${response.status}`);
    return {status: response.status, body: await response.text()};
  } catch (error) {
    if (attempt >= 5) return {status: 0, body: '', error: error.message};
    await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    return get(url, attempt + 1);
  }
}

async function sitemapHandles(prefix) {
  const url = `${ORIGIN}${prefix}/sitemap_metaobject_pages_1.xml`;
  const {status, body} = await get(url);
  assert.equal(status, 200, `${url} returned ${status}`);
  return [...body.matchAll(/<loc>([^<]*)<\/loc>/g)]
    .map((match) => decode(match[1]))
    .filter((loc) => loc.startsWith(`${ORIGIN}${prefix}${SEGMENT}`))
    .map((loc) => loc.slice(`${ORIGIN}${prefix}${SEGMENT}`.length));
}

async function run(limit) {
  const english = await sitemapHandles('');
  const french = await sitemapHandles('/fr');
  assert.ok(english.length > 0, 'no city pages found in the sitemap');
  const failures = [];
  for (const handle of english.filter((h) => !french.includes(h))) failures.push(`${handle}: missing from the French sitemap`);
  for (const handle of french.filter((h) => !english.includes(h))) failures.push(`${handle}: missing from the English sitemap`);

  const handles = english.slice(0, limit);
  const titles = new Map();
  let next = 0;
  const worker = async () => {
    while (next < handles.length) {
      const handle = handles[next++];
      const pages = {};
      for (const [locale, prefix] of [['en', ''], ['fr', '/fr']]) {
        const {status, body, error} = await get(`${ORIGIN}${prefix}${SEGMENT}${handle}`);
        if (status !== 200) {
          failures.push(`${handle} [${locale}]: ${error ?? `HTTP ${status}`}`);
          continue;
        }
        pages[locale] = parsePage(body);
        for (const problem of pageProblems(pages[locale], handle, locale)) failures.push(`${handle} [${locale}]: ${problem}`);
        const key = `${locale}:${pages[locale].title}`;
        if (titles.has(key)) failures.push(`${handle} [${locale}]: same title as ${titles.get(key)}`);
        titles.set(key, handle);
      }
      if (pages.en && pages.fr) {
        for (const problem of translationProblems(pages.en, pages.fr)) failures.push(`${handle}: ${problem}`);
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);

  // The US domain serves the same pages and must keep them out of the index.
  for (const handle of handles.slice(0, 3)) {
    const {status, body} = await get(`${NOINDEX_ORIGIN}${SEGMENT}${handle}`);
    if (status !== 200) failures.push(`${handle}: HTTP ${status} on ${NOINDEX_ORIGIN}`);
    else if (!parsePage(body).noindex) failures.push(`${handle}: indexable on ${NOINDEX_ORIGIN}`);
  }

  for (const failure of failures.sort()) console.error(`check:location-pages: ${failure}`);
  console.log(`check:location-pages: ${handles.length} cities × 2 languages, ${failures.length} problem(s)`);
  if (failures.length > 0) process.exitCode = 1;
}

function selfTest() {
  const url = (prefix) => `${ORIGIN}${prefix}${SEGMENT}x`;
  const fixture = (lang, prefix, heading) => `<html lang="${lang}"><head>
    <title>${heading} &amp; co</title><meta name="description" content="${heading} description">
    <link rel="canonical" href="${url(prefix)}">
    <link rel="alternate" hreflang="x-default" href="${url('')}">
    <link rel="alternate" hreflang="en-CA" href="${url('')}">
    <link rel="alternate" hreflang="fr-CA" href="${url('/fr')}">
    <script type="application/ld+json">{"@type":"Store"}</script></head>
    <body><h1 class="t">${heading}</h1></body></html>`;
  const en = parsePage(fixture('en', '', 'Shop'));
  const fr = parsePage(fixture('fr', '/fr', 'Boutique'));
  assert.equal(en.title, 'Shop & co');
  assert.deepEqual(pageProblems(en, 'x', 'en'), []);
  assert.deepEqual(pageProblems(fr, 'x', 'fr'), []);
  assert.deepEqual(translationProblems(en, fr), []);
  assert.equal(translationProblems(en, en).length, 3);

  const broken = parsePage(
    fixture('en', '', '').replace('<h1 class="t"></h1>', '').replace('{"@type":"Store"}', '{').replace('<head>', '<head><meta name="robots" content="noindex, follow">'),
  );
  const problems = pageProblems(broken, 'x', 'en').join('; ');
  for (const expected of ['noindex', 'H1', 'invalid JSON-LD']) assert.match(problems, new RegExp(expected));
  console.log('check:location-pages: self-test OK');
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  selfTest();
} else {
  const limitAt = args.indexOf('--limit');
  await run(limitAt === -1 ? Infinity : Number(args[limitAt + 1]));
}
