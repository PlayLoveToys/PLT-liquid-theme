#!/usr/bin/env node
/**
 * compare-theme-pages — render the same storefront URLs with two themes of one store and report
 * every difference in what shoppers and search engines get.
 *
 * Usage:
 *   node scripts/compare-theme-pages.mjs --domains shop.example,shop.example.ca \
 *     --candidate <themeId> [--live <themeId>] [--per-sitemap 3] [--urls extra1,extra2] [--out dir]
 *
 * --live defaults to the published theme (no preview parameter). URLs are sampled from each
 * domain's /sitemap.xml (the first N entries of every child sitemap, plus their hreflang
 * alternates), the home page of each domain and a path that must 404. Nothing here is specific to
 * one store: the store is whatever the domains serve.
 *
 * For each URL it compares, after normalising theme-specific asset paths: <title>, meta
 * description, meta robots, canonical, hreflang alternates, JSON-LD, H1s, the visible text of the
 * page (preview bar removed) and the HTTP status. Screenshots at 500 and 1440 px are saved side by
 * side in --out for a visual check. Exits 1 when any field differs.
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, value, index, all) => {
    if (value.startsWith('--')) pairs.push([value.slice(2), all[index + 1]?.startsWith('--') ? 'true' : all[index + 1]]);
    return pairs;
  }, []),
);
const domains = (args.domains || '').split(',').map((d) => d.trim()).filter(Boolean);
const candidate = args.candidate;
const live = args.live || '';
const perSitemap = Number(args['per-sitemap'] || 3);
const extra = (args.urls || '').split(',').map((u) => u.trim()).filter(Boolean);
const outDir = args.out || 'theme-compare';
if (!domains.length || !candidate) {
  console.error('Usage: compare-theme-pages.mjs --domains a.com,b.ca --candidate <themeId> [--live <themeId>]');
  process.exit(2);
}

const WIDTHS = [500, 1440];
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
const alternates = (xml) => [...xml.matchAll(/<xhtml:link[^>]+href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));

async function sampleUrls(domain) {
  const urls = new Set([`https://${domain}/`, `https://${domain}/theme-compare-missing-page-404`]);
  const index = await fetch(`https://${domain}/sitemap.xml`).then((r) => (r.ok ? r.text() : ''));
  for (const child of locs(index)) {
    const xml = await fetch(child).then((r) => (r.ok ? r.text() : ''));
    const entries = xml.split('<url>').slice(1, perSitemap + 1);
    for (const entry of entries) {
      for (const u of [...locs(entry), ...alternates(entry)]) if (new URL(u).hostname === domain) urls.add(u);
    }
  }
  return [...urls];
}

const normalise = (value) =>
  String(value ?? '')
    .replace(/\/t\/\d+\//g, '/t/N/')
    .replace(/[?&]v=\d+/g, '')
    .replace(/preview_theme_id=\d+&?/g, '')
    .replace(/\s+/g, ' ')
    .trim();

async function snapshot(context, url, themeId, label, slug) {
  const page = await context.newPage();
  const target = new URL(url);
  if (themeId) target.searchParams.set('preview_theme_id', themeId);
  await page.setViewportSize({width: WIDTHS[1], height: 900});
  // The final response after redirects (a preview link redirects once to set its cookie).
  const response = await page.goto(target.href, {waitUntil: 'networkidle', timeout: 60000}).catch(() => null);
  const status = response ? response.status() : 0;
  const data = await page.evaluate(() => {
    document.querySelectorAll('#preview-bar-iframe, #PBarNextFrameWrapper, [id^="shopify-pc__banner"]').forEach((e) => e.remove());
    const attr = (sel, name) => [...document.querySelectorAll(sel)].map((e) => e.getAttribute(name));
    return {
      title: document.title,
      description: attr('meta[name="description"]', 'content'),
      robots: attr('meta[name="robots"]', 'content'),
      canonical: attr('link[rel="canonical"]', 'href'),
      hreflang: [...document.querySelectorAll('link[rel="alternate"][hreflang]')]
        .map((e) => `${e.getAttribute('hreflang')} ${e.getAttribute('href')}`)
        .sort(),
      jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((e) => {
        try {
          return JSON.stringify(JSON.parse(e.textContent));
        } catch {
          return `UNPARSABLE ${e.textContent.trim().slice(0, 200)}`;
        }
      }),
      h1: [...document.querySelectorAll('h1')].map((e) => e.innerText),
      text: document.body ? document.body.innerText : '',
    };
  });
  for (const width of WIDTHS) {
    await page.setViewportSize({width, height: 900});
    await page.screenshot({path: path.join(outDir, `${slug}.${width}.${label}.png`), fullPage: true}).catch(() => {});
  }
  await page.close();
  const flat = Object.fromEntries(
    Object.entries({status, ...data}).map(([k, v]) => [k, Array.isArray(v) ? v.map(normalise) : normalise(v)]),
  );
  return flat;
}

function diffFields(a, b) {
  const out = [];
  for (const key of Object.keys(a)) {
    const left = JSON.stringify(a[key]);
    const right = JSON.stringify(b[key]);
    if (left === right) continue;
    if (key === 'text') {
      const la = a.text.split(/(?<=[.!?]) /);
      const lb = new Set(b.text.split(/(?<=[.!?]) /));
      const onlyLive = la.filter((s) => !lb.has(s)).slice(0, 5);
      const sa = new Set(la);
      const onlyCandidate = b.text.split(/(?<=[.!?]) /).filter((s) => !sa.has(s)).slice(0, 5);
      out.push({field: key, live: onlyLive, candidate: onlyCandidate});
    } else out.push({field: key, live: a[key], candidate: b[key]});
  }
  return out;
}

fs.mkdirSync(outDir, {recursive: true});
const urls = [...new Set([...(await Promise.all(domains.map(sampleUrls))).flat(), ...extra])];
console.log(`compare-theme-pages: ${urls.length} URL(s), live=${live || 'published'} candidate=${candidate}`);

const browser = await chromium.launch();
const report = [];
for (const [i, url] of urls.entries()) {
  const slug = String(i).padStart(3, '0') + '-' + url.replace(/^https:\/\//, '').replace(/[^a-z0-9]+/gi, '_').slice(0, 80);
  const liveContext = await browser.newContext();
  const candidateContext = await browser.newContext();
  const [a, b] = await Promise.all([
    snapshot(liveContext, url, live, 'live', slug),
    snapshot(candidateContext, url, candidate, 'candidate', slug),
  ]);
  await liveContext.close();
  await candidateContext.close();
  const differences = diffFields(a, b);
  report.push({url, same: differences.length === 0, differences});
  console.log(`${differences.length ? 'DIFF' : 'same'} ${url}${differences.length ? ' → ' + differences.map((d) => d.field).join(', ') : ''}`);
  for (const d of differences) {
    console.log(`     ${d.field}\n       live:      ${JSON.stringify(d.live).slice(0, 400)}\n       candidate: ${JSON.stringify(d.candidate).slice(0, 400)}`);
  }
}
await browser.close();

fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
const failed = report.filter((r) => !r.same);
console.log(`compare-theme-pages: ${report.length - failed.length}/${report.length} identical; report in ${outDir}/report.json`);
process.exit(failed.length ? 1 : 0);
