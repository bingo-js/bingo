import type { SystemRunner } from 'bingo-systems';

export interface HeadCommit {
  hash: string;

  /** Whether this is the only commit GitHub puts in a repository it creates from a template. */
  isGitHubInitialCommit: boolean;
}

export const readHeadCommit = async (runner: SystemRunner): Promise<HeadCommit | undefined> => {
  // The raw format still includes parent commits that are missing from a shallow clone,
  // and the trailing -- is for repositories that have a file named HEAD.
  const result = await runner('git rev-list --max-count=1 --format=raw HEAD --');
  if (result.failed || !result.stdout) {
    return undefined;
  }

  const [header, message = ''] = result.stdout.toString().split('\n\n', 2);

  return {
    hash: header.split('\n', 1)[0].replace('commit ', ''),
    isGitHubInitialCommit:
      !/^parent /m.test(header) &&
      // Codespaces also commit as GitHub, but amending there changes only the committer's date.
      /^author .+> (.+)\ncommitter GitHub <noreply@github\.com> \1$/m.test(header) &&
      message.trim() === 'Initial commit',
  };
};
