#!/usr/bin/env node
/**
 * Brings theme code from a source branch (usually `main`) into a store branch
 * (`store/<name>`) while keeping that store's data.
 *
 * A store branch is connected to one store's theme through Shopify's GitHub
 * integration, which syncs both ways. Its JSON templates, section groups,
 * settings_data and the locale strings the store edited are the store's data;
 * everything else is theme code and follows the source branch.
 *
 * Run it from a checkout of the store branch with the source ref fetched:
 *
 *   node sync-store-branch.mjs --source origin/main [--report out.md] [--no-commit]
 *
 * What it does:
 *  1. `git merge --no-ff --no-commit -X theirs <source>`: code follows the source.
 *  2. Store data files that exist on the store branch are restored as they are
 *     there: templates/**\/*.json, sections/*.json, config/settings_data.json.
 *     Store data files that only the source has (a new template) come in.
 *  3. Locale files (locales/*.json, not *.schema.json) take the source's file,
 *     then every string the store branch changed since the merge base, then the
 *     overrides in tooling/store-sync/locale-overrides.json on the store branch
 *     (`{ "<locale file>": { "<dotted.key>": "text" } }`), for strings the store
 *     owns even where its value equals the merge base.
 *  4. Commits the merge (unless --no-commit) and writes a short report.
 *
 * Exit code 0 with "no changes" when the store branch already has the source's code.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const OVERRIDES_PATH = 'tooling/store-sync/locale-overrides.json';
const SHOPIFY_HEADER = /^\/\*[\s\S]*?\*\/\s*/;

export function isStoreData(file) {
  if (file === 'config/settings_data.json') return true;
  if (/^templates\/.+\.json$/.test(file)) return true;
  if (/^sections\/[^/]+\.json$/.test(file)) return true;
  return false;
}

export function isLocaleStrings(file) {
  return /^locales\/[^/]+\.json$/.test(file) && !file.endsWith('.schema.json');
}

function git(args, opts = {}) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
}

function gitOk(args) {
  try {
    git(args);
    return true;
  } catch {
    return false;
  }
}

function show(ref, file) {
  try {
    return git(['show', `${ref}:${file}`]);
  } catch {
    return null;
  }
}

/** Shopify accepts trailing commas in theme JSON; JSON.parse does not. */
export function stripTrailingCommas(text) {
  let out = '';
  let inString = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      out += ch;
      if (ch === '\\') out += text[++i] ?? '';
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    if (ch === ',') {
      let j = i + 1;
      while (j < text.length && /\s/.test(text[j])) j += 1;
      if (text[j] === '}' || text[j] === ']') continue;
    }
    out += ch;
  }
  return out;
}

function parseShopifyJson(source) {
  if (source == null) return null;
  const header = (source.match(SHOPIFY_HEADER) || [''])[0];
  return { header, data: JSON.parse(stripTrailingCommas(source.slice(header.length))) };
}

function flatten(obj, prefix = '', out = new Map()) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out.set(key, v);
  }
  return out;
}

function setPath(obj, dotted, value) {
  const parts = dotted.split('.');
  let cur = obj;
  for (const p of parts.slice(0, -1)) {
    if (!cur[p] || typeof cur[p] !== 'object' || Array.isArray(cur[p])) cur[p] = {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = value;
}

/**
 * Source locale file + the store's edits since base + explicit overrides.
 * Returns { data, kept: [keys taken from the store] }.
 */
export function mergeLocale(baseData, oursData, sourceData, overrides = {}) {
  const result = structuredClone(sourceData);
  const base = flatten(baseData);
  const ours = flatten(oursData);
  const source = flatten(sourceData);
  const kept = [];
  for (const [key, value] of ours) {
    const changedByStore = !base.has(key) || JSON.stringify(base.get(key)) !== JSON.stringify(value);
    if (changedByStore && JSON.stringify(source.get(key)) !== JSON.stringify(value)) {
      setPath(result, key, value);
      kept.push(key);
    }
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (JSON.stringify(flatten(result).get(key)) !== JSON.stringify(value)) {
      setPath(result, key, value);
      if (!kept.includes(key)) kept.push(key);
    }
  }
  return { data: result, kept };
}

function main(argv) {
  let source = 'origin/main';
  let report = '';
  let commit = true;
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i] === '--source') source = argv[++i];
    else if (argv[i] === '--report') report = argv[++i];
    else if (argv[i] === '--no-commit') commit = false;
  }

  const storeRef = git(['rev-parse', 'HEAD']).trim();
  const sourceRef = git(['rev-parse', source]).trim();
  const baseRef = git(['merge-base', 'HEAD', source]).trim();
  if (baseRef === sourceRef) {
    process.stdout.write('sync-store-branch: no changes (store branch already has the source)\n');
    if (report) fs.writeFileSync(report, '');
    return 0;
  }

  const overrides = JSON.parse(show(storeRef, OVERRIDES_PATH) ?? '{}');
  const storeFiles = new Set(git(['ls-tree', '-r', '--name-only', storeRef]).split('\n').filter(Boolean));
  const sourceFiles = new Set(git(['ls-tree', '-r', '--name-only', sourceRef]).split('\n').filter(Boolean));

  // 1. Merge; conflicts resolve to the source. Modify/delete conflicts stay unmerged.
  gitOk(['merge', '--no-ff', '--no-commit', '-X', 'theirs', source]);
  const unmerged = git(['diff', '--name-only', '--diff-filter=U']).split('\n').filter(Boolean);
  for (const file of unmerged) {
    if (sourceFiles.has(file)) git(['checkout', sourceRef, '--', file]);
    else git(['rm', '-q', '--cached', '--ignore-unmatch', '--', file]), fs.rmSync(file, { force: true });
  }

  // 2. Store data: the store branch's copy wins.
  const keptFiles = [];
  for (const file of storeFiles) {
    if (!isStoreData(file)) continue;
    const mine = show(storeRef, file);
    const theirs = show(sourceRef, file);
    if (theirs !== mine) keptFiles.push(file);
    git(['checkout', storeRef, '--', file]);
  }
  const newDataFiles = [...sourceFiles].filter((f) => isStoreData(f) && !storeFiles.has(f));

  // 3. Locale strings.
  const keptStrings = {};
  for (const file of sourceFiles) {
    if (!isLocaleStrings(file)) continue;
    const name = file.replace(/^locales\//, '').replace(/\.json$/, '');
    const src = parseShopifyJson(show(sourceRef, file));
    const mine = parseShopifyJson(show(storeRef, file));
    const base = parseShopifyJson(show(baseRef, file));
    if (!mine) continue;
    const { data, kept } = mergeLocale(base?.data ?? {}, mine.data, src.data, overrides[name] ?? {});
    if (kept.length === 0) continue;
    keptStrings[file] = kept;
    const indent = (show(sourceRef, file).match(/\n( +)"/) || [, '  '])[1];
    fs.writeFileSync(file, `${src.header}${JSON.stringify(data, null, indent)}\n`);
    git(['add', '--', file]);
  }

  const changed = git(['diff', '--cached', '--name-only', storeRef]).split('\n').filter(Boolean);
  const lines = [];
  lines.push(`Source: \`${source}\` at \`${sourceRef.slice(0, 7)}\`, merge base \`${baseRef.slice(0, 7)}\`.`);
  lines.push('');
  lines.push(`Files that change on the store branch: ${changed.length}.`);
  if (newDataFiles.length) {
    lines.push('');
    lines.push('New templates or section groups from the source (the store has none yet):');
    for (const f of newDataFiles.sort()) lines.push(`- \`${f}\``);
  }
  if (keptFiles.length) {
    lines.push('');
    lines.push(`Store data kept as it is on the store branch (${keptFiles.length} files differ from the source):`);
    for (const f of keptFiles.sort()) lines.push(`- \`${f}\``);
  }
  const stringFiles = Object.keys(keptStrings);
  if (stringFiles.length) {
    lines.push('');
    lines.push('Locale strings kept from the store branch:');
    for (const f of stringFiles.sort()) lines.push(`- \`${f}\`: ${keptStrings[f].map((k) => `\`${k}\``).join(', ')}`);
  }
  if (unmerged.length) {
    lines.push('');
    lines.push(`Conflicts resolved to the source: ${unmerged.map((f) => `\`${f}\``).join(', ')}`);
  }
  const text = `${lines.join('\n')}\n`;
  process.stdout.write(text);
  if (report) fs.writeFileSync(report, text);

  if (changed.length === 0) {
    git(['merge', '--abort']);
    process.stdout.write('sync-store-branch: no changes to the store branch\n');
    if (report) fs.writeFileSync(report, '');
    return 0;
  }
  if (commit) {
    git(['commit', '-q', '--no-edit', '-m', `Sync ${source.replace(/^origin\//, '')} into the store branch (store data kept)`]);
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exit(main(process.argv));
}
