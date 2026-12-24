import * as prompts from '@clack/prompts';
import { intakeDirectory } from 'bingo-fs';

import { createSystemContextWithAuth } from '../../contexts/createSystemContextWithAuth.ts';
import { prepareOptions } from '../../preparation/prepareOptions.ts';
import { runTemplate } from '../../runners/runTemplate.ts';
import type { AnyShape } from '../../types/shapes.ts';
import type { RequestedSkips } from '../../types/skips.ts';
import type { Template } from '../../types/templates.ts';
import type { ClackDisplay } from '../display/createClackDisplay.ts';
import { runSpinnerTask } from '../display/runSpinnerTask.ts';
import { getGitRepositoryType } from '../getGitRepositoryType.ts';
import { logRerunSuggestion } from '../loggers/logRerunSuggestion.ts';
import { logStartText } from '../loggers/logStartText.ts';
import { cliMessages } from '../messages.ts';
import { parseZodArgs } from '../parsers/parseZodArgs.ts';
import { promptForOptionSchemas } from '../prompts/promptForOptionSchemas.ts';
import type { RepositoryVisibility } from '../remotes/types.ts';
import { checkUncommittedChanges } from '../repository/checkUncommittedChanges.ts';
import { clearLocalGitTags } from '../repository/clearLocalGitTags.ts';
import { createInitialCommit } from '../repository/createInitialCommit.ts';
import { listIgnoredFiles } from '../repository/listIgnoredFiles.ts';
import { resolveLocalRepository } from '../repository/resolveLocalRepository.ts';
import { cliStatuses } from '../status.ts';
import type { ModeResults } from '../types.ts';
import { clearTemplateFiles } from './clearTemplateFiles.ts';
import { getForkedRepositoryLocator } from './getForkedRepositoryLocator.ts';
import { readConfigSettings } from './readConfigSettings.ts';

const maxListedIgnoredFiles = 10;

export interface RunModeTransitionSettings<
  OptionsShape extends AnyShape = AnyShape,
  Refinements = unknown,
> {
  argv: string[];
  configFile: string | undefined;
  directory?: string;
  display: ClackDisplay;
  from: string;
  offline?: boolean;
  remote?: boolean;
  repoVisibility?: RepositoryVisibility;
  rerunCommand: string;
  skipClear?: boolean;
  skips?: RequestedSkips;
  template: Template<OptionsShape, Refinements>;
}

export const runModeTransition = async <
  OptionsShape extends AnyShape = AnyShape,
  Refinements = unknown,
>({
  argv,
  configFile,
  directory = '.',
  display,
  from,
  offline = false,
  remote: requestedRemote,
  repoVisibility = 'public',
  rerunCommand,
  skipClear = false,
  skips = {},
  template,
}: RunModeTransitionSettings<OptionsShape, Refinements>): Promise<ModeResults> => {
  logStartText('transition', offline);

  const system = await createSystemContextWithAuth({
    directory,
    display,
    offline,
  });

  const forkedLocator =
    !skipClear && template.about?.repository
      ? await getForkedRepositoryLocator(directory, template.about.repository)
      : undefined;
  const repositoryType = forkedLocator && (await getGitRepositoryType(system.runner));

  // Other packages in the template's own monorepo have the same package.json repository,
  // but a repository made from the template is always the root of its Git repository.
  const repositoryLocator = repositoryType === 'subdirectory' ? undefined : forkedLocator;

  const providedOptions = await parseZodArgs(argv, template.options);
  if (providedOptions instanceof Error) {
    return { error: providedOptions, status: cliStatuses.error };
  }

  // Without these, re-running could clear a different directory than this run updated.
  const rerunFlags = {
    ...(directory === '.' ? {} : { directory, mode: 'transition' }),
    ...(skipClear ? { 'skip-clear': true } : {}),
  };
  const rerunOptions = {
    ...providedOptions,
    ...rerunFlags,
    ...(requestedRemote ? { remote: true } : {}),
    ...(repoVisibility === 'public' ? {} : { 'repo-visibility': repoVisibility }),
  };

  const loadedConfig = await readConfigSettings(configFile, directory, template);
  if (loadedConfig instanceof Error) {
    logRerunSuggestion(rerunCommand, rerunOptions);
    return { error: loadedConfig, status: cliStatuses.error };
  }

  // Templates infer options from files on disk, so clearing must happen before
  // prepareOptions. It can't be undone, so it's refused on uncommitted changes.
  if (repositoryLocator) {
    const uncommittedChanges =
      repositoryType === 'root' ? await checkUncommittedChanges(system.runner) : 'unknown';
    if (uncommittedChanges !== 'clean') {
      logRerunSuggestion(rerunCommand, rerunOptions);
      return {
        error: new Error(
          uncommittedChanges === 'changes'
            ? `Transitioning a repository cloned from ${repositoryLocator} clears all of its files, but this one has uncommitted changes. Commit or stash them, then re-run. Or, use --skip-clear to update it in place.`
            : `Transitioning a repository cloned from ${repositoryLocator} clears all of its files, but it couldn't be determined whether this one has uncommitted changes. Make sure git is installed and this is a git repository, then re-run.`,
        ),
        status: cliStatuses.error,
      };
    }

    const ignoredFiles = await listIgnoredFiles(system.runner);
    if (ignoredFiles?.length !== 0) {
      logRerunSuggestion(rerunCommand, rerunOptions);
      return {
        error: new Error(
          ignoredFiles
            ? [
                `Transitioning a repository cloned from ${repositoryLocator} clears all of its files, but this one has files ignored by Git that would be deleted:`,
                ...ignoredFiles.slice(0, maxListedIgnoredFiles).map((file) => `- ${file}`),
                ...(ignoredFiles.length > maxListedIgnoredFiles
                  ? [`- ...and ${String(ignoredFiles.length - maxListedIgnoredFiles)} more`]
                  : []),
                'Move or delete them, then re-run. Or, use --skip-clear to update it in place.',
              ].join('\n')
            : `Transitioning a repository cloned from ${repositoryLocator} clears all of its files, but it couldn't be determined whether this one has files ignored by Git. Make sure git is installed and this is a git repository, then re-run.`,
        ),
        status: cliStatuses.error,
      };
    }

    const cleared = await runSpinnerTask(
      display,
      `Clearing from ${repositoryLocator}`,
      `Cleared from ${repositoryLocator}`,
      async () => {
        await clearTemplateFiles(directory);
        await clearLocalGitTags(system.runner);
      },
    );
    if (cleared instanceof Error) {
      logRerunSuggestion(rerunCommand, rerunOptions);
      return { status: cliStatuses.error };
    }
  }

  const preparedOptions =
    Object.keys(template.options).length &&
    (await runSpinnerTask(
      display,
      'Inferring options from existing repository',
      'Inferred options from existing repository',
      async () => {
        return await prepareOptions(template, {
          ...system,
          existing: {
            ...loadedConfig?.options,
            ...providedOptions,
            directory,
          },
          offline,
        });
      },
    ));
  if (preparedOptions instanceof Error) {
    logRerunSuggestion(rerunCommand, rerunOptions);
    return { status: cliStatuses.error };
  }

  const baseOptions = await promptForOptionSchemas(template, {
    existing: { ...providedOptions, ...preparedOptions },
    system,
  });
  const promptedOptions = Object.keys(baseOptions.prompted).length
    ? { ...baseOptions.prompted, ...rerunFlags }
    : {};
  if (baseOptions.cancelled) {
    logRerunSuggestion(rerunCommand, promptedOptions);
    return { status: cliStatuses.cancelled };
  }

  const { message, remote } = await resolveLocalRepository(
    display,
    { repository: directory, ...baseOptions.completed },
    { offline, remote: requestedRemote, repoVisibility },
    system,
    template,
  );

  if (remote instanceof Error) {
    logRerunSuggestion(rerunCommand, promptedOptions);
    return { status: cliStatuses.error };
  }

  if (message) {
    prompts.log[message.level](message.text);
  }

  const files = await intakeDirectory(directory, {
    exclude: /node_modules|^\.git$/,
  });

  const creation = await runSpinnerTask(
    display,
    `Running ${from}`,
    `Ran ${from}`,
    async () =>
      await runTemplate(template, {
        ...system,
        directory,
        files,
        mode: 'transition',
        offline,
        options: baseOptions.completed,
        refinements: loadedConfig?.refinements,
        skips: {
          ...skips,
          requests: skips.requests ?? !remote,
        },
      }),
  );
  if (creation instanceof Error) {
    logRerunSuggestion(rerunCommand, promptedOptions);
    return {
      outro: cliMessages.leaving,
      status: cliStatuses.error,
    };
  }

  const commit =
    repositoryLocator || requestedRemote
      ? await runSpinnerTask(
          display,
          'Creating initial commit',
          'Created initial commit',
          async () => {
            await createInitialCommit(system.runner, {
              amend: true,
              push: !offline,
            });
          },
        )
      : undefined;

  logRerunSuggestion(rerunCommand, promptedOptions);

  return commit instanceof Error
    ? {
        outro: cliMessages.leaving,
        status: cliStatuses.error,
      }
    : {
        outro: repositoryLocator ? cliMessages.new : cliMessages.done,
        status: cliStatuses.success,
        suggestions: creation.suggestions,
      };
};
