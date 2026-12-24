import type { KnipConfig } from 'knip';

// A trailing "!" marks a pattern that also counts for `knip --production`, which leaves out
// tests, scripts and config so that code only they use shows up as unused. Packages need no
// entry here: knip takes their entries from package.json "exports" and "scripts".
const config: KnipConfig = {
  workspaces: {
    // Only tooling lives at the root, so production mode has nothing to check here (no "!").
    '.': {
      project: ['*.ts', 'scripts/*.mjs'],
    },
  },
};

export default config;
