import path from 'node:path';

import type { Octokit } from 'octokit';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createInput } from '../creators/createInput.ts';
import { createSystemContext } from './createSystemContext.ts';

const mockOfflineFetchers = {
  variant: 'offline',
};

const mockSystemFetchers = {
  variant: 'system',
};

const mockSystemRunner = vi.fn();

const mockWritingFileSystem = {
  glob: vi.fn(),
  readDirectory: vi.fn(),
  readFile: vi.fn(),
  removeFile: vi.fn(),
  writeDirectory: vi.fn(),
  writeFile: vi.fn(),
};

vi.mock('bingo-systems', () => ({
  createSystemFetchers: () => mockSystemFetchers,
  createSystemFetchersOffline: () => mockOfflineFetchers,
  createSystemRunner: () => mockSystemRunner,
  createWritingFileSystem: () => mockWritingFileSystem,
}));

const inputDoubler = createInput({
  props: {
    value: z.number(),
  },
  produce: ({ props }) => props.value * 2,
});

const mockDisplay = {
  item: vi.fn(),
  log: vi.fn(),
};

vi.mock('./createDisplay.js', () => ({
  createDisplay: () => mockDisplay,
}));

describe(createSystemContext, () => {
  describe('display', () => {
    it('uses the provided display when it exists', () => {
      const provided = {
        item: vi.fn(),
        log: vi.fn(),
      };

      const { display } = createSystemContext({
        directory: '.',
        display: provided,
      });

      expect(display).toBe(provided);
    });

    it('creates a system display when display is not provided', () => {
      const { display } = createSystemContext({ directory: '.' });

      expect(display).toBe(mockDisplay);
    });
  });

  describe('fetchers', () => {
    it('uses the provided fetchers when it exists', () => {
      const provided = {
        fetch: vi.fn(),
        octokit: {} as Octokit,
      };

      const { fetchers } = createSystemContext({
        directory: '.',
        fetchers: provided,
      });

      expect(fetchers).toBe(provided);
    });

    it('creates standard fetchers when fetchers and offline are not provided', () => {
      const { fetchers } = createSystemContext({ directory: '.' });

      expect(fetchers).toBe(mockSystemFetchers);
    });

    it('creates offline fetchers when fetchers is not provided and offline is true', () => {
      const { fetchers } = createSystemContext({
        directory: '.',
        offline: true,
      });

      expect(fetchers).toBe(mockOfflineFetchers);
    });
  });

  describe('fs', () => {
    it('uses the provided fs when it exists', () => {
      const provided = {
        glob: vi.fn(),
        readDirectory: vi.fn(),
        readFile: vi.fn(),
        removeFile: vi.fn(),
        writeDirectory: vi.fn(),
        writeFile: vi.fn(),
      };

      const { fs } = createSystemContext({
        directory: '.',
        fs: provided,
      });

      expect(fs).toBe(provided);
    });

    it('creates a writing file system when fs is not provided', () => {
      const { fs } = createSystemContext({ directory: '.' });

      expect(fs).toBe(mockWritingFileSystem);
    });
  });

  describe('runner', () => {
    it('uses the provided runner when it exists', () => {
      const provided = vi.fn();

      const { runner } = createSystemContext({
        directory: '.',
        runner: provided,
      });

      expect(runner).toBe(provided);
    });

    it('creates a writing file system when runner is not provided', () => {
      const { runner } = createSystemContext({ directory: '.' });

      expect(runner).toBe(mockSystemRunner);
    });
  });

  describe('take', () => {
    it('does not enable offline when settings.offline is not enabled', () => {
      const input = vi.fn();
      const { take } = createSystemContext({ directory: '.' });

      take(input);

      expect(input).toHaveBeenCalledWith(
        expect.objectContaining({
          offline: undefined,
        }),
      );
    });

    it('enables offline when settings.offline is true', () => {
      const input = vi.fn();
      const { take } = createSystemContext({ directory: '.', offline: true });

      take(input);

      expect(input).toHaveBeenCalledWith(
        expect.objectContaining({
          offline: true,
        }),
      );
    });

    it('reads files for inputs relative to the directory', async () => {
      mockWritingFileSystem.readFile.mockResolvedValueOnce('target');
      const { take } = createSystemContext({ directory: '../target' });

      const actual = await take(({ fs }) => fs.readFile('marker.txt'), undefined as never);

      expect(actual).toBe('target');
      expect(mockWritingFileSystem.readFile).toHaveBeenCalledWith(
        path.join('../target', 'marker.txt'),
      );
    });

    it('reads files only once relative to the directory when a context is made from another', async () => {
      mockWritingFileSystem.readFile.mockClear();
      const first = createSystemContext({ directory: '../target' });
      const { take } = createSystemContext({ directory: '../target', ...first });

      await take(({ fs }) => fs.readFile('marker.txt'), undefined as never);

      expect(mockWritingFileSystem.readFile).toHaveBeenCalledExactlyOnceWith(
        path.join('../target', 'marker.txt'),
      );
    });

    it('does not change the file system of the context', () => {
      const { fs } = createSystemContext({ directory: '../target' });

      expect(fs).toBe(mockWritingFileSystem);
    });

    it('passes props to an input with a props schema', () => {
      const { take } = createSystemContext({ directory: '.' });

      const actual = take(inputDoubler, { value: 2 });

      expect(actual).toBe(4);
    });
  });
});
