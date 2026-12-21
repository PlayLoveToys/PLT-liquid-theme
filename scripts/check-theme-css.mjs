#!/usr/bin/env node
/**
 * Guard against a stale assets/theme.css after design-system playlovetoys
 * owns component CSS (mega-menu, bento, …). Fail closed when global.css
 * imports playlovetoys but the compiled bundle is missing required markers.
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { remToPx } from './ds-rem-to-px.mjs';
import { withCustomStyle } from './append-custom-style.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const globalCssPath = path.join(root, 'styles', 'global.css');
const themeCssPath = path.join(root, 'assets', 'theme.css');

const THEME_IMPORT = 'themes/playlovetoys.css';

/** Markers that must appear when playlovetoys (via DS base.css) is the theme source. */
const REQUIRED_MARKERS = [
  'mega-menu-grid',
  'bento-grid',
  'marquee',
  'product-review',
  'predictive-search',
  'article-f-pattern',
  // Header/footer gradient lives only in the DS; a build from a stale node_modules drops it.
  'plt-gradient-surface',
];

const globalCss = fs.readFileSync(globalCssPath, 'utf8');
if (!globalCss.includes(THEME_IMPORT)) {
  process.stderr.write(`check-theme-css: styles/global.css must import ${THEME_IMPORT}
`);
  process.exit(1);
}

if (!fs.existsSync(themeCssPath)) {
  process.stderr.write('check-theme-css: assets/theme.css is missing\n');
  process.exit(1);
}

const themeCss = fs.readFileSync(themeCssPath, 'utf8');
const missing = REQUIRED_MARKERS.filter((marker) => !themeCss.includes(marker));

if (missing.length > 0) {
  process.stderr.write(
    'check-theme-css: assets/theme.css is stale or incomplete after playlovetoys import.\n' +
      `Missing markers: ${missing.join(', ')}\n` +
      'Run: npm run build:css\n',
  );
  process.exit(1);
}

// The committed bundle must be exactly what the canonical sources compile to.
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-css-'));
const fresh = path.join(outDir, 'theme.css');
try {
  execFileSync(
    path.join(root, 'node_modules', '.bin', 'tailwindcss'),
    ['-i', 'styles/global.css', '-o', fresh, '--minify'],
    {cwd: root, stdio: 'ignore'},
  );
  if (withCustomStyle(remToPx(fs.readFileSync(fresh, 'utf8'))) !== themeCss) {
    process.stderr.write(
      'check-theme-css: assets/theme.css differs from a fresh build. Run: npm run build:css\n',
    );
    process.exitCode = 1;
  }
} finally {
  fs.rmSync(outDir, {recursive: true, force: true});
}
if (process.exitCode) process.exit();

process.stdout.write(
  `check-theme-css: ok (${REQUIRED_MARKERS.length} markers present)\n`,
);
