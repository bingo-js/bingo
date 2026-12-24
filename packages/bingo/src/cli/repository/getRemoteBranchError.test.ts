import { describe, expect, it, vi } from 'vitest';

import { getRemoteBranchError } from './getRemoteBranchError.ts';

describe(getRemoteBranchError, () => {
  it('returns undefined when the current branch is main', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ stdout: 'main' });

    const actual = await getRemoteBranchError(runner);

    expect(actual).toBeUndefined();
  });

  it('returns an error when the current branch is not main', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ stdout: 'master' });

    const actual = await getRemoteBranchError(runner);

    expect(actual).toEqual(
      new Error(
        '--remote requested, but the current branch is master instead of main. Switch to main, or rename this branch with `git branch -m main`, then re-run.',
      ),
    );
  });

  it('returns an error when HEAD is detached', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ stdout: '' });

    const actual = await getRemoteBranchError(runner);

    expect(actual).toEqual(
      new Error('--remote requested, but no branch is checked out. Switch to main, then re-run.'),
    );
  });
});
