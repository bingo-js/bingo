import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import path from 'node:path';

import { createSystemRunner } from 'bingo-systems';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createInitialCommit } from './createInitialCommit.ts';

describe(createInitialCommit, () => {
  test('runs without --amend when amend is falsy', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: false });

    await createInitialCommit(runner, { push: false });

    expect(runner.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "git add -A",
			  ],
			  [
			    "git commit --message feat:\\ initialized\\ repo\\ ✨ --no-gpg-sign",
			  ],
			]
		`);
  });

  test('runs with --amend when amend is true', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: false });

    await createInitialCommit(runner, { amend: true, push: false });

    expect(runner.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "git add -A",
			  ],
			  [
			    "git commit --message feat:\\ initialized\\ repo\\ ✨ --amend --no-gpg-sign",
			  ],
			]
		`);
  });

  test('pushes to the remote when push is true', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: false });

    await createInitialCommit(runner, { push: true });

    expect(runner.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "git add -A",
			  ],
			  [
			    "git commit --message feat:\\ initialized\\ repo\\ ✨ --no-gpg-sign",
			  ],
			  [
			    "git push -u origin main --force",
			  ],
			]
		`);
  });

  test('returns an error without committing when staging fails', async () => {
    const cause = { failed: true };
    const runner = vi.fn().mockResolvedValueOnce(cause);

    const actual = await createInitialCommit(runner, { push: true });

    expect(actual).toMatchObject({
      cause,
      message: expect.stringContaining('Could not stage changes with Git.'),
    });
    expect(runner).toHaveBeenCalledExactlyOnceWith('git add -A');
  });

  describe('with real Git repositories', { timeout: 30_000 }, () => {
    let root: string;
    let local: string;
    let remote: string;

    const git = (cwd: string, ...args: string[]) =>
      execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();

    const commitFile = async (file: string) => {
      await fs.writeFile(path.join(local, file), file);
      git(local, 'add', '-A');
      git(local, 'commit', '--message', `Add ${file}`);
    };

    const addFailingHook = async () => {
      await fs.writeFile(
        path.join(local, '.git/hooks/pre-commit'),
        '#!/bin/sh\necho "Hook failed." >&2\nexit 1\n',
        { mode: 0o755 },
      );
    };

    const expectSynced = () => {
      expect(git(local, 'status', '--porcelain')).toBe('');
      expect(git(remote, 'rev-parse', 'main')).toBe(git(local, 'rev-parse', 'HEAD'));
    };

    beforeEach(async () => {
      root = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-initial-commit-'));
      local = path.join(root, 'local');
      remote = path.join(root, 'remote.git');

      // Git hooks set variables such as GIT_DIR that would point at this repository.
      for (const key of Object.keys(process.env).filter((key) => key.startsWith('GIT_'))) {
        vi.stubEnv(key, undefined);
      }

      const config = path.join(root, 'gitconfig');
      await fs.writeFile(
        config,
        '[init]\ndefaultBranch = main\n[user]\nemail = test@example.com\nname = Test\n',
      );
      vi.stubEnv('GIT_CONFIG_GLOBAL', config);
      vi.stubEnv('GIT_CONFIG_SYSTEM', config);

      git(root, 'init', '--bare', remote);
      git(root, 'init', local);
      git(local, 'remote', 'add', 'origin', remote);
    });

    afterEach(async () => {
      vi.unstubAllEnvs();
      await fs.rm(root, { force: true, recursive: true });
    });

    test('pushes the amended commit when committing succeeds', async () => {
      await commitFile('old.txt');
      git(local, 'push', 'origin', 'main');
      await fs.rename(path.join(local, 'old.txt'), path.join(local, 'new.txt'));

      const actual = await createInitialCommit(createSystemRunner(local), {
        amend: true,
        push: true,
      });

      expect(actual).toBeUndefined();
      expect(git(remote, 'log', '--format=%s', 'main')).toBe('feat: initialized repo ✨');
      expectSynced();
    });

    test.each([true, false])(
      "returns Git's error without pushing when a hook fails and amend is %s",
      async (amend) => {
        await commitFile('old.txt');
        await addFailingHook();
        await fs.writeFile(path.join(local, 'new.txt'), '');

        const actual = await createInitialCommit(createSystemRunner(local), { amend, push: true });

        expect(actual).toMatchObject({
          cause: { message: expect.stringContaining('Hook failed.') },
          message: expect.stringContaining('Could not commit changes with Git.'),
        });
        expect(git(local, 'status', '--porcelain')).toBe('A  new.txt');
        expect(git(remote, 'branch')).toBe('');
      },
    );

    test('returns an error when a hook fails and only the message would be amended', async () => {
      await commitFile('old.txt');
      await addFailingHook();

      const actual = await createInitialCommit(createSystemRunner(local), {
        amend: true,
        push: true,
      });

      expect(actual).toBeInstanceOf(Error);
      expect(git(remote, 'branch')).toBe('');
    });

    test('returns an error when Git refuses to amend away changes', async () => {
      await commitFile('a.txt');
      await commitFile('b.txt');
      await fs.rm(path.join(local, 'b.txt'));

      const actual = await createInitialCommit(createSystemRunner(local), {
        amend: true,
        push: true,
      });

      expect(actual).toBeInstanceOf(Error);
      expect(git(remote, 'branch')).toBe('');
    });

    test('returns undefined when there are no files or commits', async () => {
      const actual = await createInitialCommit(createSystemRunner(local), { push: true });

      expect(actual).toBeUndefined();
    });

    test('returns undefined when amending and there are no files left', async () => {
      await commitFile('old.txt');
      await fs.rm(path.join(local, 'old.txt'));

      const actual = await createInitialCommit(createSystemRunner(local), {
        amend: true,
        push: true,
      });

      expect(actual).toBeUndefined();
    });

    test('pushes existing commits when there are no changes to commit', async () => {
      await commitFile('old.txt');

      const actual = await createInitialCommit(createSystemRunner(local), { push: true });

      expect(actual).toBeUndefined();
      expectSynced();
    });

    test('pushes existing commits when amending an empty commit without changes', async () => {
      await commitFile('old.txt');
      git(local, 'commit', '--allow-empty', '--message', 'Empty');

      const actual = await createInitialCommit(createSystemRunner(local), {
        amend: true,
        push: true,
      });

      expect(actual).toBeUndefined();
      expectSynced();
    });
  });
});
