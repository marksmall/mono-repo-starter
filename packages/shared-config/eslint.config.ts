import eslintConfig, { NO_RESTRICTED_STYNAX_CONFIG } from '@agrimetrics/config/eslint';
import nodeEslintConfig from '@agrimetrics/config/eslint/node';

type LibraryEslintConfigOptions = {
  /** A React library: lint .tsx too, with the shared React and accessibility rules. */
  includeTsx?: boolean;
  globals?: Record<string, 'readonly' | 'writable' | 'off'>;
};

export const createLibraryEslintConfig = ({
  includeTsx = false,
  globals = {},
}: LibraryEslintConfigOptions = {}) => {
  const sourceFiles = includeTsx ? ['**/*.ts', '**/*.tsx'] : ['**/*.ts'];

  return [
    // No `files` key, so it ignores these everywhere (the shared config's own ignores
    // entry is scoped to TypeScript files, which only narrows that one block).
    {
      name: 'ignores',
      ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'],
    },
    // The Node variant drops the React rules and declares Node's globals.
    ...(includeTsx ? eslintConfig : nodeEslintConfig),
    {
      name: 'library-overrides',
      files: sourceFiles,
      languageOptions: { globals },
      rules: {
        // TypeScript already reports undefined names, and base no-undef doesn't know
        // TS-only ambient globals such as the NodeJS namespace.
        'no-undef': 'off',
        // The shared list, plus `_` as the name of a deliberately unused parameter.
        '@typescript-eslint/naming-convention': [
          'error',
          { selector: 'parameter', format: null, filter: { regex: '^_$', match: true } },
          { selector: 'default', format: ['camelCase'] },
          { selector: 'import', format: ['camelCase', 'PascalCase'] },
          { selector: 'function', format: ['camelCase', 'PascalCase'] },
          { selector: 'typeLike', format: ['PascalCase'] },
          { selector: 'typeProperty', format: null },
          { selector: 'enumMember', format: ['PascalCase'] },
          { selector: 'variable', format: ['camelCase', 'PascalCase', 'UPPER_CASE'] },
          { selector: 'objectLiteralProperty', format: null },
          { selector: 'objectLiteralMethod', format: ['camelCase', 'PascalCase'] },
        ],
      },
    },
    {
      // Class methods are function expressions, so services written as classes allow them.
      name: 'class-service-overrides',
      files: ['**/*Service/**/*.ts'],
      rules: {
        'no-restricted-syntax': [
          'error',
          ...NO_RESTRICTED_STYNAX_CONFIG.filter(
            ({ selector }) => selector !== 'FunctionExpression',
          ),
        ],
      },
    },
    {
      name: 'test-overrides',
      files: ['**/*.test.*', '**/__tests__/**/*'],
      rules: {
        // A committed .only() silently skips the rest of the suite.
        'vitest/no-focused-tests': 'error',
      },
    },
  ];
};
