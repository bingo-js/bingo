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

  const [, committed, pushed] = results;

  // Committing fails when there's nothing to commit, so that alone isn't reported.
  if (!push || !pushed.failed) {
    return undefined;
  }

  // Pushing fails when there's nothing to push, such as in setup mode with --skip-files.
  if (committed.failed) {
    const files = await runner('git ls-files --cached --others --exclude-standard');
    if (!files.failed && !files.stdout) {
      return undefined;
    }
  }

  return new AggregateError(
    results.filter((result) => result.failed),
    'Could not push to the main branch on GitHub.',
  );
};
