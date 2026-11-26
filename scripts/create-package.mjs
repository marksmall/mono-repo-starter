import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGES_DIR = resolve(ROOT_DIR, 'packages');
const ROOT_PACKAGE_JSON = resolve(ROOT_DIR, 'package.json');

const INTERNAL_SCOPE = '@repo';
const PUBLISHED_SCOPE = '@agrimetrics';

const NODE_VERSION = readFileSync(resolve(ROOT_DIR, '.tool-versions'), 'utf8').match(
  /^nodejs\s+(\S+)/m,
)[1];

const USAGE = 'Usage: pnpm run new:package -- <package-name> [--publish] [--scope=@scope]';

const toKebabCase = (value) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const parseArguments = () => {
  const args = process.argv.slice(2);
  const rawName = args.find((arg) => !arg.startsWith('--'));

  if (!rawName) {
    throw new Error(USAGE);
  }

  const isPublished = args.includes('--publish');
  const scopeArg = args.find((arg) => arg.startsWith('--scope='));
  const defaultScope = isPublished ? PUBLISHED_SCOPE : INTERNAL_SCOPE;
  const scope = scopeArg ? scopeArg.split('=')[1] : defaultScope;

  if (!scope.startsWith('@')) {
    throw new Error('Scope must start with @, for example --scope=@agrimetrics');
  }

  const directoryName = toKebabCase(rawName);

  if (!directoryName) {
    throw new Error('Package name cannot be empty after normalization');
  }

  return {
    directoryName,
    isPublished,
    packageName: `${scope}/${directoryName}`,
  };
};

const sharedScripts = {
  format: "prettier --write './src/**/*.{ts,json}'",
  'format:check': "prettier --check './src/**/*.{ts,json}'",
  lint: "eslint './src/**/*.{js,ts}'",
  'lint:fix': "eslint './src/**/*.{js,ts}' --fix",
  test: 'vitest',
  'test:ci': 'vitest run --passWithNoTests',
  typecheck: 'tsc --noEmit',
};

const sharedDevDependencies = {
  '@repo/shared-config': 'workspace:*',
  '@repo/typescript-config': 'workspace:*',
  '@types/node': '^24.19.2',
  eslint: '^9.39.5',
  prettier: '^3.9.10',
  typescript: '^6.0.3',
  vitest: '^4.1.12',
};

const internalPackageJson = ({ packageName, directoryName }) => ({
  name: packageName,
  version: '0.0.0',
  description: `${directoryName} package`,
  private: true,
  type: 'module',
  sideEffects: false,
  exports: { '.': './src/index.ts' },
  engines: { node: `>=${NODE_VERSION}` },
  scripts: {
    ...sharedScripts,
    'quality:ci':
      'pnpm run lint && pnpm run format:check && pnpm run typecheck && pnpm run test:ci',
  },
  devDependencies: sharedDevDependencies,
});

const publishedPackageJson = ({ packageName, directoryName }) => ({
  name: packageName,
  version: '0.0.0',
  description: `${directoryName} package`,
  private: false,
  type: 'module',
  sideEffects: false,
  main: 'dist/index.js',
  module: 'dist/index.js',
  types: 'dist/index.d.ts',
  exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js' } },
  files: ['dist', 'README.md'],
  engines: { node: `>=${NODE_VERSION}` },
  scripts: {
    ...sharedScripts,
    build: 'vite build',
    clean: 'rm -rf dist',
    'quality:ci':
      'pnpm run lint && pnpm run format:check && pnpm run typecheck && pnpm run test:ci && pnpm run build',
  },
  devDependencies: { ...sharedDevDependencies, vite: '^8.3.5' },
  publishConfig: { registry: 'https://npm.pkg.github.com/' },
});

const tsconfigTemplate = ({ isPublished }) => `{
  "extends": "@repo/typescript-config/library.json",
  "compilerOptions": {
    "types": ["node", "vitest/globals"]
  },
  "include": ["src"],
  "exclude": [
    "node_modules",${isPublished ? '\n    "dist",' : ''}
    "eslint.config.ts",
    "prettier.config.ts",
    "${isPublished ? 'vite.config.ts' : 'vitest.config.ts'}"
  ]
}
`;

const eslintTemplate = `import { createLibraryEslintConfig } from '@repo/shared-config/eslint';

export default createLibraryEslintConfig({
  globals: {
    process: 'readonly',
  },
});
`;

const prettierTemplate = `import prettierConfig from '@repo/shared-config/prettier';

export default prettierConfig;
`;

const viteTemplate = `import { createSimpleLibraryViteConfig } from '@repo/shared-config/vite';

export default createSimpleLibraryViteConfig(import.meta.url);
`;

const vitestTemplate = `import { defineConfig } from 'vitest/config';

import { createNodeLibraryTestConfig } from '@repo/shared-config/vitest';

export default defineConfig({
  test: createNodeLibraryTestConfig({ rootDir: import.meta.dirname }),
});
`;

const readmeTemplate = ({ packageName }) => `# ${packageName}
`;

const indexTemplate = `export {};
`;

const smokeTestTemplate = ({ packageName }) => `import * as pkg from './index';

describe('${packageName}', () => {
  it('loads', () => {
    expect(pkg).toBeDefined();
  });
});
`;

const updateRootScripts = ({ directoryName, packageName }) => {
  const rootPackage = JSON.parse(readFileSync(ROOT_PACKAGE_JSON, 'utf8'));

  rootPackage.scripts = {
    ...rootPackage.scripts,
    [`quality:ci:${directoryName}`]: `pnpm run quality:ci -- --filter=${packageName}`,
  };
  writeFileSync(ROOT_PACKAGE_JSON, `${JSON.stringify(rootPackage, null, 2)}\n`);
};

const writePackageFiles = ({ directoryName, packageName, isPublished }) => {
  const packageDir = resolve(PACKAGES_DIR, directoryName);

  if (existsSync(packageDir)) {
    throw new Error(`Package directory already exists: ${packageDir}`);
  }

  mkdirSync(resolve(packageDir, 'src'), { recursive: true });

  const packageJson = isPublished
    ? publishedPackageJson({ packageName, directoryName })
    : internalPackageJson({ packageName, directoryName });

  writeFileSync(resolve(packageDir, 'package.json'), `${JSON.stringify(packageJson, null, 2)}\n`);
  writeFileSync(resolve(packageDir, 'tsconfig.json'), tsconfigTemplate({ isPublished }));
  writeFileSync(resolve(packageDir, 'eslint.config.ts'), eslintTemplate);
  writeFileSync(resolve(packageDir, 'prettier.config.ts'), prettierTemplate);
  writeFileSync(
    resolve(packageDir, isPublished ? 'vite.config.ts' : 'vitest.config.ts'),
    isPublished ? viteTemplate : vitestTemplate,
  );
  writeFileSync(resolve(packageDir, 'README.md'), readmeTemplate({ packageName }));
  writeFileSync(resolve(packageDir, 'src/index.ts'), indexTemplate);
  writeFileSync(resolve(packageDir, 'src/index.test.ts'), smokeTestTemplate({ packageName }));
};

try {
  const config = parseArguments();
  writePackageFiles(config);
  updateRootScripts(config);

  if (config.isPublished) {
    execFileSync('node', [resolve(ROOT_DIR, 'scripts/check-package-fields.mjs'), '--fix'], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
    });
  }

  execFileSync('pnpm', ['exec', 'syncpack', 'format'], { cwd: ROOT_DIR, stdio: 'inherit' });

  console.log(`Created package ${config.packageName} in packages/${config.directoryName}`);
  console.log('Next steps:');
  console.log('1) pnpm install');
  console.log(`2) pnpm run quality:ci:${config.directoryName}`);

  if (config.isPublished) {
    console.log(
      '3) To release it, add it to RELEASABLE_PACKAGES and the package options in .github/workflows/release.yml',
    );
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`new:package failed: ${message}`);
  process.exit(1);
}
