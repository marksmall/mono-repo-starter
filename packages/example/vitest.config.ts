import { defineConfig } from 'vitest/config';

import { createNodeLibraryTestConfig } from '@repo/shared-config/vitest';

export default defineConfig({
  test: createNodeLibraryTestConfig({ rootDir: import.meta.dirname }),
});
