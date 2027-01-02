#!/usr/bin/env node
/**
 * Fase 6 — check:ds-authority.
 *
 * The design system owns component CSS: styles/global.css must import the DS theme, the committed
 * assets/theme.css must carry the DS markers, and no other theme CSS file may define a DS core class
 * (the bundle is the single source of those selectors; compat sheets may only reference them in
 * compound/state selectors, which this check does not flag).
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const THEME_IMPORT = 'themes/playlovetoys.css';
const REQUIRED_MARKERS = [
  'mega-menu-grid',
  'bento-grid',
  'marquee',
  'product-review',
  'predictive-search',
  'article-f-pattern',
  'plt-gradient-surface',
];

/** DS core classes whose definition may only live in assets/theme.css. */
const DS_CORE_CLASSES = [
  'plt-container',
  'plt-container--narrow',
  'plt-section-stack',
  'plt-prose',
  'plt-faq',
  'plt-section-header',
  'd-btn',
  'd-input',
  'd-label',
  'd-textarea',
  'd-alert',
  'd-collapse',
  'd-card',
  'd-table',
  'd-select',
  'd-badge',
  'd-breadcrumbs',
  'theme-headline-sm',
  'theme-headline-lg',
  'theme-headline-xl',
  'theme-headline-2xl',
  'theme-headline-3xl',
  'theme-meta',
  'theme-label-bold',
];

function walkCss(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walkCss(abs, out);
    else if (entry.name.endsWith('.css')) out.push(abs);
  }
  return out;
}

function main() {
  const violations = [];

  const globalCss = fs.readFileSync(path.join(root, 'styles', 'global.css'), 'utf8');
  if (!globalCss.includes(THEME_IMPORT)) {
    violations.push(`styles/global.css must import ${THEME_IMPORT}`);
  }

  const themeCssPath = path.join(root, 'assets', 'theme.css');
  if (!fs.existsSync(themeCssPath)) {
    violations.push('assets/theme.css is missing');
  } else {
    const themeCss = fs.readFileSync(themeCssPath, 'utf8');
    for (const marker of REQUIRED_MARKERS) {
      if (!themeCss.includes(marker)) violations.push(`assets/theme.css missing DS marker ${marker}`);
    }
  }

  const coreRe = new RegExp(`^\\s*\\.(${DS_CORE_CLASSES.map((c) => c.replaceAll('-', '\\-')).join('|')})(?=[\\s,{])`, 'm');
  const cssFiles = [...walkCss(path.join(root, 'assets')), ...walkCss(path.join(root, 'styles'))].filter(
    (f) => path.relative(root, f) !== 'assets/theme.css',
  );
  for (const file of cssFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const m = content.match(coreRe);
    if (m) {
      violations.push(`${path.relative(root, file)} defines DS core class .${m[1]} outside assets/theme.css`);
    }
  }

  if (violations.length > 0) {
    process.stderr.write(`check:ds-authority: ${violations.length} violation(s)\n`);
    for (const v of violations) process.stderr.write(`  — ${v}\n`);
    process.exit(1);
  }
  process.stdout.write(
    `check:ds-authority: ok — DS theme imported, ${REQUIRED_MARKERS.length} markers in theme.css, no DS core class defined outside the bundle (${cssFiles.length} CSS files scanned)\n`,
  );
}

main();
