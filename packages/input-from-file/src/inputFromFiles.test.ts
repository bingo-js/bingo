import { testInput } from 'bingo-testers';
import { describe, expect, it } from 'vitest';

import { inputFromFiles } from './inputFromFiles.ts';

describe(inputFromFiles, () => {
  it("returns the file's text when it exists", async () => {
    const text = 'abc123';

    const actual = await testInput(inputFromFiles, {
      props: {
        filePaths: ['file.txt'],
      },
      fs: {
        readFile: () => Promise.resolve(text),
      },
    });

    expect(actual).toEqual([text]);
  });

  it('returns the text of multiple filepaths when they exist', async () => {
    const text1 = 'abc123';
    const text2 = 'def456';

    const actual = await testInput(inputFromFiles, {
      props: {
        filePaths: ['file-1.txt', 'file-2.txt'],
      },
      fs: {
        readFile: (filePath) => {
          if (filePath === 'file-1.txt') {
            return Promise.resolve(text1);
          }
          if (filePath === 'file-2.txt') {
            return Promise.resolve(text2);
          }
          return Promise.reject(new Error(`File not found: ${filePath}`));
        },
      },
    });

    expect(actual).toEqual([text1, text2]);
  });

  it('returns the text of multiple files when they match a glob pattern', async () => {
    const text1 = 'abc123';
    const text2 = 'def456';

    const actual = await testInput(inputFromFiles, {
      props: {
        globPatterns: ['file-*.txt'],
      },
      fs: {
        glob: () => Promise.resolve(['file-1.txt', 'file-2.txt']),
        readFile: (filePath) => {
          if (filePath === 'file-1.txt') {
            return Promise.resolve(text1);
          }
          if (filePath === 'file-2.txt') {
            return Promise.resolve(text2);
          }
          return Promise.reject(new Error(`File not found: ${filePath}`));
        },
      },
    });

    expect(actual).toEqual([text1, text2]);
  });

  it('returns an error when reading the file rejects with an error', async () => {
    const error = new Error('Oh no!');
    const actual = await testInput(inputFromFiles, {
      props: {
        filePaths: ['file.txt'],
      },
      fs: {
        readFile: () => Promise.reject(error),
      },
    });

    expect(actual).toEqual(error);
  });

  it('returns an error when reading the file rejects with a string', async () => {
    const error = new Error('Oh no!');
    const actual = await testInput(inputFromFiles, {
      props: {
        filePaths: ['file.txt'],
      },
      fs: {
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
        readFile: () => Promise.reject(error.message),
      },
    });

    expect(actual).toEqual(error);
  });
});
