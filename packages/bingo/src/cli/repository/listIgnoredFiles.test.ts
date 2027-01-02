import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import path from 'node:path';

import { createSystemRunner } from 'bingo-systems';
import { describe, expect, it, vi } from 'vitest';

import { listIgnoredFiles } from './listIgnoredFiles.ts';

describe(listIgnoredFiles, () => {
  it('returns an empty array when no files are ignored', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ failed: false, stdout: '' });

    expect(await listIgnoredFiles(runner)).toEqual([]);
  });

  it('returns an empty array when stdout is undefined', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ failed: false, stdout: undefined });

    expect(await listIgnoredFiles(runner)).toEqual([]);
  });

  it('returns undefined when git fails', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ failed: true, stdout: '' });

    expect(await listIgnoredFiles(runner)).toBeUndefined();
  });

  it('lists ignored files from a NUL-separated listing', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      failed: false,
      stdout: '!! .env\0!! my file.txt\0!! "quoted".txt\0!! coverage/\0',
    });

    expect(await listIgnoredFiles(runner)).toEqual([
      '.env',
      'my file.txt',
      '"quoted".txt',
      'coverage/',
    ]);
  });

  it('lists shallower files first', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      failed: false,
      stdout: '!! .angular/cache/a\0!! .angular/cache/b\0!! a/.env\0!! .env\0!! dist/\0',
    });

    expect(await listIgnoredFiles(runner)).toEqual([
      '.env',
      'dist/',
      'a/.env',
      '.angular/cache/a',
      '.angular/cache/b',
    ]);
  });

  it('excludes node_modules and .DS_Store at any depth', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      failed: false,
      stdout:
        '!! .DS_Store\0!! node_modules/\0!! a/.DS_Store\0!! a/node_modules\0!! a/node_modules/b/c.js\0!! my_node_modules/\0',
    });

    expect(await listIgnoredFiles(runner)).toEqual(['my_node_modules/']);
  });

  it('excludes entries that are not ignored', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      failed: false,
      stdout: ' M changed.txt\0?? untracked.txt\0!! .env\0',
    });

    expect(await listIgnoredFiles(runner)).toEqual(['.env']);
  });

  it('lists only ignored files and folders that are not safe to delete in a real repository', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-ignored-'));

    try {
      const files: Record<string, string> = {
        '.DS_Store': '',
        '.env': '',
        '.gitignore': '.env\nnode_modules\n.DS_Store\ncoverage\n*.log\n',
        'café.log': '',
        'coverage/c.json': '',
        'coverage/nested/d.json': '',
        'my file.log': '',
        'node_modules/x/index.js': '',
        'packages/a/.DS_Store': '',
        'packages/a/node_modules/z.js': '',
        'packages/c/coverage/e.json': '',
      };
      for (const [file, content] of Object.entries(files)) {
        await fs.mkdir(path.dirname(path.join(directory, file)), { recursive: true });
        await fs.writeFile(path.join(directory, file), content);
      }
      await fs.mkdir(path.join(directory, 'packages/b'));
      await fs.symlink('../a', path.join(directory, 'packages/b/node_modules'));
      execSync('git init -q', { cwd: directory });

      const runner = createSystemRunner(directory);

      expect((await listIgnoredFiles(runner))?.toSorted()).toEqual([
        '.env',
        'café.log',
        'coverage/',
        'my file.log',
        'packages/c/coverage/',
      ]);
    } finally {
      await fs.rm(directory, { force: true, recursive: true });
    }
  });
});
