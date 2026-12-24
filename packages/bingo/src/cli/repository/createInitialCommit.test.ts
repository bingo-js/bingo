import { describe, expect, test, vi } from 'vitest';

import { createInitialCommit } from './createInitialCommit.ts';

describe(createInitialCommit, () => {
  test('runs without --amend when amend is falsy', async () => {
    const runner = vi.fn();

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
    const runner = vi.fn();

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
    const runner = vi.fn();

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

  test('pushes without force when force is false', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: false });

    await createInitialCommit(runner, { force: false, push: true });

    expect(runner).toHaveBeenLastCalledWith('git push -u origin main');
  });

  test('only overwrites the given commit when force is a hash', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: false });

    await createInitialCommit(runner, { amend: true, force: 'abc123', push: true });

    expect(runner).toHaveBeenLastCalledWith(
      'git push -u origin main --force-with-lease=main:abc123',
    );
  });

  test('returns an error when force is false and the push fails', async () => {
    const result = { failed: true };
    const runner = vi.fn().mockResolvedValue(result);

    const actual = await createInitialCommit(runner, { force: false, push: true });

    expect(actual).toEqual(
      expect.objectContaining({
        cause: result,
        message: expect.stringContaining('Could not push to the main branch on GitHub'),
      }),
    );
    expect(runner).toHaveBeenLastCalledWith('git push -u origin main');
  });

  test('restores the given commit when force is a hash and the push fails', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: true });

    const actual = await createInitialCommit(runner, { amend: true, force: 'abc123', push: true });

    expect(actual).toBeInstanceOf(Error);
    expect(runner.mock.calls.slice(-2)).toEqual([
      ['git reset --soft abc123'],
      ['git commit --message feat:\\ initialized\\ repo\\ ✨ --no-gpg-sign'],
    ]);
  });

  test('does not restore the given commit when push is false and committing fails', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: true });

    const actual = await createInitialCommit(runner, { amend: true, force: 'abc123', push: false });

    expect(actual).toBeUndefined();
    expect(runner).toHaveBeenCalledTimes(2);
  });

  test('returns undefined when a full force push fails', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: true });

    expect(await createInitialCommit(runner, { push: true })).toBeUndefined();
  });
});
