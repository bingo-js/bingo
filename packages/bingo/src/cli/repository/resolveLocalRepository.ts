import type { BingoSystem } from 'bingo-systems';
import type { RepositoryLocator } from 'new-github-repository';

import type { AnyShape } from '../../types/shapes.ts';
import type { Template } from '../../types/templates.ts';
import type { ClackDisplay } from '../display/createClackDisplay.ts';
import { getGitRepositoryType, type GitRepositoryType } from '../getGitRepositoryType.ts';
import { createRemoteRepository } from '../remotes/createRemoteRepository.ts';
import { resolveRemoteRepositoryFromOrigin } from '../remotes/resolveRemoteRepositoryFromOrigin.ts';
import { resolveRemoteRepositoryToCreate } from '../remotes/resolveRemoteRepositoryToCreate.ts';
import type { PartialRepositoryLocator, RepositoryVisibility } from '../remotes/types.ts';
import { validateBranchForRemote } from './validateBranchForRemote.ts';

export interface RemoteRepositoryRequest {
  offline?: boolean | undefined;
  remote?: boolean | undefined;
  repoVisibility?: RepositoryVisibility | undefined;
}

export interface ResolvedRemoteMessage {
  level: 'step' | 'warn';
  text: string;
}

export interface ResolvedRepository {
  message?: ResolvedRemoteMessage | undefined;
  /** The remote's locator, if there is one, or an error that has already been logged. */
  remote: Error | RepositoryLocator | undefined;
  repositoryType: GitRepositoryType;
}

export const resolveLocalRepository = async <
  OptionsShape extends AnyShape = AnyShape,
  Refinements = unknown,
>(
  display: ClackDisplay,
  locator: PartialRepositoryLocator,
  request: RemoteRepositoryRequest,
  system: BingoSystem,
  template: Template<OptionsShape, Refinements>,
): Promise<ResolvedRepository> => {
  const repositoryType = await getGitRepositoryType(system.runner);

  const failWith = (error: Error): ResolvedRepository => {
    display.logError(error);
    return { remote: error, repositoryType };
  };

  if (request.offline) {
    return request.remote
      ? failWith(new Error('--offline cannot be combined with --remote.'))
      : { remote: undefined, repositoryType };
  }

  if (repositoryType === 'subdirectory') {
    return request.remote
      ? failWith(
          new Error(
            '--remote can only be used when in a non-Git directory or in the root of a Git directory.',
          ),
        )
      : { remote: undefined, repositoryType };
  }

  // Even an origin with an unrecognized URL would be force-pushed to as if it were new.
  if (request.remote && (await system.runner('git remote get-url origin')).stdout) {
    return failWith(new Error('--remote requested, but an origin remote already exists.'));
  }

  const origin =
    repositoryType === 'root' && (await resolveRemoteRepositoryFromOrigin(system.runner));

  if (origin) {
    return {
      message: {
        level: 'step',
        text: `Detected existing remote origin repository`,
      },
      remote: origin,
      repositoryType,
    };
  }

  if (!request.remote) {
    return { remote: undefined, repositoryType };
  }

  const branchError =
    repositoryType === 'root' ? await validateBranchForRemote(system.runner) : undefined;
  if (branchError) {
    return failWith(branchError);
  }

  if (!system.fetchers.octokit) {
    return failWith(
      new Error(
        '--remote requested, but no existing repository or GitHub authentication found. Please log in with the GitHub CLI or set a GH_AUTH env variable.',
      ),
    );
  }

  const creationLocator = await resolveRemoteRepositoryToCreate(locator, system, template);
  if (creationLocator instanceof Error) {
    return failWith(creationLocator);
  }

  const creationError = await createRemoteRepository(
    display,
    creationLocator,
    system,
    template,
    request.repoVisibility ?? 'public',
  );

  return { remote: creationError ?? creationLocator, repositoryType };
};
