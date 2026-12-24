import { describe, expect, it, vi } from 'vitest';

import { hasNothingToCommit } from './hasNothingToCommit.ts';

describe(hasNothingToCommit, () => {
  it('returns false when the commit would not be empty', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ exitCode: 0, failed: false });

    expect(await hasNothingToCommit(runner, false)).toBe(false);
    expect(runner).toHaveBeenCalledExactlyOnceWith('git commit --dry-run');
  });

  it('returns false when the dry run fails for another reason', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ exitCode: 128, failed: true });

    expect(await hasNothingToCommit(runner, true)).toBe(false);
    expect(runner).toHaveBeenCalledExactlyOnceWith('git commit --amend --dry-run');
  });

  it('returns true when the commit would be empty and nothing is staged', async () => {
    const runner = vi
      .fn()
      .mockResolvedValueOnce({ exitCode: 1, failed: true })
      .mockResolvedValueOnce({ exitCode: 0, failed: false });

    expect(await hasNothingToCommit(runner, false)).toBe(true);
  });

  it.each([
    [true, 'there are no files', { failed: false, stdout: '' }],
    [false, 'there are files', { failed: false, stdout: 'README.md' }],
    [false, 'files cannot be listed', { failed: true, stdout: '' }],
  ])(
    'returns %s when the commit would be empty, changes are staged, and %s',
    async (expected, _, files) => {
      const runner = vi
        .fn()
        .mockResolvedValueOnce({ exitCode: 1, failed: true })
        .mockResolvedValueOnce({ exitCode: 1, failed: true })
        .mockResolvedValueOnce(files);

      expect(await hasNothingToCommit(runner, true)).toBe(expected);
    },
  );
});
