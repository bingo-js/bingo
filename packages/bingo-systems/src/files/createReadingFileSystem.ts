import * as fs from 'node:fs/promises';

import type { ReadingFileSystem } from './types.ts';

export const createReadingFileSystem = (): ReadingFileSystem => ({
  glob: async (patterns: string | string[]) => await collect(fs.glob(patterns)),
  readDirectory: async (filePath: string) => await fs.readdir(filePath),
  readFile: async (filePath: string) => (await fs.readFile(filePath)).toString(),
});

const collect = async (matches: AsyncIterable<string>) => {
  const collected: string[] = [];

  for await (const match of matches) {
    collected.push(match);
  }

  return collected;
};
