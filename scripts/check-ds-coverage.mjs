#!/usr/bin/env node
/**
 * Fase 6 — check:ds-coverage.
 *
 * Every registry card with status `migrated` must be ratcheted: its source file has to be a key of
 * GUARDED_FILES in scripts/check-no-legacy.mjs, so the migration cannot silently regress. (Cards that stay
 * `partial` keep their partial guards; retired assets are covered by check:no-legacy itself.)
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function guardedFileKeys(noLegacySource) {
  const start = noLegacySource.indexOf('const GUARDED_FILES = {');
  const end = noLegacySource.indexOf('\n};', start);
  const block = noLegacySource.slice(start, end);
  const keys = new Set();
  for (const m of block.matchAll(/^  '([^']+)':\s*(?:\/|DAWN_IN)/gm)) keys.add(m[1]);
  // Object.fromEntries(['a', 'b'].map((name) => [`sections/main-${name}.liquid`, ...])) spreads.
  for (const m of block.matchAll(/\[((?:'[^']+',?\s*)+)\]\.map\(\(name\) => \[\s*`([^`]+)`/g)) {
    for (const name of m[1].matchAll(/'([^']+)'/g)) keys.add(m[2].replace('${name}', name[1]));
  }
  return keys;
}

function main() {
  const noLegacy = fs.readFileSync(path.join(root, 'scripts', 'check-no-legacy.mjs'), 'utf8');
  const guarded = guardedFileKeys(noLegacy);

  const registry = JSON.parse(fs.readFileSync(path.join(root, 'docs', 'ds-migration-registry.json'), 'utf8'));
  const cards = registry.components.filter((c) => c && typeof c === 'object' && c.id);
  const migrated = cards.filter((c) => c.status === 'migrated');

  const violations = [];
  for (const card of migrated) {
    const source = String(card.source ?? '').split(' (')[0].trim();
    if (!source) {
      violations.push(`${card.id}: migrated card without source`);
      continue;
    }
    if (!fs.existsSync(path.join(root, source))) {
      violations.push(`${card.id}: source ${source} missing`);
      continue;
    }
    if (!guarded.has(source)) {
      violations.push(`${card.id}: migrated (${source}) is not in GUARDED_FILES of check-no-legacy`);
    }
  }

  if (violations.length > 0) {
    process.stderr.write(`check:ds-coverage: ${violations.length} violation(s)\n`);
    for (const v of violations) process.stderr.write(`  — ${v}\n`);
    process.exit(1);
  }
  process.stdout.write(
    `check:ds-coverage: ok — ${migrated.length}/${cards.length} cards migrated, every migrated source guarded in check-no-legacy (${guarded.size} guarded files)\n`,
  );
}

main();
