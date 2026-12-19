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
      stdout: '.env\0my file.txt\0"quoted".txt\0coverage/c\0',
    });

    expect(await listIgnoredFiles(runner)).toEqual([
      '.env',
      'my file.txt',
      '"quoted".txt',
      'coverage/c',
    ]);
  });

  it('lists shallower files first', async () => {
    const runner = vi.fn().mockResolvedValueOnce({
      failed: false,
      stdout: '.angular/cache/a\0.angular/cache/b\0.env\0a/.env\0',
    });

    expect(await listIgnoredFiles(runner)).toEqual([
      '.env',
      'a/.env',
      '.angular/cache/a',
      '.angular/cache/b',
    ]);
  });

  it('excludes node_modules and .DS_Store at any depth', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ failed: false, stdout: '' });

    await listIgnoredFiles(runner);

    expect(runner).toHaveBeenCalledWith(
      'git ls-files --others --ignored --exclude-standard -z -- . :(exclude,glob)**/node_modules :(exclude,glob)**/node_modules/** :(exclude,glob)**/.DS_Store',
    );
  });

  it('lists only files that are ignored and not safe to delete in a real repository', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-ignored-'));

    try {
      const files: Record<string, string> = {
        '.DS_Store': '',
        '.env': '',
        '.gitignore': '.env\nnode_modules\n.DS_Store\ncoverage\n*.log\n',
        'coverage/c.json': '',
        'my file.log': '',
        'node_modules/x/index.js': '',
        'packages/a/.DS_Store': '',
        'packages/a/node_modules/z.js': '',
        'say "hi".log': '',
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
        'coverage/c.json',
        'my file.log',
        'say "hi".log',
      ]);
    } finally {
      await fs.rm(directory, { force: true, recursive: true });
    }
  });
});
