import type { SystemRunner } from 'bingo-systems';
import type { RepositoryLocator } from 'new-github-repository';

import { createInitialCommit } from './createInitialCommit.ts';
import { createTrackingBranches } from './createTrackingBranches.ts';

export const prepareGitRepository = async (
  locator: RepositoryLocator | undefined,
  runner: SystemRunner,
): Promise<Error | undefined> => {
  await createTrackingBranches(locator, runner);
  return await createInitialCommit(runner, { push: !!locator });
};
