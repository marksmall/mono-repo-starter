import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import dts from 'vite-plugin-dts';
import { defineConfig } from 'vitest/config';

import { createNodeLibraryTestConfig } from './vitest.config.ts';

type DtsPluginOptions = {
  exclude?: string[];
};

type SimpleLibraryViteConfigOptions = {
  dtsExclude?: string[];
};

const resolveRootDir = (moduleUrl: string): string => fileURLToPath(new URL('.', moduleUrl));

const createCopyRootFilesPlugin = (rootDir: string) => ({
  name: 'copy-root-files',
  closeBundle: () => {
    const readmePath = resolve(rootDir, 'README.md');
    const packageJsonPath = resolve(rootDir, 'package.json');

    if (existsSync(readmePath)) {
      cpSync(readmePath, resolve(rootDir, 'dist/README.md'));
    }

    if (existsSync(packageJsonPath)) {
      cpSync(packageJsonPath, resolve(rootDir, 'dist/package.json'));
    }
  },
});

const createDtsPlugin = ({ exclude = [] }: DtsPluginOptions) =>
  dts({
    insertTypesEntry: true,
    exclude,
  });

export const createSimpleLibraryViteConfig = (
  moduleUrl: string,
  { dtsExclude = [] }: SimpleLibraryViteConfigOptions = {},
) => {
  const rootDir = resolveRootDir(moduleUrl);

  return defineConfig({
    plugins: [
      createDtsPlugin({
        exclude: ['**/*.test.ts', '**/__tests__/**', 'vite.config.ts', ...dtsExclude],
      }),
      createCopyRootFilesPlugin(rootDir),
    ],
    build: {
      lib: {
        entry: resolve(rootDir, 'src/index.ts'),
        formats: ['es'],
        fileName: 'index',
      },
      rollupOptions: {
        external: (id: string) => !id.startsWith('.') && !id.startsWith('/'),
      },
    },
    test: createNodeLibraryTestConfig({ rootDir }),
  });
};