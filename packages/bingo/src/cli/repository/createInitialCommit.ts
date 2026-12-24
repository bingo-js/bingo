import type { SystemRunner } from 'bingo-systems';

import { hasNothingToCommit } from './hasNothingToCommit.ts';

export interface CreateInitialCommitSettings {
  amend?: boolean;
  push: boolean;
}

export const createInitialCommit = async (
  runner: SystemRunner,
  { amend, push }: CreateInitialCommitSettings,
): Promise<Error | undefined> => {
  const added = await runner(`git add -A`);
  if (added.failed) {
    return new Error(
      "Could not stage changes with Git. They're still in the local directory, but haven't been committed or pushed.",
      { cause: added },
    );
  }

  const committed = await runner(
    `git commit --message feat:\\ initialized\\ repo\\ ✨ ${amend ? '--amend ' : ''}--no-gpg-sign`,
  );
  if (committed.failed && !(await hasNothingToCommit(runner, amend))) {
    return new Error(
      "Could not commit changes with Git. They're still staged locally, but haven't been committed or pushed.",
      { cause: committed },
    );
  }

  if (push) {
    await runner(`git push -u origin main --force`);
  }

  return undefined;
};
