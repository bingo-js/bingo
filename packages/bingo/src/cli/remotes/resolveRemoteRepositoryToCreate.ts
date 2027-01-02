import { styleText } from 'node:util';

import * as prompts from '@clack/prompts';
import type { BingoSystem, GitHubFetcher, SystemRunner } from 'bingo-systems';

import type { AnyShape } from '../../types/shapes.ts';
import type { RepositoryLocator, Template } from '../../types/templates.ts';
import { promptForOptionSchema } from '../prompts/promptForOptionSchema.ts';
import { isStringLikeSchema } from '../schemas/isStringLikeSchema.ts';
import { hasAccessToOwner } from './hasAccessToOwner.ts';
import type { PartialRepositoryLocator } from './types.ts';

export const resolveRemoteRepositoryToCreate = async <
  OptionsShape extends AnyShape = AnyShape,
  Refinements = unknown,
>(
  locator: PartialRepositoryLocator,
  system: BingoSystem,
  template: Template<OptionsShape, Refinements>,
): Promise<Error | RepositoryLocator> => {
  if (locator.owner) {
    return (await isOwnerAccessible(system.fetchers.octokit, locator.owner))
      ? { owner: locator.owner, repository: locator.repository }
      : new Error(
          `--remote requested, but the authenticated GitHub user does not have access to the ${locator.owner} owner.`,
        );
  }

  const username = await getUsername(system.runner);
  if (username) {
    return { owner: username, repository: locator.repository };
  }

  if (!('owner' in template.options)) {
    return new Error(
      "--remote requested, but could not infer an owner because this template lacks an 'owner' option.",
    );
  }

  const ownerSchema = template.options.owner;

  if (!isStringLikeSchema(ownerSchema)) {
    return new Error(
      "--remote requested, but could not infer an owner because this template's owner option is not a string-like.",
    );
  }

  if (!process.stdin.isTTY) {
    return new Error('--remote requested, but could not infer an owner. Pass one with --owner.');
  }

  while (true) {
    const prompted = await promptForOptionSchema(
      'owner',
      ownerSchema,
      'organization or username owning the repository',
      undefined,
    );

    if (typeof prompted !== 'string') {
      return new Error('--remote requested, but no owner was provided.');
    }

    if (await isOwnerAccessible(system.fetchers.octokit, prompted)) {
      return { owner: prompted, repository: locator.repository };
    }

    prompts.log.warn(
      `The authenticated GitHub user does not have access to the ${styleText('green', prompted)} owner.`,
    );
  }
};

const getUsername = async (runner: SystemRunner) => {
  const value = await runner('gh config get user -h github.com');
  return value instanceof Error ? undefined : value.stdout?.toString();
};

const isOwnerAccessible = async (
  ghFetcher: GitHubFetcher | undefined,
  owner: string,
): Promise<boolean> => !ghFetcher || (await hasAccessToOwner(ghFetcher, owner));
