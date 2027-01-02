import { describe, expect, it, vi } from 'vitest';

import { validateBranchForRemote } from './validateBranchForRemote.ts';

describe(validateBranchForRemote, () => {
  it('returns undefined when the current branch is main', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ stdout: 'refs/heads/main' });

    const actual = await validateBranchForRemote(runner);

    expect(actual).toBeUndefined();
    expect(runner).toHaveBeenCalledExactlyOnceWith('git symbolic-ref --quiet HEAD');
  });

  it('returns an error when the current branch is not main', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ stdout: 'refs/heads/feature/example' });

    const actual = await validateBranchForRemote(runner);

    expect(actual).toEqual(
      new Error(
        '--remote requested, but the current branch is feature/example instead of main. Switch to main, or rename this branch with `git branch -m main`, then re-run.',
      ),
    );
  });

  it('returns an error when HEAD is detached', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ stdout: '' });

    const actual = await validateBranchForRemote(runner);

    expect(actual).toEqual(
      new Error('--remote requested, but no branch is checked out. Switch to main, then re-run.'),
    );
  });
});
