#!/usr/bin/env node
/* eslint-disable no-undef */
// Checks that every published package (not "private": true) has repository, bugs and
// homepage, pointing at this repository's GitHub origin. npm provenance needs repository,
// GitHub Packages uses it to link the package to the repository, and a repo created from
// the starter would otherwise publish with the starter's URLs.
//   node scripts/check-package-fields.mjs         check (quality:ci runs this)
//   node scripts/check-package-fields.mjs --fix   write the expected values
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PACKAGES_DIR = 'packages';
const shouldFix = process.argv.includes('--fix');

// Accepts git@github.com:org/repo.git and https://github.com/org/repo(.git)
const toGitHubSlug = (remoteUrl) => {
  const match = remoteUrl.trim().match(/github\.com[:/](.+?\/.+?)(?:\.git)?\/?$/);

  if (!match) {
    throw new Error(`origin "${remoteUrl.trim()}" isn't a GitHub repository`);
  }

  return match[1];
};

const slug = toGitHubSlug(
  execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' }),
);

const expectedFields = (directory) => ({
  repository: {
    type: 'git',
    url: `git+https://github.com/${slug}.git`,
    directory,
  },
  bugs: `https://github.com/${slug}/issues`,
  homepage: `https://github.com/${slug}/tree/main/${directory}#readme`,
});

const packagePaths = readdirSync(PACKAGES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => join(PACKAGES_DIR, entry.name));

const errors = packagePaths.flatMap((directory) => {
  const packageJsonPath = join(directory, 'package.json');
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));

  if (packageJson.private === true) {
    return [];
  }

  const expected = expectedFields(directory);
  const wrongFields = Object.keys(expected).filter(
    (field) => JSON.stringify(packageJson[field]) !== JSON.stringify(expected[field]),
  );

  if (wrongFields.length === 0) {
    return [];
  }

  if (shouldFix) {
    writeFileSync(packageJsonPath, `${JSON.stringify({ ...packageJson, ...expected }, null, 2)}\n`);
    console.log(`Fixed ${wrongFields.join(', ')} in ${packageJsonPath}`);

    return [];
  }

  return [`${packageJsonPath}: ${wrongFields.join(', ')} missing or not pointing at ${slug}`];
});

if (errors.length > 0) {
  errors.forEach((message) => console.error(`ERROR: ${message}`));
  console.error('\nRun "pnpm run fix:package-fields" to write the expected values.\n');
  process.exit(1);
}

console.log(`Published packages point at github.com/${slug}.`);
