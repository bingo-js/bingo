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

  test('returns undefined when only committing fails', async () => {
    const runner = vi
      .fn()
      .mockResolvedValueOnce({ failed: false })
      .mockResolvedValueOnce({ failed: true })
      .mockResolvedValueOnce({ failed: false });

    const actual = await createInitialCommit(runner, { push: true });

    expect(actual).toBeUndefined();
  });

  test('returns undefined when committing fails and push is false', async () => {
    const runner = vi
      .fn()
      .mockResolvedValueOnce({ failed: false })
      .mockResolvedValueOnce({ failed: true });

    const actual = await createInitialCommit(runner, { push: false });

    expect(actual).toBeUndefined();
  });

  test('returns undefined when pushing fails because there are no files', async () => {
    const runner = vi
      .fn()
      .mockResolvedValueOnce({ failed: false })
      .mockResolvedValueOnce({ failed: true })
      .mockResolvedValueOnce({ failed: true })
      .mockResolvedValueOnce({ failed: false, stdout: '' });

    const actual = await createInitialCommit(runner, { push: true });

    expect(actual).toBeUndefined();
  });

  test('returns an error when amending and pushing fail and there are no files', async () => {
    const runner = vi
      .fn()
      .mockResolvedValueOnce({ failed: false })
      .mockResolvedValueOnce({ failed: true })
      .mockResolvedValueOnce({ failed: true })
      .mockResolvedValueOnce({ failed: false, stdout: '' });

    const actual = await createInitialCommit(runner, { amend: 'abc123', force: false, push: true });

    expect(actual).toBeInstanceOf(AggregateError);
  });

  test('returns an error when pushing fails after a commit that leaves no files', async () => {
    const pushFailure = Object.assign(new Error('Push failed.'), { failed: true });
    const runner = vi
      .fn()
      .mockResolvedValueOnce({ failed: false })
      .mockResolvedValueOnce({ failed: false })
      .mockResolvedValueOnce(pushFailure)
      .mockResolvedValueOnce({ failed: false, stdout: '' });

    const actual = await createInitialCommit(runner, { push: true });

    expect((actual as AggregateError).errors).toEqual([pushFailure]);
  });

  test('returns an error when every command fails', async () => {
    const runner = vi.fn().mockResolvedValue({ failed: true });

    const actual = await createInitialCommit(runner, { push: true });

    expect(actual).toBeInstanceOf(AggregateError);
  });

  test('returns an error with each failure when pushing fails', async () => {
    const commitFailure = Object.assign(new Error('Commit failed.'), { failed: true });
    const pushFailure = Object.assign(new Error('Push failed.'), { failed: true });
    const runner = vi
      .fn()
      .mockResolvedValueOnce({ failed: false })
      .mockResolvedValueOnce(commitFailure)
      .mockResolvedValueOnce(pushFailure)
      .mockResolvedValueOnce({ failed: false, stdout: 'README.md' });

    const actual = await createInitialCommit(runner, { push: true });

    expect(actual).toEqual(
      new AggregateError(
        [commitFailure, pushFailure],
        'Could not push to the main branch on GitHub.',
      ),
    );
    expect(runner).toHaveBeenLastCalledWith('git ls-files --cached --others --exclude-standard');
    expect((actual as AggregateError).errors).toEqual([commitFailure, pushFailure]);
  });
});
