# Monorepo Starter

[![Turborepo](https://img.shields.io/badge/built%20with-Turborepo-blueviolet.svg)](https://turbo.build/repo)
[![pnpm](https://img.shields.io/badge/maintained%20with-pnpm-cc00ff.svg)](https://pnpm.io/)
[![Node.js](https://img.shields.io/badge/node-%3E%3D24.12.0-brightgreen.svg)](https://nodejs.org/)

A starter for Turborepo monorepos of reusable libraries.

## Packages

| Package | Description |
|---------|-------------|
| [@agrimetrics/example](packages/example) | Example package showing the build, lint, test and release setup |
| [@repo/shared-config](packages/shared-config) | Shared ESLint, Prettier, Vite, Vitest, and semantic-release config |
| [@repo/typescript-config](packages/typescript-config) | Shared TypeScript base and library configuration |

## Getting Started

### Prerequisites

- Node.js >= 24.12.0
- pnpm >= 10.0.0

You can use `.tool-versions` as the source of truth for local runtime setup.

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
- Validates local Node.js and pnpm versions
- Installs dependencies with a frozen lockfile
- Runs the full monorepo quality gate

## Development Workflow

### Full Quality Gate

```bash
pnpm run quality:ci
```

Runs lint, format check, typecheck, tests, and build across all applicable packages.

### Changed-Only Quality Gate

```bash
pnpm run quality:ci:changed
```

Runs the same quality tasks, but only for packages affected by changes between `origin/main...HEAD`.

### Package-Scoped Quality Gates

```bash
pnpm run quality:ci:example
```

These are thin wrappers over the single root quality facade and are useful for focused development.

## Scripts Reference

All scripts are run from repo root with `pnpm <script>`.

### Build and Quality

| Script | Description |
|--------|-------------|
| `build` | Build all packages through Turborepo |
| `typecheck` | Run TypeScript checks across all packages |
| `lint` | Run ESLint across all packages |
| `lint:fix` | Run ESLint with autofix enabled |
| `format` | Format files with Prettier |
| `format:check` | Verify formatting without changes |
| `test` | Run Vitest in dev/watch mode where applicable |
| `test:ci` | Run Vitest in CI mode |
| `quality:ci` | Full quality facade: lint + format check + typecheck + test + build |
| `quality:ci:changed` | Full quality facade scoped to changed packages |
| `quality:ci:example` | Full quality facade scoped to example package |

### Releases

| Script | Description |
|--------|-------------|
| `release` | Run release pipeline task in Turborepo |
| `release:example` | Run semantic-release for example package |

### Utilities

| Script | Description |
|--------|-------------|
| `bootstrap:check` | Verify runtime versions, install deps, run full quality gate |
| `new:package` | Scaffold a new package with standard config and scripts |
| `clean` | Clean package build artifacts through Turborepo |
| `clean:all` | Clean build artifacts and local node_modules folders |
| `unused:code` | Run knip analysis for unused exports/files |
| `syncpack:list` | List dependency version mismatches |
| `syncpack:fix` | Auto-fix dependency version mismatches |
| `syncpack:lint` | Run syncpack lint checks |

## CI and Release Workflows

### Quality workflow

The QUALITY workflow enforces two modes:

- Pull requests to `main`: changed-only quality gate (`quality:ci:changed`)
- Pushes to `main` and manual dispatch: full quality gate (`quality:ci`)

This keeps PR feedback fast while preserving full verification on the mainline.

### Release workflow

The RELEASE workflow supports manual package selection (`example`, `all`) and executes:

1. package-specific quality gate
2. package-specific semantic-release

All package releases use independent tag formats via each package `release.config.ts`.

## Scaffolding a New Package

Use the package generator:

```bash
pnpm run new:package -- my-new-lib
```

Optional custom scope:

```bash
pnpm run new:package -- my-new-lib --scope=@agrimetrics
```

The generator creates:
- `packages/<name>/package.json`
- `packages/<name>/tsconfig.json`
- `packages/<name>/eslint.config.ts`
- `packages/<name>/prettier.config.ts`
- `packages/<name>/release.config.ts`
- `packages/<name>/vite.config.ts`
- `packages/<name>/README.md`
- `packages/<name>/src/index.ts`

It also wires root scripts:
- `quality:ci:<name>`
- `release:<name>`

After generation, if the package should be releasable in CI, add it to `.github/workflows/release.yml` package options and `ALL_PACKAGES`.

## Project Structure

```text
monorepo-starter/
├── .github/workflows/         # CI quality and release workflows
├── packages/
│   ├── example/               # @agrimetrics/example
│   ├── shared-config/         # Shared lint/build/release config
│   └── typescript-config/     # Shared tsconfig presets
├── scripts/                   # Root automation utilities
├── turbo.json                 # Turborepo task graph
├── pnpm-workspace.yaml        # Workspace package globs
└── package.json               # Root scripts and toolchain setup
```

## Notes

- Root and package configs are TypeScript-first (`*.ts`) for consistency.
- Root quality scripts are the single source of truth for all gates.
- Husky pre-push runs the root quality facade to avoid drift from CI.
