#!/usr/bin/env node
/**
 * Guardrail: range, number, select, radio and checkbox settings saved in JSON
 * templates must be valid for the schema of the section or block they belong to.
 *
 * Shopify refuses to upload a template (for example with `shopify theme dev`) when a
 * range value is a string ("44" instead of 44), is outside min..max, or is not on the
 * setting's step, and when a select or radio value is not one of its options
 * (an empty string included), or a checkbox is not true/false. This script reads every {% schema %} in sections/ and blocks/, then
 * checks templates/**\/*.json and sections/*.json against them, including nested
 * theme blocks and section-local blocks.
 *
 * Usage:
 *   node scripts/check-template-settings.mjs             check the theme
 *   node scripts/check-template-settings.mjs --self-test run the built-in fixtures
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOPIFY_HEADER = /^\/\*[\s\S]*?\*\/\s*/;
const SCHEMA_RE = /\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/;
const EPSILON = 1e-9;

function parseSchema(liquidSource) {
  const match = liquidSource.match(SCHEMA_RE);
  if (!match) return null;
  return JSON.parse(match[1]);
}

function loadSchemas(dir, errors) {
  const schemas = new Map();
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return schemas;
  for (const name of fs.readdirSync(full)) {
    if (!name.endsWith('.liquid')) continue;
    const rel = `${dir}/${name}`;
    try {
      const schema = parseSchema(fs.readFileSync(path.join(full, name), 'utf8'));
      if (schema) schemas.set(name.replace(/\.liquid$/, ''), schema);
    } catch (error) {
      errors.push(`${rel}: schema is not valid JSON (${error.message})`);
    }
  }
  return schemas;
}

const CHECKED_TYPES = new Set(['range', 'number', 'select', 'radio', 'checkbox']);

function numericDefs(settings) {
  const defs = new Map();
  for (const setting of settings ?? []) {
    if (setting && CHECKED_TYPES.has(setting.type) && setting.id) {
      defs.set(setting.id, setting);
    }
  }
  return defs;
}

/** Returns a problem description for one value, or null when it is valid. */
export function checkValue(value, def) {
  // Dynamic sources such as "{{ closest.metaobject... }}" are resolved by Shopify.
  if (typeof value === 'string' && value.includes('{{')) return null;
  if (def.type === 'select' || def.type === 'radio') {
    const options = (def.options ?? []).map((o) => o.value);
    return options.includes(value)
      ? null
      : `${JSON.stringify(value)} is not one of the options (${options.map((o) => JSON.stringify(o)).join(', ')})`;
  }
  if (def.type === 'checkbox') {
    return typeof value === 'boolean' ? null : `must be true or false, found ${JSON.stringify(value)}`;
  }
  if (def.type === 'number') {
    if (value === null || value === '') return null;
    return typeof value === 'number' ? null : `must be a number, found ${JSON.stringify(value)}`;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return `must be a number, found ${JSON.stringify(value)}`;
  }
  const {min, max} = def;
  const step = def.step ?? 1;
  if (typeof min === 'number' && value < min - EPSILON) return `${value} is below min ${min}`;
  if (typeof max === 'number' && value > max + EPSILON) return `${value} is above max ${max}`;
  const base = typeof min === 'number' ? min : 0;
  const steps = (value - base) / step;
  if (Math.abs(steps - Math.round(steps)) > EPSILON) {
    const lower = base + Math.floor(steps) * step;
    return `${value} is not on step ${step} from ${base} (nearest: ${lower} or ${lower + step})`;
  }
  return null;
}

function checkSettings(errors, where, values, settingsSchema) {
  const defs = numericDefs(settingsSchema);
  for (const [id, value] of Object.entries(values ?? {})) {
    const def = defs.get(id);
    if (!def) continue;
    const problem = checkValue(value, def);
    if (problem) errors.push(`${where} "${id}": ${problem}`);
  }
}

function checkBlocks(errors, where, blocks, parentSchema, blockSchemas) {
  for (const [id, block] of Object.entries(blocks ?? {})) {
    if (!block || typeof block.type !== 'string') continue;
    const schema =
      blockSchemas.get(block.type) ??
      (parentSchema?.blocks ?? []).find((b) => b && b.type === block.type);
    if (!schema) continue;
    const here = `${where} > ${id}`;
    checkSettings(errors, here, block.settings, schema.settings);
    checkBlocks(errors, here, block.blocks, schema, blockSchemas);
  }
}

export function checkTemplate(errors, rel, template, sectionSchemas, blockSchemas) {
  for (const [id, section] of Object.entries(template.sections ?? {})) {
    if (!section || typeof section.type !== 'string') continue;
    const schema = sectionSchemas.get(section.type);
    if (!schema) continue;
    const where = `${rel} > ${id}`;
    checkSettings(errors, where, section.settings, schema.settings);
    checkBlocks(errors, where, section.blocks, schema, blockSchemas);
  }
}

function collectJson(dir, recursive) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && recursive) out.push(...collectJson(full, true));
    else if (entry.isFile() && entry.name.endsWith('.json')) out.push(full);
  }
  return out;
}

function runCheck() {
  const errors = [];
  const sectionSchemas = loadSchemas('sections', errors);
  const blockSchemas = loadSchemas('blocks', errors);
  const files = [
    ...collectJson(path.join(root, 'templates'), true),
    ...collectJson(path.join(root, 'sections'), false),
  ];
  for (const file of files) {
    const rel = path.relative(root, file);
    let template;
    try {
      template = JSON.parse(fs.readFileSync(file, 'utf8').replace(SHOPIFY_HEADER, ''));
    } catch {
      // JSON parse failures are reported by test:templates:ci.
      continue;
    }
    checkTemplate(errors, rel, template, sectionSchemas, blockSchemas);
  }
  return {errors, count: files.length};
}

function runSelfTest() {
  const range = {type: 'range', id: 'p', min: 0, max: 100, step: 5};
  const cases = [
    [10, range, false],
    ['10', range, true],
    [12, range, true],
    [105, range, true],
    [-5, range, true],
    ['{{ closest.metaobject.x.value }}', range, false],
    [1.5, {type: 'range', id: 'o', min: 0, max: 3, step: 0.5}, false],
    [1.3, {type: 'range', id: 'o', min: 0, max: 3, step: 0.5}, true],
    [7, {type: 'range', id: 'z', min: 1, max: 10, step: 2}, false],
    [8, {type: 'range', id: 'z', min: 1, max: 10, step: 2}, true],
    [3, {type: 'number', id: 'n'}, false],
    ['3', {type: 'number', id: 'n'}, true],
    ['h2', {type: 'select', id: 's', options: [{value: 'h1'}, {value: 'h2'}]}, false],
    ['', {type: 'select', id: 's', options: [{value: 'h1'}, {value: 'h2'}]}, true],
    ['Section heading', {type: 'select', id: 's', options: [{value: 'h1'}]}, true],
    ['left', {type: 'radio', id: 'r', options: [{value: 'left'}]}, false],
    [true, {type: 'checkbox', id: 'c'}, false],
    ['true', {type: 'checkbox', id: 'c'}, true],
  ];
  let failed = 0;
  for (const [value, def, expectProblem] of cases) {
    const problem = checkValue(value, def);
    if (Boolean(problem) !== expectProblem) {
      failed += 1;
      process.stderr.write(
        `self-test: ${JSON.stringify(value)} on ${JSON.stringify(def)} expected ${expectProblem ? 'a problem' : 'ok'}, got ${problem ?? 'ok'}\n`,
      );
    }
  }

  // Nested theme blocks and section-local blocks are both resolved.
  const sectionSchemas = new Map([
    ['wrap', {settings: [range], blocks: [{type: 'local', settings: [range]}]}],
  ]);
  const blockSchemas = new Map([['flex', {settings: [range]}]]);
  const template = {
    sections: {
      s: {
        type: 'wrap',
        settings: {p: '20'},
        blocks: {
          a: {type: 'local', settings: {p: 12}},
          b: {type: 'flex', settings: {p: 15}, blocks: {c: {type: 'flex', settings: {p: '5'}}}},
        },
      },
    },
  };
  const errors = [];
  checkTemplate(errors, 'fixture.json', template, sectionSchemas, blockSchemas);
  if (errors.length !== 3) {
    failed += 1;
    process.stderr.write(`self-test: expected 3 template problems, got ${errors.length}\n`);
    for (const e of errors) process.stderr.write(`  ${e}\n`);
  }

  if (failed > 0) process.exit(1);
  process.stdout.write('check-template-settings: self-test ok\n');
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const {errors, count} = runCheck();
if (errors.length > 0) {
  process.stderr.write(`check-template-settings: fail (${errors.length})\n`);
  for (const e of errors) process.stderr.write(`  - ${e}\n`);
  process.exit(1);
}
process.stdout.write(`check-template-settings: ok (${count} JSON file(s))\n`);
