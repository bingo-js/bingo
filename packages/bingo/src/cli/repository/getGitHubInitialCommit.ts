import type { SystemRunner } from 'bingo-systems';

// GitHub's commit has no parents, and unlike an amended one, the same author and committer dates.
const gitHubInitialCommit =
  /^commit (\w+)\ntree \w+\nauthor .+> (.+)\ncommitter GitHub <noreply@github\.com> \2(?:\n.*)*\n\n {4}Initial commit\n*$/;

export const getGitHubInitialCommit = async (runner: SystemRunner): Promise<string | undefined> => {
  // Unlike other formats, raw includes parents that are missing from a shallow clone.
  const { stdout } = await runner('git rev-list --max-count=1 --format=raw HEAD');

  return gitHubInitialCommit.exec(stdout?.toString() ?? '')?.[1];
};
