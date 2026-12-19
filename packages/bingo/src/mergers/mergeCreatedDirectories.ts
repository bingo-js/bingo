import type { CreatedDirectory, CreatedFileEntry } from 'bingo-fs';

import { mergeFileEntries } from './mergeFileEntries.ts';

export const mergeCreatedDirectories = (
  firsts: CreatedDirectory,
  seconds: CreatedDirectory,
): CreatedDirectory => {
  return mergeCreatedDirectoriesWorker(firsts, seconds, []);
};

const mergeCreatedDirectoriesWorker = (
  firsts: CreatedDirectory,
  seconds: CreatedDirectory,
  path: string[],
) => {
  const result: CreatedDirectory = { ...firsts };

  for (const i in seconds) {
    const second = seconds[i];
    if (!(i in firsts)) {
      result[i] = second;
      continue;
    }

    const first = firsts[i];
    const nextPath = [...path, i];

    const firstIsDirectory = typeof first === 'object' && !Array.isArray(first);
    const secondIsDirectory = typeof second === 'object' && !Array.isArray(second);

    if (firstIsDirectory !== secondIsDirectory) {
      throw new Error(`Conflicting created directory and file at path: '${nextPath.join('/')}'.`);
    }

    result[i] = firstIsDirectory
      ? mergeCreatedDirectoriesWorker(first, second as CreatedDirectory, nextPath)
      : mergeFileEntries(first, second as CreatedFileEntry, nextPath);
  }

  return result;
};
