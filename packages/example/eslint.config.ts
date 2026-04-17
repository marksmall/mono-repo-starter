import { createLibraryEslintConfig } from '@repo/shared-config/eslint';

export default createLibraryEslintConfig({
  globals: {
    process: 'readonly',
  },
});