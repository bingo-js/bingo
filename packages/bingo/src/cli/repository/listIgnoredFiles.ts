import type { SystemRunner } from 'bingo-systems';

// "matching" lists an ignored folder once, rather than each of the files inside it.
const command =
  'git status --porcelain -z --ignored=matching --untracked-files=all --no-renames -- .';

const ignoredPrefix = '!! ';

const isSafeToDelete = (segments: string[]) =>
  segments.includes('node_modules') || segments.at(-1) === '.DS_Store';

export const listIgnoredFiles = async (runner: SystemRunner): Promise<string[] | undefined> => {
  const result = await runner(command);

  return result.failed
    ? undefined
    : (result.stdout?.toString() ?? '')
        .split('\0')
        .filter((entry) => entry.startsWith(ignoredPrefix))
        .map((entry) => {
          const file = entry.slice(ignoredPrefix.length);
          return { file, segments: file.split('/').filter(Boolean) };
        })
        .filter(({ segments }) => !isSafeToDelete(segments))
        .toSorted((a, b) => a.segments.length - b.segments.length)
        .map(({ file }) => file);
};
