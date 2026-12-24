import type { SystemRunner } from 'bingo-systems';

export interface CreateInitialCommitSettings {
  amend?: boolean;
  push: boolean;
}

export const createInitialCommit = async (
  runner: SystemRunner,
  { amend, push }: CreateInitialCommitSettings,
): Promise<Error | undefined> => {
  const added = await runner(`git add -A`);
  if (added instanceof Error) {
    return added;
  }

  const committed = await runner(
    `git commit --message feat:\\ initialized\\ repo\\ ✨ ${amend ? '--amend --allow-empty ' : ''}--no-gpg-sign`,
  );
  if (committed instanceof Error) {
    // Without --allow-empty, committing also fails when there's nothing to commit.
    const nothingStaged = !amend && !(await runner('git diff --cached --quiet')).failed;
    if (!nothingStaged) {
      return committed;
    }
  }

  if (push) {
    await runner(`git push -u origin main --force`);
  }

  return undefined;
};
