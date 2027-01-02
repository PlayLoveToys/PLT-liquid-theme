#!/usr/bin/env node
/**
 * The design system is authored for 1rem = 16px, but this theme's root is Dawn's
 * 62.5% scale (10–12px), so every DS rem rendered at 62–75% size (EX-4). Rewriting
 * the compiled bundle to px pins DS components to their designed size without
 * touching Dawn's rem CSS.
 * shortcut: px ignores the browser's default font-size preference; drop this step when the root goes to 100% (WP-10).
 *
 * Usage: node scripts/ds-rem-to-px.mjs <file.css>   (rewrites in place)
 *        node scripts/ds-rem-to-px.mjs --self-test
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// `rem` followed by `\` is inside an escaped Tailwind selector (`.px-\[4\.5rem\]`): leave it.
const REM = /(?<![\w.])(\d*\.?\d+)rem(?![\w\\-])/g;

export function remToPx(css) {
  return css.replace(REM, (_, n) => `${+(Number(n) * 16).toFixed(4)}px`);
}

function selfTest() {
  const cases = [
    ['.a{font-size:.875rem}', '.a{font-size:14px}'],
    ['.a{margin:-0.5rem 1.25rem}', '.a{margin:-8px 20px}'],
    ['clamp(1.0625rem,calc(1.0417rem + .1042vw),1.125rem)', 'clamp(17px,calc(16.6672px + .1042vw),18px)'],
    ['@media (width>=40rem){}', '@media (width>=640px){}'],
    ['.px-\\[4\\.5rem\\]{padding:4.5rem}', '.px-\\[4\\.5rem\\]{padding:72px}'],
    ['.py-\\[18rem\\]{x:0}', '.py-\\[18rem\\]{x:0}'],
    ['--text-xs--line-height:calc(1/.75)', '--text-xs--line-height:calc(1/.75)'],
  ];
  for (const [input, want] of cases) {
    const got = remToPx(input);
    if (got !== want) throw new Error(`ds-rem-to-px: ${input} -> ${got}, want ${want}`);
  }
  process.stdout.write(`ds-rem-to-px: self-test ok (${cases.length} cases)\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  if (arg === '--self-test') selfTest();
  else if (arg) fs.writeFileSync(arg, remToPx(fs.readFileSync(arg, 'utf8')));
  else {
    process.stderr.write('usage: ds-rem-to-px.mjs <file.css> | --self-test\n');
    process.exit(1);
  }
}
