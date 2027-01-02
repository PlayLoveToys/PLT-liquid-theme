#!/usr/bin/env node
/**
 * compare-theme-files — compare two copies of a theme's files (for example the live theme and a
 * candidate theme, pulled with `shopify theme pull` or exported through the Admin API) and list
 * every file that differs in content.
 *
 * Usage: node scripts/compare-theme-files.mjs <liveDir> <candidateDir>
 *
 * JSON files (templates, section groups, settings_data, locales) are compared after removing the
 * generated header comment and sorting keys, so Shopify's own re-formatting is not reported.
 * Settings that one side leaves out and the other sets to its schema default still show as a
 * difference: check those by hand. Other files are compared byte for byte. Exits 1 on any difference.
 */
import fs from 'node:fs';
import path from 'node:path';

const [liveDir, candidateDir] = process.argv.slice(2);
if (!liveDir || !candidateDir) {
  console.error('Usage: compare-theme-files.mjs <liveDir> <candidateDir>');
  process.exit(2);
}

const walk = (dir, base = dir) =>
  fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full)];
  });

const sortKeys = (value) =>
  Array.isArray(value)
    ? value.map(sortKeys)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.keys(value).sort().map((k) => [k, sortKeys(value[k])]))
      : value;

function canonical(file) {
  const raw = fs.readFileSync(file, 'utf8');
  if (!file.endsWith('.json')) return raw;
  try {
    const text = raw.replace(/^\s*\/\*[\s\S]*?\*\//, '').replace(/,(\s*[}\]])/g, '$1');
    return JSON.stringify(sortKeys(JSON.parse(text)));
  } catch {
    return raw;
  }
}

const files = [...new Set([...walk(liveDir), ...walk(candidateDir)])].sort();
let differences = 0;
for (const file of files) {
  const a = path.join(liveDir, file);
  const b = path.join(candidateDir, file);
  if (!fs.existsSync(a) || !fs.existsSync(b)) {
    differences++;
    console.log(`${fs.existsSync(a) ? 'only live     ' : 'only candidate'} ${file}`);
  } else if (canonical(a) !== canonical(b)) {
    differences++;
    console.log(`DIFF           ${file}`);
  }
}
console.log(`compare-theme-files: ${files.length - differences}/${files.length} identical`);
process.exit(differences ? 1 : 0);
