import { describe, expect, it, vi } from 'vitest';

import { readHeadCommit } from './readHeadCommit.ts';

const createCommit = ({
  committer = 'GitHub <noreply@github.com>',
  committerDate = '1784989594 -0400',
  extra = '',
  message = 'Initial commit',
  parent = '',
} = {}) =>
  `commit abc123
tree def456
${parent}author Test <test@example.com> 1784989594 -0400
committer ${committer} ${committerDate}
${extra}
    ${message}
`;

const signature = `gpgsig -----BEGIN PGP SIGNATURE-----
 
 abc
 -----END PGP SIGNATURE-----
`;

describe(readHeadCommit, () => {
  it('returns undefined when there are no commits', async () => {
    const runner = vi.fn().mockResolvedValueOnce({ failed: true, stdout: createCommit() });

    expect(await readHeadCommit(runner)).toBeUndefined();
  });

  it.each([
    ['a commit GitHub made from a template', {}, true],
    ['a signed commit GitHub made from a template', { extra: signature }, true],
    ['a commit with a parent', { parent: 'parent 789abc\n' }, false],
    ['a commit from another committer', { committer: 'Test <test@example.com>' }, false],
    ['a commit amended after GitHub made it', { committerDate: '1784989595 -0400' }, false],
    ['a commit with another message', { message: 'feat: real work' }, false],
    ['a commit with a message body', { message: 'Initial commit\n    \n    Work.' }, false],
  ])('reads %s', async (_, commit, isGitHubInitialCommit) => {
    const runner = vi.fn().mockResolvedValueOnce({ failed: false, stdout: createCommit(commit) });

    expect(await readHeadCommit(runner)).toEqual({ hash: 'abc123', isGitHubInitialCommit });
  });
});
