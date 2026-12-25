import type { SystemRunner } from 'bingo-systems';

export interface CreateInitialCommitSettings {
  /** Hash of the commit to replace, both locally and on the remote. */
  amend?: string | undefined;
  force?: boolean;
  push: boolean;
}

export const createInitialCommit = async (
  runner: SystemRunner,
  { amend, force = true, push }: CreateInitialCommitSettings,
): Promise<Error | undefined> => {
  const lease = amend ? ` --force-with-lease=main:${amend}` : '';

  await runner('git add -A');
  await runner(
    `git commit --message feat:\\ initialized\\ repo\\ ✨ ${amend ? '--amend ' : ''}--no-gpg-sign`,
  );

  if (!push) {
    return undefined;
  }

  const pushed = await runner(`git push -u origin main${force ? ' --force' : lease}`);

  return pushed.failed
    ? new Error('Could not push to the main branch on GitHub.', { cause: pushed })
    : undefined;
};
