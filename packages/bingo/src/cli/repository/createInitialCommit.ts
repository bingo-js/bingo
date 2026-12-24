import type { SystemRunner, SystemRunnerResult } from 'bingo-systems';

export interface CreateInitialCommitSettings {
  amend?: boolean;

  /**
   * Which commits on the remote may be overwritten: any of them, or only the one with this hash.
   * @default true
   */
  force?: boolean | string;

  push: boolean;
}

const commitCommand = `git commit --message feat:\\ initialized\\ repo\\ ✨ `;

export const createInitialCommit = async (
  runner: SystemRunner,
  { amend, force = true, push }: CreateInitialCommitSettings,
): Promise<Error | undefined> => {
  const forceFlag = typeof force === 'string' ? `--force-with-lease=main:${force}` : '--force';
  let result: SystemRunnerResult | undefined;

  for (const command of [
    `git add -A`,
    `${commitCommand}${amend ? '--amend ' : ''}--no-gpg-sign`,
    ...(push ? [`git push -u origin main${force ? ` ${forceFlag}` : ''}`] : []),
  ]) {
    result = await runner(command);
  }

  // Full force pushes are also made before there's anything to push, so they're allowed to fail.
  if (!push || force === true || !result?.failed) {
    return undefined;
  }

  // Without its original commit, the local branch couldn't be rebased onto the remote's.
  if (typeof force === 'string') {
    await runner(`git reset --soft ${force}`);
    await runner(`${commitCommand}--no-gpg-sign`);
  }

  return new Error(
    "Could not push to the main branch on GitHub. Nothing there was overwritten, and the changes are committed locally. If it has commits that aren't in this repository, run `git pull --rebase` before pushing.",
    { cause: result },
  );
};
