#!/usr/bin/env node
/**
 * Appends assets/a-plt-custom-style.css to the compiled bundle, so the storefront loads one
 * render-blocking stylesheet instead of two (PageSpeed mobile, Dec 2026: the extra request cost
 * ~160 ms before first paint). Runs after ds-rem-to-px on purpose: these rules are written for
 * Dawn's 62.5% rem scale, and converting them to px would change their rendered size.
 * The rules stay unlayered, as they were when the file loaded on its own after theme.css.
 * assets/a-plt-custom-style.css stays the source of truth (the snippet harness reads it).
 *
 * Usage: node scripts/append-custom-style.mjs <file.css>   (rewrites in place)
 *        node scripts/append-custom-style.mjs --self-test
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CUSTOM = path.join(root, 'assets', 'a-plt-custom-style.css');
const MARKER = '/* a-plt-custom-style.css: unlayered, Dawn rem scale (scripts/append-custom-style.mjs) */';

export function withCustomStyle(css, custom = fs.readFileSync(CUSTOM, 'utf8')) {
  return `${css.replace(/\s+$/, '')}\n${MARKER}\n${custom.trim()}\n`;
}

function selfTest() {
  const got = withCustomStyle('.a{b:c}\n', '.x{font-size:1.2rem}\n');
  const want = `.a{b:c}\n${MARKER}\n.x{font-size:1.2rem}\n`;
  if (got !== want) throw new Error(`append-custom-style: got ${JSON.stringify(got)}`);
  process.stdout.write('append-custom-style: self-test ok\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  if (arg === '--self-test') selfTest();
  else if (arg) fs.writeFileSync(arg, withCustomStyle(fs.readFileSync(arg, 'utf8')));
  else {
    process.stderr.write('usage: append-custom-style.mjs <file.css> | --self-test\n');
    process.exit(1);
  }
}
