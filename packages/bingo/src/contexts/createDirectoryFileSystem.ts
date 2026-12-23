import path from 'node:path';

import type { ReadingFileSystem } from 'bingo-systems';

/**
 * Creates a new file system with a different working directory.
 * @param base Existing file system to be wrapped.
 * @param directory Working directory for the new file system.
 * @returns A new view of the file system with a different working directory.
 */
export const createDirectoryFileSystem = <FileSystem extends ReadingFileSystem>(
  base: FileSystem,
  directory: string | undefined,
): FileSystem => {
  if (directory === undefined || path.normalize(directory) === '.') {
    return base;
  }

  const resolve = (filePath: string) =>
    path.isAbsolute(filePath) ? filePath : path.join(directory, filePath);

  const globPrefix = escapeGlob(directory);

  return {
    ...base,
    glob: async (patterns) => {
      const results = await Promise.all(
        [patterns]
          .flat()
          .map(async (pattern) =>
            path.isAbsolute(pattern)
              ? await base.glob(pattern)
              : (await base.glob(`${globPrefix}/${pattern}`)).map(
                  (match) => path.relative(directory, match) || '.',
                ),
          ),
      );

      return [...new Set(results.flat())];
    },
    readDirectory: async (directoryPath) => await base.readDirectory(resolve(directoryPath)),
    readFile: async (filePath) => await base.readFile(resolve(filePath)),
  };
};

const escapeGlob = (directory: string) =>
  directory
    .split(path.sep)
    .join('/')
    .replaceAll(/[*?[\](){}+@]/g, '[$&]');
