import type { SystemRunner, SystemRunnerResult } from 'bingo-systems';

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
  let result: SystemRunnerResult | undefined;

  for (const command of [
    `git add -A`,
    `git commit --message feat:\\ initialized\\ repo\\ ✨ ${amend ? '--amend ' : ''}--no-gpg-sign`,
    ...(push ? [`git push -u origin main${force ? ' --force' : lease}`] : []),
  ]) {
    result = await runner(command);
  }

  return push && result?.failed
    ? new Error('Could not push to the main branch on GitHub.', { cause: result })
    : undefined;
};
