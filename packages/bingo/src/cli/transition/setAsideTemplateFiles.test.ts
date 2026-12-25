import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setAsideTemplateFiles } from './setAsideTemplateFiles.ts';

const mockLog = {
  step: vi.fn(),
  warn: vi.fn(),
};

vi.mock('@clack/prompts', () => ({
  get log() {
    return mockLog;
  },
}));

const mockRename = vi.fn<typeof fs.renameSync>();
const mockRm = vi.fn<typeof fs.rmSync>();
const mockRmAsync = vi.fn<typeof fs.promises.rm>();

vi.mock('node:fs', async (importOriginal) => {
  const original = await importOriginal<typeof fs>();

  return {
    ...original,
    promises: {
      ...original.promises,
      get rm() {
        return mockRmAsync;
      },
    },
    get renameSync() {
      return mockRename;
    },
    get rmSync() {
      return mockRm;
    },
  };
});

const actualFs = await vi.importActual<typeof fs>('node:fs');

const display = { logError: vi.fn() };

const originalCwd = process.cwd();

describe(setAsideTemplateFiles, { timeout: 30_000 }, () => {
  let root: string;
  let repository: string;
  let exitListeners: ((code: number) => void)[];

  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();

  const readDirectory = (directory: string) => fs.readdirSync(directory).toSorted();

  const createRepository = (directory: string) => {
    fs.mkdirSync(path.join(directory, 'src'), { recursive: true });
    fs.mkdirSync(path.join(directory, 'node_modules/dependency'), { recursive: true });
    fs.writeFileSync(path.join(directory, '.gitignore'), 'node_modules\n');
    fs.writeFileSync(path.join(directory, 'README.md'), 'From the template');
    fs.writeFileSync(path.join(directory, 'src/index.js'), 'index');
    fs.writeFileSync(path.join(directory, 'src/run.sh'), 'echo', { mode: 0o755 });
    fs.writeFileSync(path.join(directory, 'node_modules/dependency/index.js'), 'dependency');
    git(directory, 'init');
    git(directory, 'add', '-A');
    git(directory, 'commit', '--message', 'Initial commit');
    git(directory, 'tag', 'v1');
    git(directory, 'tag', '--annotate', 'v2', '--message', 'annotated');
  };

  const snapshot = (directory: string) => ({
    dependency: fs.readFileSync(path.join(directory, 'node_modules/dependency/index.js'), 'utf8'),
    files: readDirectory(directory),
    modes: ['src', 'src/run.sh'].map((file) => fs.statSync(path.join(directory, file)).mode),
    status: git(directory, 'status', '--porcelain'),
    tags: git(directory, 'show-ref', '--tags'),
  });

  const getAsidePaths = (gitDirectory = path.join(repository, '.git')) =>
    readDirectory(gitDirectory)
      .filter((child) => child.startsWith('bingo-cleared-'))
      .map((child) => path.join(gitDirectory, child));

  const setAside = async (directory = repository) =>
    await setAsideTemplateFiles(directory, display);

  const getNewExitListeners = () =>
    process.listeners('exit').filter((listener) => !exitListeners.includes(listener));

  const createError = (code: string) => Object.assign(new Error(`${code}: mocked`), { code });

  beforeEach(() => {
    root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'bingo-set-aside-')));
    repository = path.join(root, 'repository');
    exitListeners = process.listeners('exit');

    mockRename.mockImplementation(actualFs.renameSync);
    mockRm.mockImplementation(actualFs.rmSync);
    mockRmAsync.mockImplementation(actualFs.promises.rm);

    // Git hooks set variables such as GIT_DIR that would point at this repository.
    for (const key of Object.keys(process.env).filter((key) => key.startsWith('GIT_'))) {
      vi.stubEnv(key, undefined);
    }

    const config = path.join(root, 'gitconfig');
    fs.writeFileSync(
      config,
      '[core]\n  autocrlf = false\n[init]\n  defaultBranch = main\n[user]\n  email = test@example.com\n  name = Test\n',
    );
    vi.stubEnv('GIT_CONFIG_GLOBAL', config);
    vi.stubEnv('GIT_CONFIG_SYSTEM', config);

    createRepository(repository);
  }, 30_000);

  afterEach(() => {
    process.chdir(originalCwd);
    for (const listener of getNewExitListeners()) {
      process.off('exit', listener);
    }
    vi.unstubAllEnvs();
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('clears everything except .git, and all tags', async () => {
    await setAside();

    expect(readDirectory(repository)).toEqual(['.git']);
    expect(git(repository, 'tag')).toBe('');
  });

  it('does not delete a branch that a symbolic tag refers to', async () => {
    git(repository, 'branch', 'feature');
    git(repository, 'symbolic-ref', 'refs/tags/latest', 'refs/heads/feature');

    await setAside();

    expect(git(repository, 'tag')).toBe('');
    expect(git(repository, 'branch', '--format=%(refname:short)')).toBe('feature\nmain');
  });

  it('puts files and tags back when restored', async () => {
    const before = snapshot(repository);
    const { restore } = await setAside();

    restore();

    expect(snapshot(repository)).toEqual(before);
    expect(getAsidePaths()).toEqual([]);
    expect(getNewExitListeners()).toEqual([]);
    expect(mockLog.step).toHaveBeenCalledExactlyOnceWith('Restored cleared files');
  });

  it('deletes files and tags when discarded, even if restored afterwards', async () => {
    const { discard, restore } = await setAside();

    await discard();
    restore();

    expect(readDirectory(repository)).toEqual(['.git']);
    expect(git(repository, 'tag')).toBe('');
    expect(getAsidePaths()).toEqual([]);
    expect(getNewExitListeners()).toEqual([]);
    expect(mockLog.step).not.toHaveBeenCalled();
  });

  it('warns instead of failing when discarded files cannot be deleted', async () => {
    const { discard } = await setAside();
    mockRmAsync.mockRejectedValueOnce(new Error('Oh no!'));

    await discard();

    expect(mockLog.warn).toHaveBeenCalledExactlyOnceWith(
      `Could not delete ${getAsidePaths()[0]}: Oh no!`,
    );
  });

  it('restores when the process exits', async () => {
    const before = snapshot(repository);
    await setAside();
    const listeners = getNewExitListeners();

    expect(listeners).toHaveLength(1);
    listeners[0](0);

    expect(snapshot(repository)).toEqual(before);
    expect(getNewExitListeners()).toEqual([]);
  });

  it('restores only the directory when it is inside of a repository', async () => {
    const directory = path.join(repository, 'packages/nested');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'index.js'), 'nested');

    const { restore } = await setAside(directory);
    const during = [readDirectory(directory), readDirectory(repository)];
    restore();

    expect(during).toEqual([
      [],
      ['.git', '.gitignore', 'README.md', 'node_modules', 'packages', 'src'],
    ]);
    expect(fs.readFileSync(path.join(directory, 'index.js'), 'utf8')).toBe('nested');
    expect(getAsidePaths()).toEqual([]);
  });

  it('restores a linked worktree', async () => {
    const worktree = path.join(root, 'worktree');
    git(repository, 'worktree', 'add', worktree);

    const { restore } = await setAside(worktree);
    const during = readDirectory(worktree);
    restore();

    expect(during).toEqual(['.git']);
    expect(readDirectory(worktree)).toEqual(['.git', '.gitignore', 'README.md', 'src']);
    expect(git(worktree, 'status', '--porcelain')).toBe('');
    expect(git(worktree, 'tag')).toBe('v1\nv2');
    expect(getAsidePaths(path.join(repository, '.git/worktrees/worktree'))).toEqual([]);
  });

  it('restores what was already cleared when something cannot be cleared', async () => {
    const before = snapshot(repository);
    mockRename.mockImplementation((from, to) => {
      if (path.basename(from as string) === 'src') {
        throw createError('EACCES');
      }
      actualFs.renameSync(from, to);
    });

    await expect(setAside()).rejects.toThrow('EACCES: mocked');

    expect(snapshot(repository)).toEqual(before);
    expect(getAsidePaths()).toEqual([]);
    expect(getNewExitListeners()).toEqual([]);
  });

  it('restores instead of merging directories when clearing', async () => {
    const before = snapshot(repository);
    mockRename.mockImplementationOnce((from, to) => {
      actualFs.renameSync(from, to);
      // On a case-insensitive file system, this could be from a directory named SRC.
      fs.mkdirSync(path.join(path.dirname(to as string), 'src'));
    });

    await expect(setAside()).rejects.toThrow('src already exists');

    expect(snapshot(repository)).toEqual(before);
    expect(getAsidePaths()).toEqual([]);
  });

  it('keeps cleared files instead of replacing anything created in the meantime', async () => {
    const { restore } = await setAside();
    fs.writeFileSync(path.join(repository, 'README.md'), 'New');
    fs.mkdirSync(path.join(repository, 'src'));
    fs.symlinkSync('missing', path.join(repository, 'src/index.js'));

    restore();

    const [asidePath] = getAsidePaths();
    expect(fs.readFileSync(path.join(repository, 'README.md'), 'utf8')).toBe('New');
    expect(fs.readlinkSync(path.join(repository, 'src/index.js'))).toBe('missing');
    expect(readDirectory(path.join(repository, 'src'))).toEqual(['index.js', 'run.sh']);
    expect(readDirectory(repository)).toContain('node_modules');
    expect(readDirectory(path.join(asidePath, 'files'))).toEqual(['README.md', 'src']);
    expect(readDirectory(path.join(asidePath, 'files/src'))).toEqual(['index.js']);
    expect(git(repository, 'tag')).toBe('v1\nv2');
    expect(display.logError).toHaveBeenCalledExactlyOnceWith(
      new Error(
        [
          `Some cleared files could not be restored. They are in ${asidePath}:`,
          `- README.md: ${path.join(repository, 'README.md')} already exists`,
          `- src: ${path.join(repository, 'src/index.js')} already exists`,
        ].join('\n'),
      ),
    );
    expect(mockLog.step).not.toHaveBeenCalled();
  });

  it('does not restore files through a symlink created in the meantime', async () => {
    const { restore } = await setAside();
    const target = path.join(root, 'target');
    fs.mkdirSync(target);
    fs.symlinkSync(target, path.join(repository, 'src'));

    restore();

    expect(readDirectory(target)).toEqual([]);
    expect(readDirectory(path.join(getAsidePaths()[0], 'files/src'))).toEqual([
      'index.js',
      'run.sh',
    ]);
  });

  it('restores tags and reports where files are when they cannot be listed', async () => {
    const { restore } = await setAside();
    const [asidePath] = getAsidePaths();
    fs.renameSync(path.join(asidePath, 'files'), path.join(asidePath, 'moved'));

    restore();

    expect(git(repository, 'tag')).toBe('v1\nv2');
    expect(getAsidePaths()).toEqual([asidePath]);
    expect(display.logError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: expect.stringContaining(`They are in ${asidePath}:\n- Files: ENOENT`),
      }),
    );
  });

  it('keeps cleared tags instead of replacing any created in the meantime', async () => {
    const tags = git(
      repository,
      'for-each-ref',
      '--format=create %(refname) %(objectname)',
      'refs/tags',
    );
    const { restore } = await setAside();
    git(repository, 'commit', '--allow-empty', '--message', 'New');
    git(repository, 'tag', 'v1');

    restore();

    expect(git(repository, 'rev-parse', 'v1')).toBe(git(repository, 'rev-parse', 'HEAD'));
    expect(fs.existsSync(path.join(repository, 'README.md'))).toBe(true);
    expect(fs.readFileSync(path.join(getAsidePaths()[0], 'tags'), 'utf8')).toBe(`${tags}\n`);
    expect(display.logError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: expect.stringContaining('- Git tags: ') }),
    );
  });

  it('copies files that are on a different file system', async () => {
    fs.symlinkSync('.gitignore', path.join(repository, 'link'));
    fs.chmodSync(path.join(repository, 'src'), 0o700);
    fs.symlinkSync('missing', path.join(repository, 'src/dangling'));
    const before = snapshot(repository);
    mockRename.mockImplementation(() => {
      throw createError('EXDEV');
    });

    const { restore } = await setAside();
    const during = readDirectory(repository);
    restore();

    expect(during).toEqual(['.git']);
    expect(snapshot(repository)).toEqual(before);
    expect(fs.readlinkSync(path.join(repository, 'link'))).toBe('.gitignore');
    expect(fs.readlinkSync(path.join(repository, 'src/dangling'))).toBe('missing');
    expect(getAsidePaths()).toEqual([]);
  });

  it('restores a directory that could only be partially moved', async () => {
    fs.symlinkSync('missing', path.join(repository, 'src/dangling'));
    const before = snapshot(repository);
    mockRename.mockImplementation(() => {
      throw createError('EXDEV');
    });
    mockRm.mockImplementation((target, options) => {
      if (target === path.join(repository, 'src/index.js')) {
        throw createError('EBUSY');
      }
      actualFs.rmSync(target, options);
    });

    await expect(setAside()).rejects.toThrow('EBUSY: mocked');

    expect(snapshot(repository)).toEqual(before);
    expect(fs.readlinkSync(path.join(repository, 'src/dangling'))).toBe('missing');
    expect(getAsidePaths()).toEqual([]);
  });

  it('leaves tags alone when they cannot be deleted', async () => {
    const before = snapshot(repository);
    fs.mkdirSync(path.join(repository, '.git/hooks'), { recursive: true });
    fs.writeFileSync(
      path.join(repository, '.git/hooks/reference-transaction'),
      '#!/bin/sh\nexit 1\n',
      { mode: 0o755 },
    );

    const { restore } = await setAside();
    const during = [readDirectory(repository), git(repository, 'tag')];
    restore();

    expect(during).toEqual([['.git'], 'v1\nv2']);
    expect(snapshot(repository)).toEqual(before);
    expect(getAsidePaths()).toEqual([]);
  });

  // Windows doesn't allow deleting the current working directory.
  it.skipIf(process.platform === 'win32').each(['src', 'src/a', 'src/a/b/c'])(
    'clears and restores a relative directory when run from %s inside of it',
    async (child) => {
      const workingDirectory = path.join(repository, child);
      const directory = path.relative(workingDirectory, repository);
      fs.mkdirSync(workingDirectory, { recursive: true });
      const before = snapshot(repository);
      process.chdir(workingDirectory);

      const { restore } = await setAside(directory);
      const during = readDirectory(directory);
      restore();

      expect(during).toEqual(['.git']);
      expect(snapshot(repository)).toEqual(before);
      expect(fs.existsSync(workingDirectory)).toBe(true);
    },
  );
});
