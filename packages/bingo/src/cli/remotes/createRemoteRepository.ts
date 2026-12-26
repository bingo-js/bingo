import { styleText } from 'node:util';

import * as prompts from '@clack/prompts';
import type { BingoSystem } from 'bingo-systems';
import { newGitHubRepository, type RepositoryLocator } from 'new-github-repository';

import type { AnyShape } from '../../types/shapes.ts';
import type { Template } from '../../types/templates.ts';
import type { ClackDisplay } from '../display/createClackDisplay.ts';
import { runSpinnerTask } from '../display/runSpinnerTask.ts';
import { prepareGitRepository } from '../repository/prepareGitRepository.ts';
import type { RepositoryVisibility } from './types.ts';

export const createRemoteRepository = async <
  OptionsShape extends AnyShape = AnyShape,
  Refinements = unknown,
>(
  display: ClackDisplay,
  locator: RepositoryLocator,
  system: BingoSystem,
  template: Template<OptionsShape, Refinements>,
  repoVisibility: RepositoryVisibility = 'public',
): Promise<Error | undefined> => {
  const remoteDescriptor = `${locator.owner}/${locator.repository}`;
  const creationResult = await runSpinnerTask(
    display,
    `Creating repository on GitHub: ${styleText('green', remoteDescriptor)}`,
    `Created repository on GitHub`,
    async (): Promise<undefined> => {
      await newGitHubRepository({
        access: repoVisibility,
        octokit: system.fetchers.octokit,
        owner: locator.owner,
        repository: locator.repository,
        template: template.about?.repository,
      });

      // Setup mode doesn't have any files to push yet, so failures only matter after they're created.
      await prepareGitRepository(locator, system.runner);
    },
  );

  if (creationResult instanceof Error) {
    return creationResult;
  }

  prompts.log.step(
    [
      "You've got a new repository ready to use in:",
      `  ${styleText('green', `https://github.com/${remoteDescriptor}`)}`,
    ].join('\n'),
  );
};
