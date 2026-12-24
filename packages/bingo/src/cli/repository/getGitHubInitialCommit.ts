import type { SystemRunner } from 'bingo-systems';

export const getGitHubInitialCommit = async (runner: SystemRunner): Promise<string | undefined> => {
  // Unlike other formats, raw includes parents that are missing from a shallow clone.
  const { stdout } = await runner('git rev-list --max-count=1 --format=raw HEAD');
  const commit = stdout?.toString().trimEnd() ?? '';

  const isFromGitHub =
    !commit.includes('\nparent ') &&
    // Amending a commit changes its committer date but not its author date.
    /\nauthor .+> (.+)\ncommitter GitHub <noreply@github\.com> \1\n/.test(commit) &&
    commit.endsWith('\n\n    Initial commit');

  return isFromGitHub ? /^commit (\w+)/.exec(commit)?.[1] : undefined;
};
