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

  test.each([false, 'abc123'])('throws when force is %j and the push fails', async (force) => {
    const result = { failed: true };
    const runner = vi.fn().mockResolvedValue(result);

    await expect(createInitialCommit(runner, { force, push: true })).rejects.toThrow(
      expect.objectContaining({
        cause: result,
        message: expect.stringContaining("Couldn't push to the main branch on origin"),
      }),
    );
  });

  test('does not throw when a full force push fails', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: true });

    await expect(createInitialCommit(runner, { push: true })).resolves.toBeUndefined();
  });
});
