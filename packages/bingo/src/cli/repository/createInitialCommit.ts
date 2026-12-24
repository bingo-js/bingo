import type { SystemRunner, SystemRunnerResult } from 'bingo-systems';

export interface CreateInitialCommitSettings {
  amend?: boolean;
  push: boolean;
}

export const createInitialCommit = async (
  runner: SystemRunner,
  { amend, push }: CreateInitialCommitSettings,
): Promise<Error | undefined> => {
  const results: SystemRunnerResult[] = [];

  for (const command of [
    `git add -A`,
    `git commit --message feat:\\ initialized\\ repo\\ ✨ ${amend ? '--amend ' : ''}--no-gpg-sign`,
    ...(push ? [`git push -u origin main --force`] : []),
  ]) {
    results.push(await runner(command));
  }

  // Committing fails when there's nothing to commit, so that alone isn't reported.
  return push && results.at(-1)?.failed
    ? new AggregateError(
        results.filter((result) => result.failed),
        'Could not push to the main branch on GitHub.',
      )
    : undefined;
};
