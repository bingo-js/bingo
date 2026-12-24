import type { SystemRunner } from 'bingo-systems';

/**
 * Checks whether a commit failed only because it would have been empty.
 */
export const hasNothingToCommit = async (
  runner: SystemRunner,
  amend: boolean | undefined,
): Promise<boolean> => {
  // Dry runs skip hooks, and exit with 1 only if the commit would be empty.
  const dryRun = await runner(`git commit ${amend ? '--amend ' : ''}--dry-run`);
  if (dryRun.exitCode !== 1) {
    return false;
  }

  const staged = await runner('git diff --cached --quiet');
  if (!staged.failed) {
    return true;
  }

  // Git also refuses to amend away all of a commit's changes, which leaves them staged.
  // That's only expected if there aren't any files, such as with --skip-files.
  const files = await runner('git ls-files');
  return !files.failed && !files.stdout;
};
