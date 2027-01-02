import type { SystemRunner } from 'bingo-systems';

/**
 * Checks that main is checked out, as it's the local branch that --remote pushes.
 */
export const validateBranchForRemote = async (runner: SystemRunner): Promise<Error | undefined> => {
  const { stdout } = await runner('git symbolic-ref --quiet HEAD');
  const branch = stdout?.toString().replace('refs/heads/', '');

  if (branch === 'main') {
    return undefined;
  }

  return new Error(
    branch
      ? `--remote requested, but the current branch is ${branch} instead of main. Switch to main, or rename this branch with \`git branch -m main\`, then re-run.`
      : '--remote requested, but no branch is checked out. Switch to main, then re-run.',
  );
};
