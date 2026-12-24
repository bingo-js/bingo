import type { SystemRunner } from 'bingo-systems';

export interface CreateInitialCommitSettings {
  amend?: boolean;

  /**
   * Which commits on the remote may be overwritten: any of them, or only the one with this hash.
   * @default true
   */
  force?: boolean | string;

  push: boolean;
}

export const createInitialCommit = async (
  runner: SystemRunner,
  { amend, force = true, push }: CreateInitialCommitSettings,
): Promise<void> => {
  for (const command of [
    `git add -A`,
    `git commit --message feat:\\ initialized\\ repo\\ ✨ ${amend ? '--amend ' : ''}--no-gpg-sign`,
  ]) {
    await runner(command);
  }

  if (!push) {
    return;
  }

  const forceFlag = typeof force === 'string' ? `--force-with-lease=main:${force}` : '--force';
  const result = await runner(`git push -u origin main${force ? ` ${forceFlag}` : ''}`);

  // Full force pushes are also made before there's anything to push, so they're allowed to fail.
  if (force !== true && result.failed) {
    throw new Error(
      "Couldn't push to the main branch on origin. Nothing there was overwritten, and the changes are committed locally. If origin has commits that aren't in this repository, fetch and combine them with the local commit before pushing.",
      { cause: result },
    );
  }
};
