import { describe, expect, it, vi } from 'vitest';

import { getGitHubInitialCommit } from './getGitHubInitialCommit.ts';

const commit = `commit abc123
tree def456
author Test <test@example.com> 1784989594 -0400
committer GitHub <noreply@github.com> 1784989594 -0400
signature
 
 abc

    Initial commit
`;

describe(getGitHubInitialCommit, () => {
  it('returns the hash of a commit GitHub made from a template', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ stdout: commit });

    expect(await getGitHubInitialCommit(runner)).toBe('abc123');
  });

  it.each([
    ['there are no commits', undefined],
    ['it has a parent', commit.replace('author', 'parent 789abc\nauthor')],
    ['it has another committer', commit.replace('GitHub', 'Test')],
    ['it was amended', commit.replace(/94 -0400\nsig/, '95 -0400\nsig')],
    ['it has another message', commit.replace('Initial', 'My initial')],
    ['it has a message body', `${commit}    \n    Work.\n`],
  ])('returns undefined when %s', async (_, stdout) => {
    const runner = vi.fn().mockResolvedValueOnce({ stdout });

    expect(await getGitHubInitialCommit(runner)).toBeUndefined();
  });
});
