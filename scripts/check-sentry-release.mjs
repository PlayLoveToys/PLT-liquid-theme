#!/usr/bin/env node
/**
 * Require a new Sentry release identifier when a pull request targets main.
 * Promotion PRs are the point where the production release changes; other bases
 * still run the self-test but do not require a release bump.
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const releasePath = path.join(root, 'snippets', '_theme-sentry-release.liquid');

const readCurrentRelease = () => fs.readFileSync(releasePath, 'utf8').trim();
const releaseRepoPath = 'snippets/_theme-sentry-release.liquid';

/** Release identifier at `ref`, or `null` when the file does not exist there yet. */
const readReleaseAt = (ref) => {
  try {
    execFileSync('git', ['cat-file', '-e', `${ref}:${releaseRepoPath}`], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch {
    return null;
  }
  return execFileSync('git', ['show', `${ref}:${releaseRepoPath}`], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
};

export const releaseChanged = (baseRelease, headRelease) =>
  Boolean(baseRelease) && Boolean(headRelease) && baseRelease !== headRelease;

/** The base branch has no release file yet, so this promotion introduces it. */
export const releaseIntroduced = (baseRelease, headRelease) =>
  baseRelease === null && Boolean(headRelease);

function runSelfTest() {
  const fixtures = [
    {base: '2026.12.15-1', head: '2026.12.15-2', expected: true},
    {base: '2026.12.15-1', head: '2026.12.15-1', expected: false},
    {base: '', head: '2026.12.15-2', expected: false},
  ];
  for (const fixture of fixtures) {
    const actual = releaseChanged(fixture.base, fixture.head);
    if (actual !== fixture.expected) {
      throw new Error(`self-test failed for ${JSON.stringify(fixture)}`);
    }
  }
  const introduced = [
    {base: null, head: '2026.12.15-1', expected: true},
    {base: null, head: '', expected: false},
    {base: '2026.12.15-1', head: '2026.12.15-1', expected: false},
    {base: '', head: '2026.12.15-1', expected: false},
  ];
  for (const fixture of introduced) {
    if (releaseIntroduced(fixture.base, fixture.head) !== fixture.expected) {
      throw new Error(`self-test (introduced) failed for ${JSON.stringify(fixture)}`);
    }
  }
  console.log('check-sentry-release: self-test ok');
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const baseRef = process.env.BASE_REF || process.env.GITHUB_BASE_REF || '';
if (baseRef !== 'main') {
  console.log(`check-sentry-release: skipped for base ${baseRef || '(none)'}`);
  process.exit(0);
}

const baseSha = process.env.BASE_SHA || process.env.GITHUB_BASE_SHA || `origin/${baseRef}`;
const baseRelease = readReleaseAt(baseSha);
const headRelease = readCurrentRelease();
if (releaseIntroduced(baseRelease, headRelease)) {
  console.log(`check-sentry-release: ${releaseRepoPath} is new on ${baseRef} -> ${headRelease}`);
  process.exit(0);
}
if (!releaseChanged(baseRelease, headRelease)) {
  console.error(
    `check-sentry-release: ${releasePath} must change for a PR targeting main (current: ${headRelease || '(empty)'})`,
  );
  process.exit(1);
}

console.log(`check-sentry-release: ${baseRelease} -> ${headRelease}`);
