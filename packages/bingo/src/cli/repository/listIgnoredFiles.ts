import type { SystemRunner } from 'bingo-systems';

const command = [
  'git ls-files --others --ignored --exclude-standard -z --',
  '.',
  ':(exclude,glob)**/node_modules',
  ':(exclude,glob)**/node_modules/**',
  ':(exclude,glob)**/.DS_Store',
].join(' ');

export const listIgnoredFiles = async (runner: SystemRunner): Promise<string[] | undefined> => {
  const result = await runner(command);

  if (result.failed) {
    return undefined;
  }

  return (result.stdout?.toString() ?? '')
    .split('\0')
    .filter(Boolean)
    .map((file) => ({ depth: file.split('/').length, file }))
    .sort((a, b) => a.depth - b.depth)
    .map(({ file }) => file);
};
