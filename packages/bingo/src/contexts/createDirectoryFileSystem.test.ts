import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { createReadingFileSystem } from 'bingo-systems';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDirectoryFileSystem } from './createDirectoryFileSystem.ts';

describe(createDirectoryFileSystem, () => {
  it('returns the file system as-is when the directory is the current one', () => {
    const base = createReadingFileSystem();

    expect(createDirectoryFileSystem(base, '.')).toBe(base);
  });

  it('resolves relative paths against the directory', async () => {
    const base = {
      glob: vi.fn(),
      readDirectory: vi.fn().mockResolvedValue(['a']),
      readFile: vi.fn().mockResolvedValue('contents'),
    };
    const scoped = createDirectoryFileSystem(base, '../target');

    expect(await scoped.readFile('./marker.txt')).toBe('contents');
    expect(await scoped.readDirectory('src')).toEqual(['a']);
    expect(base.readFile).toHaveBeenCalledWith(path.join('../target', 'marker.txt'));
    expect(base.readDirectory).toHaveBeenCalledWith(path.join('../target', 'src'));
  });

  it('leaves absolute paths alone', async () => {
    const base = {
      glob: vi.fn(),
      readDirectory: vi.fn().mockResolvedValue([]),
      readFile: vi.fn().mockResolvedValue(''),
    };
    const scoped = createDirectoryFileSystem(base, '../target');
    const absolute = path.resolve('somewhere', 'marker.txt');

    await scoped.readFile(absolute);
    await scoped.readDirectory(path.dirname(absolute));

    expect(base.readFile).toHaveBeenCalledWith(absolute);
    expect(base.readDirectory).toHaveBeenCalledWith(path.dirname(absolute));
  });

  it('treats an undefined directory as the current one', () => {
    const base = createReadingFileSystem();

    expect(createDirectoryFileSystem(base, undefined)).toBe(base);
  });

  describe('with real files', () => {
    let temp: string;
    const originalCwd = process.cwd();

    beforeEach(async () => {
      temp = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-directory-')));
      await fs.mkdir(path.join(temp, 'cwd'));
      await fs.mkdir(path.join(temp, 'target', 'sub'), { recursive: true });
      await fs.writeFile(path.join(temp, 'cwd', 'marker.txt'), 'cwd');
      await fs.writeFile(path.join(temp, 'cwd', 'other.txt'), 'cwd');
      await fs.writeFile(path.join(temp, 'target', 'marker.txt'), 'target');
      await fs.writeFile(path.join(temp, 'target', 'sub', 'nested.txt'), 'target');
      process.chdir(path.join(temp, 'cwd'));
    });

    afterEach(async () => {
      process.chdir(originalCwd);
      await fs.rm(temp, { force: true, recursive: true });
    });

    it('reads from a relative directory', async () => {
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), '../target');

      expect(await scoped.readFile('marker.txt')).toBe('target');
      expect((await scoped.readDirectory('.')).toSorted()).toEqual(['marker.txt', 'sub']);
    });

    it('reads from an absolute directory', async () => {
      const scoped = createDirectoryFileSystem(
        createReadingFileSystem(),
        path.join(temp, 'target'),
      );

      expect(await scoped.readFile('marker.txt')).toBe('target');
    });

    it('still reads absolute paths', async () => {
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), '../target');

      expect(await scoped.readFile(path.join(temp, 'cwd', 'other.txt'))).toBe('cwd');
    });

    it('globs relative to the directory', async () => {
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), '../target');

      expect((await scoped.glob('**/*.txt')).toSorted()).toEqual([
        'marker.txt',
        path.join('sub', 'nested.txt'),
      ]);
      expect(await scoped.glob(['sub/*.txt', 'nothing.txt'])).toEqual([
        path.join('sub', 'nested.txt'),
      ]);
    });

    it('globs every pattern', async () => {
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), '../target');

      expect((await scoped.glob(['sub/*.txt', 'marker.txt'])).toSorted()).toEqual([
        'marker.txt',
        path.join('sub', 'nested.txt'),
      ]);
    });

    it('returns . for the directory itself', async () => {
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), '../target');

      expect(await scoped.glob('.')).toEqual(['.']);
    });

    it('globs absolute patterns as they are', async () => {
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), '../target');
      const pattern = path.join(temp, 'cwd', '*.txt');

      expect((await scoped.glob(pattern)).toSorted()).toEqual([
        path.join(temp, 'cwd', 'marker.txt'),
        path.join(temp, 'cwd', 'other.txt'),
      ]);
    });

    it('does not repeat paths matched by more than one pattern', async () => {
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), '../target');

      expect((await scoped.glob(['**/*.txt', 'sub/*.txt'])).toSorted()).toEqual([
        'marker.txt',
        path.join('sub', 'nested.txt'),
      ]);
    });

    it('globs in a directory whose name has an exclamation mark', async () => {
      await fs.mkdir(path.join(temp, 'cwd', 'a!b'));
      await fs.writeFile(path.join(temp, 'cwd', 'a!b', 'file.txt'), '');
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), 'a!b');

      expect(await scoped.glob('*.txt')).toEqual(['file.txt']);
    });

    it('globs in a directory whose name looks like a negated pattern', async () => {
      await fs.mkdir(path.join(temp, 'cwd', 'a!(b)'));
      await fs.mkdir(path.join(temp, 'cwd', 'abcd'));
      await fs.writeFile(path.join(temp, 'cwd', 'a!(b)', 'file.txt'), '');
      await fs.writeFile(path.join(temp, 'cwd', 'abcd', 'file.txt'), '');
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), 'a!(b)');

      expect(await scoped.glob('*.txt')).toEqual(['file.txt']);
    });

    // Windows doesn't allow these characters in names
    it.skipIf(process.platform === 'win32').each(['a*b', 'a?b'])(
      'globs in a directory named %s',
      async (name) => {
        await fs.mkdir(path.join(temp, 'cwd', name));
        await fs.mkdir(path.join(temp, 'cwd', 'axb'));
        await fs.writeFile(path.join(temp, 'cwd', name, 'file.txt'), '');
        await fs.writeFile(path.join(temp, 'cwd', 'axb', 'file.txt'), '');
        const scoped = createDirectoryFileSystem(createReadingFileSystem(), name);

        expect(await scoped.glob('*.txt')).toEqual(['file.txt']);
      },
    );

    it('globs in a directory whose name has glob characters', async () => {
      await fs.mkdir(path.join(temp, 'cwd', '[odd] (dir)'));
      await fs.writeFile(path.join(temp, 'cwd', '[odd] (dir)', 'file.txt'), '');
      const scoped = createDirectoryFileSystem(createReadingFileSystem(), '[odd] (dir)');

      expect(await scoped.glob('*.txt')).toEqual(['file.txt']);
    });
  });
});
