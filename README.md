# Monorepo Starter

[![Turborepo](https://img.shields.io/badge/built%20with-Turborepo-blueviolet.svg)](https://turbo.build/repo)
[![pnpm](https://img.shields.io/badge/maintained%20with-pnpm-cc00ff.svg)](https://pnpm.io/)
[![Node.js](https://img.shields.io/badge/node-24.24.0-brightgreen.svg)](https://nodejs.org/)

A starter for Turborepo monorepos of reusable libraries.

## Packages

| Package                                               | Description                                                            |
| ----------------------------------------------------- | ---------------------------------------------------------------------- |
| [@repo/example](packages/example)                     | Example internal package: source only, linted, type-checked and tested |
| [@repo/shared-config](packages/shared-config)         | ESLint and Prettier from `@agrimetrics/config`, plus Vite and Vitest   |
| [@repo/typescript-config](packages/typescript-config) | Shared TypeScript base and library configuration                       |

## Getting Started

### Prerequisites

- **Node and pnpm** at the versions in [`.tool-versions`](.tool-versions), the single
  source of truth: mise or asdf pick them up automatically, and `pnpm run check:versions`
  fails if anything drifts from it (published packages state `engines.node` as `>=` it).
- **The `@agrimetrics` scope and a GitHub token with `read:packages`** in your user-level
  `~/.npmrc`, for the private `@agrimetrics/*` packages on GitHub Packages:

  ```ini
  @agrimetrics:registry=https://npm.pkg.github.com/
  //npm.pkg.github.com/:_authToken=<token>
  ```

  The repository has no `.npmrc` of its own. In CI, `setup-node`'s
  `github-packages-token` input writes the same two lines on the runner.

### Starting a new repository from this starter

Published packages must name the repository they're released from: npm provenance needs
`repository`, and GitHub Packages uses it to link the package to the repository. After
creating a repository from this one and setting its `origin`, run:

```bash
pnpm run fix:package-fields
```

It rewrites `repository`, `bugs` and `homepage` in every published package from the
`origin` URL. `check:package-fields`, part of `quality:ci`, fails until it's done.
`new:package` writes them for each package it creates.

### Installation

```bash
pnpm install
```

### Bootstrap Validation

Use this one command to verify environment + install + full quality gate:

```bash
pnpm run bootstrap:check
```

The command:

- Checks the running Node.js and pnpm against `.tool-versions` (`check:versions`)
- Installs dependencies with a frozen lockfile
- Runs the full monorepo quality gate

## Development Workflow

### Full Quality Gate

```bash
pnpm run quality:ci
```

The one gate: the pre-push hook and CI both run exactly this. In order:

1. repo-wide checks: `check:versions`, `check:peer-variants`, `lockfile:check`,
   `check:package-fields`, `syncpack:lint`, `security:audit` (audit-ci, high and critical
   only), `format:root:check` and `unused:code` (knip)
2. Turbo tasks in every package: lint, format check, typecheck, tests and build

It ends with the Turbo command, so a `--filter` passed to it (`pnpm run quality:ci
--filter=<package>`) narrows step 2 only; step 1 always runs.

### Changed-Only Quality Gate

```bash
pnpm run quality:ci:changed
```

`quality:ci` with the Turbo tasks limited to the packages changed since `origin/main`
(`--filter=[origin/main...HEAD]`). CI does the same on a pull request, against the PR's
base branch.

### Package-Scoped Quality Gates

```bash
pnpm run quality:ci:example
```

`quality:ci` filtered to one package, for focused development. `new:package` adds one for
each package it creates.

## Scripts Reference

All scripts are run from repo root with `pnpm <script>`.

### Build and Quality

| Script                 | Description                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| `build`                | Build all packages through Turborepo                                                                   |
| `typecheck`            | Run TypeScript checks across all packages                                                              |
| `lint`                 | Run ESLint across all packages                                                                         |
| `lint:fix`             | Run ESLint with autofix enabled                                                                        |
| `format`               | Format every package, then the root files                                                              |
| `format:check`         | Check formatting in every package, then the root files                                                 |
| `format:root`          | Format the root files (README, workflows, root config), which no package's `format` covers             |
| `format:root:check`    | Check the root files' formatting                                                                       |
| `test`                 | Run Vitest in dev/watch mode where applicable                                                          |
| `test:ci`              | Run Vitest in CI mode                                                                                  |
| `check:versions`       | Check Node/pnpm and `engines` against `.tool-versions`                                                 |
| `check:peer-variants`  | Fail if the lockfile holds two copies of msw, react or next (from `@agrimetrics/config`)               |
| `security:audit`       | audit-ci: fail on high and critical advisories                                                         |
| `lockfile:check`       | Fail if `pnpm-lock.yaml` is out of date with any `package.json`                                        |
| `check:package-fields` | Check published packages' `repository`, `bugs` and `homepage` point at this repository's GitHub origin |
| `fix:package-fields`   | Write those fields from the origin                                                                     |
| `quality:ci`           | The one gate (see [Full Quality Gate](#full-quality-gate))                                             |
| `quality:ci:changed`   | `quality:ci` with the Turbo tasks limited to changed packages                                          |
| `quality:ci:example`   | `quality:ci` with the Turbo tasks limited to the example package                                       |

### Utilities

| Script            | Description                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| `bootstrap:check` | Verify runtime versions, install deps, run full quality gate                                                   |
| `new:package`     | Scaffold a new package with standard config and scripts                                                        |
| `clean`           | Clean package build artifacts through Turborepo                                                                |
| `clean:all`       | Clean build artifacts and local node_modules folders                                                           |
| `unused:code`     | knip, then `knip --production`: unused files, exports, types and dependencies (part of `quality:ci`)           |
| `syncpack:list`   | List dependency versions and mismatches                                                                        |
| `syncpack:fix`    | Fix dependency version mismatches and `package.json` field order                                               |
| `syncpack:lint`   | Check dependency versions, and `package.json` field order (`.syncpackrc.json`'s `sortFirst`, then scripts A–Z) |

## Advisory checking

Dependencies are checked for known vulnerabilities by
[audit-ci](https://github.com/IBM/audit-ci) (`pnpm run security:audit`), at high and
critical only, as part of every quality gate. Reviewed exceptions go in
[`audit-ci.jsonc`](audit-ci.jsonc)'s `allowlist`, each with a comment giving the reason;
it's currently empty.

To fix a vulnerable package:

1. Update it, or the direct dependency that pulls it in, within its version range
   (`pnpm update -r <package>`).
2. If the lockfile doesn't move, add a **temporary** entry to `overrides` in
   `pnpm-workspace.yaml` pinning the fixed version, run `pnpm install`, then remove the
   entry and install again. As long as the fixed version is inside its dependents'
   ranges, the lockfile keeps it and no override is left behind.
3. Keep an override only where no dependency's range allows the fix, with a comment
   naming the advisory, and revisit it later.

## Shared dependencies (pnpm catalog)

Every dependency used by more than one workspace package is listed once, in the
`catalog:` section of [`pnpm-workspace.yaml`](pnpm-workspace.yaml), and each
`package.json` refers to it as `"vitest": "catalog:"`. A version then changes in one
place, and Renovate raises one update instead of one per package. `syncpack:lint` catches
any that slip past.

- `catalogMode: prefer` makes `pnpm add <dep>` write `catalog:` for anything already in
  the catalog.
- When a second package starts using a dependency, move its version into the catalog by
  hand and point both packages at it.
- `new:package` writes `catalog:` for the dev dependencies every package gets.

Lint and Prettier config comes from the shared
[`@agrimetrics/config`](https://github.com/agrimetrics/typescript-toolkit-dsp3/tree/main/packages/config),
through `@repo/shared-config`. `createLibraryEslintConfig()` uses its Node variant;
`createLibraryEslintConfig({ includeTsx: true })` uses the base variant, with the React and
accessibility rules, for a React library. pnpm's `peerDependencyRules` allow the two React
plugins' ESLint 10 peer until upstream widens it.

## Git hooks and commit convention

`pnpm install` runs the `prepare` script (skipped when `CI=true`), which installs the
[Husky](https://typicode.github.io/husky/) hooks and sets `.gitmessage` as this repo's
`commit.template`:

- **commit-msg** runs [commitlint](https://commitlint.js.org/). The allowed types and
  scopes come from the first line of [`.gitmessage`](.gitmessage) (`feat|fix|docs`, and
  scopes `project`, `devops` and the package folders: `example`,
  `shared-config`, `typescript-config`), and every commit needs a body. Mark breaking
  changes with a `BREAKING CHANGE:` footer; the `feat!:` shorthand is rejected. Commit
  types drive the version semantic-release picks for each package.
- **pre-push** runs `pnpm run quality:ci`.

Check the hooks work:

```sh
git config core.hooksPath     # .husky/_
# Should be rejected — wrong type
printf 'chore(devops): x\n\nlong enough body text here\n' | pnpm exec commitlint
# Should be rejected — scope not in .gitmessage
printf 'fix(nope): x\n\nlong enough body text here\n' | pnpm exec commitlint
# Should be rejected — missing body
echo "fix(devops): x" | pnpm exec commitlint
# Should be rejected — body under 20 characters
printf 'fix(devops): x\n\ntoo short\n' | pnpm exec commitlint
# Should be rejected — the ! shorthand; spell it out in a BREAKING CHANGE: footer
printf 'fix(devops)!: x\n\nlong enough body text here\n' | pnpm exec commitlint
# Should pass
printf 'fix(devops): x\n\nlong enough body text here\n' | pnpm exec commitlint
# Should pass — a breaking change spelled out in a footer
printf 'feat(devops): x\n\nlong enough body text here\n\nBREAKING CHANGE: y\n' | pnpm exec commitlint
```

## Dead code analysis (knip)

`pnpm run unused:code` runs [knip](https://knip.dev) twice, and `quality:ci` runs it, so
the pre-push hook and CI fail on any finding. Every category is gated: unused files,
exports, types, dependencies, unlisted dependencies and binaries.

1. `knip` checks everything, including tests, scripts and config.
2. `knip --production` leaves out tests, scripts and config, so code that only tests use
   shows up as unused. Only patterns ending in `!` count for it.

Packages need no configuration: knip finds their entry points from `package.json`
`exports` and `scripts`, and its Vite and Vitest plugins find their config files.
[`knip.config.ts`](knip.config.ts) only sets the root's `project` (its own `*.ts` and
`scripts/*.mjs`), with no `!`, since the root holds only tooling. Add a package to its
`workspaces` only when knip can't find something on its own, such as a file loaded by
name, and comment why.

While iterating, run `pnpm exec knip` (or `pnpm exec knip --production`) directly: the
script's `&&` hides the production run until the first run is clean.

## CI and Release Workflows

Every job installs Node and pnpm at the versions in `.tool-versions` through
`agrimetrics/actions-dsp3/setup-node`, whose `github-packages-token` input writes the
`@agrimetrics` scope and token to the runner's `~/.npmrc`. Workflows set `HUSKY: 0`.

### Quality workflow

[`quality.yml`](.github/workflows/quality.yml) runs one job, **Quality**, on pull requests
into any branch, on pushes to `main` and by hand. It runs `quality:ci`, the same gate as
the pre-push hook:

- on a pull request, with the Turbo tasks filtered to the packages the PR changes
  (`--filter=[origin/<base>...HEAD]`); the repo-wide checks always run
- on `main` and manual runs, in full

A new push to a pull request cancels its running check. The job keeps the name
**Quality** on every event, so branch protection requires that one check.

### Release workflow

The RELEASE workflow releases each package separately with
[semantic-release](https://semantic-release.gitbook.io/), through the shared
`agrimetrics/actions-dsp3/semantic-release` action. Run it manually for one package or
`all`; a `make_release` repository dispatch releases them all.

`RELEASABLE_PACKAGES` in [`release.yml`](.github/workflows/release.yml) lists each
published package's folder and tag prefix (tags are `<tag>-v<version>`, e.g.
`core-v1.2.0`). It starts empty, and the release job is skipped while it is. For each
package, one at a time and in that order, the workflow:

1. checks out the latest default branch, so it builds on the release commits of the
   packages before it
2. runs the package's quality gate, which also builds `dist/`
3. runs semantic-release in the package's folder: it picks the version from the commit
   types, updates the package's `CHANGELOG.md` and `package.json`, tags, publishes to
   GitHub Packages and creates a GitHub release

Only commits that changed a file under the action's `release-paths` count towards a
package's release: its own folder, `shared-config`, `typescript-config`,
`pnpm-lock.yaml` and `pnpm-workspace.yaml` (the catalog). So one package's changes don't appear in another's changelog, but a
build config change or dependency upgrade releases every package, as each one's output
may change.

List a package after the packages it depends on, so their new versions are published
first. The workflow publishes with pnpm (the action's `package-manager: pnpm`), which
replaces `workspace:*` dependencies on our other packages with their real versions;
`npm publish` would upload `workspace:*` unchanged, and npm can't install it.

### Dependency updates workflow

[`dependency-updates.yml`](.github/workflows/dependency-updates.yml) runs
[Renovate](https://docs.renovatebot.com/) every Monday at 05:00 UTC, and by hand for an
urgent security fix. [`renovate.json`](renovate.json) extends the shared preset in
typescript-toolkit-dsp3 (`renovate/default.json`), which sets the schedule, grouping and
automerge rules. Patches and development-tool minors arrive in one weekly PR that merges
itself once **Quality** passes; the rest are reviewed. Add a group to `renovate.json` only
for this repository's own package families, with `matchUpdateTypes: ["minor", "major"]` so
patches still follow the preset.

### Secrets and settings

| Secret                      | Used by                  | For                                                                                     |
| --------------------------- | ------------------------ | --------------------------------------------------------------------------------------- |
| `AGM_GITHUB_PACKAGES_TOKEN` | every workflow           | Installing `@agrimetrics/*` packages; publishing; Renovate's lookups on GitHub Packages |
| `SEMANTIC_RELEASE_TOKEN`    | `release.yml`            | Pushing the release commit and tag to the protected default branch; GitHub releases     |
| `RENOVATE_TOKEN`            | `dependency-updates.yml` | Opening PRs; must be able to read typescript-toolkit-dsp3 for the shared preset         |

Repository settings: allow auto-merge, delete head branches on merge, and protect the
default branch with **Quality** as a required check (Renovate's auto-merge relies on it).

## Scaffolding a New Package

Packages are internal by default: private, with no build. They export their TypeScript
source (`"exports": { ".": "./src/index.ts" }`) and whatever uses them compiles it, as
Next.js, Vite and Vitest all do. `packages/example` is one.

```bash
pnpm run new:package -- my-package              # internal, @repo/my-package
pnpm run new:package -- my-lib --publish        # published, @agrimetrics/my-lib
pnpm run new:package -- my-lib --scope=@other   # either kind, another scope
```

Both kinds get `package.json`, `tsconfig.json`, `eslint.config.ts`, `prettier.config.ts`,
`README.md` and `src/index.ts` with a test. An internal package gets `vitest.config.ts`.
A published one gets `vite.config.ts` instead, which builds `dist/` (JavaScript and type
declarations), plus `files`, `publishConfig`, and `repository`, `bugs` and `homepage`
from the git origin.

The generator also adds a root `quality:ci:<name>` script and formats the `package.json`
files with syncpack. To release a published package, add it to `RELEASABLE_PACKAGES` and
the `package` options in [`release.yml`](.github/workflows/release.yml).

## Project Structure

```text
monorepo-starter/
├── .github/workflows/         # Quality, release and dependency-update workflows
├── packages/
│   ├── example/               # @repo/example (internal)
│   ├── shared-config/         # Shared lint/build/test config
│   └── typescript-config/     # Shared tsconfig presets
├── scripts/                   # Root automation utilities
├── turbo.json                 # Turborepo task graph
├── knip.config.ts             # Dead code analysis
├── pnpm-workspace.yaml        # Workspace globs, catalog and pnpm settings
├── renovate.json              # Extends the shared Renovate preset
└── package.json               # Root scripts and toolchain setup
```

## Notes

- Root and package configs are TypeScript-first (`*.ts`) for consistency.
- `quality:ci` is the single source of truth for every gate: the pre-push hook and CI run
  it, and CI adds no checks of its own.
