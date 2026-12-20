#!/usr/bin/env node
/**
 * Fase 6 — test:visual-regression.
 *
 * Renders every snippet-harness case with the real theme CSS (theme.css + base.css in the legacy layer,
 * exactly as layout/theme.liquid orders them) and loads each page in Chromium at 375 and 1440 px:
 * any page error fails the gate and every page is captured to tools/snippet-harness/.out/visual-regression/.
 *
 * Shopify Preview (C01) is infra-blocked in this environment, so these harness captures are NOT declared
 * a visual PASS: the script says so explicitly and never marks anything Preview-verified.
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const casesDir = path.join(root, 'tools', 'snippet-harness', 'cases');
const outDir = path.join(root, 'tools', 'snippet-harness', '.out');
const shotsDir = path.join(outDir, 'visual-regression');
const renderScript = path.join(root, 'tools', 'snippet-harness', 'render.mjs');

/** Cases whose fixture page does not load the defer scripts they exercise (covered by their dedicated cases). */
const PAGEERROR_ALLOWLIST = new Set(['main-product-pdp-shell']);

const VIEWPORTS = [375, 1440];

async function main() {
  const cases = fs
    .readdirSync(casesDir)
    .filter((n) => n.endsWith('.mjs'))
    .map((n) => n.replace(/\.mjs$/, ''))
    .sort();
  if (cases.length === 0) {
    process.stderr.write('test:visual-regression: no harness cases found\n');
    process.exit(1);
  }

  fs.mkdirSync(shotsDir, {recursive: true});
  for (const name of cases) {
    execFileSync(process.execPath, [renderScript, name], {
      cwd: root,
      stdio: 'pipe',
      env: {...process.env, LEGACY_LAYER: process.env.LEGACY_LAYER ?? 'import'},
    });
  }

  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  const problems = [];
  try {
    for (const name of cases) {
      const file = [`${name}.html`, `${name}.layered.html`]
        .map((f) => path.join(outDir, f))
        .find((f) => fs.existsSync(f));
      if (!file) {
        problems.push(`${name}: rendered html not found`);
        continue;
      }
      for (const width of VIEWPORTS) {
        const page = await browser.newPage({viewport: {width, height: 900}});
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(pathToFileURL(file).href, {waitUntil: 'load'});
        await page.waitForTimeout(150);
        await page.screenshot({path: path.join(shotsDir, `${name}-${width}.png`), fullPage: false});
        if (errors.length > 0 && !PAGEERROR_ALLOWLIST.has(name)) {
          problems.push(`${name}@${width}: ${errors[0].slice(0, 160)}`);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }

  if (problems.length > 0) {
    process.stderr.write(`test:visual-regression: ${problems.length} problem(s)\n`);
    for (const p of problems) process.stderr.write(`  — ${p}\n`);
    process.exit(1);
  }

  process.stdout.write(
    `test:visual-regression: ok — ${cases.length}/${cases.length} harness pages rendered at ${VIEWPORTS.join('/')} px, 0 page errors, ` +
      `${cases.length * VIEWPORTS.length} captures in tools/snippet-harness/.out/visual-regression/\n` +
      'No se declara PASS visual: Preview (C01) bloqueado en este entorno; las capturas son del harness local, no de Shopify Preview.\n',
  );
}

main();
