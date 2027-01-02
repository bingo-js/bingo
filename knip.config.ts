import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  ignore: ['.claude/worktrees/**'],
  ignoreExportsUsedInFile: { interface: true, type: true },
  workspaces: {
    '.': {
      ignoreDependencies: ['@changesets/cli'],
    },
    'packages/bingo': {
      project: ['src/**/*.ts!'],
    },
    'packages/bingo-testers': {
      project: ['src/**/*.ts!'],
    },
  },
};

export default config;
