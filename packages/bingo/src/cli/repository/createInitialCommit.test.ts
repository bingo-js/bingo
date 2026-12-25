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

  test('runs with --amend when amend is provided', async () => {
    const runner = vi.fn();

    await createInitialCommit(runner, { amend: 'abc123', push: false });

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

  test.each([
    ['without force when force is false', undefined, 'git push -u origin main'],
    [
      'over only the amended commit when force is false',
      'abc123',
      'git push -u origin main --force-with-lease=main:abc123',
    ],
  ])('pushes %s', async (_, amend, command) => {
    const runner = vi.fn().mockResolvedValue({ failed: false });

    await createInitialCommit(runner, { amend, force: false, push: true });

    expect(runner).toHaveBeenLastCalledWith(command);
  });

  test('returns an error when pushing fails', async () => {
    const cause = { failed: true };
    const runner = vi.fn().mockResolvedValue(cause);

    const actual = await createInitialCommit(runner, { push: true });

    expect(actual).toEqual(new Error('Could not push to the main branch on GitHub.', { cause }));
  });
});
