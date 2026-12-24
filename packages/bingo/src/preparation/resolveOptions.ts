import { existsSync } from 'node:fs';
import path from 'node:path';

import { type IntakeDirectory, intakeDirectory } from 'bingo-fs';
import { type BingoSystem, createSystemRunner } from 'bingo-systems';
import { z } from 'zod';

import { getTemplatePackageData } from '../cli/getTemplatePackageData.ts';
import { getUnknownFlags } from '../cli/parsers/getUnknownFlags.ts';
import { collectZodArgs } from '../cli/parsers/parseZodArgs.ts';
import { readConfigSettings } from '../cli/transition/readConfigSettings.ts';
import type { Display } from '../contexts/createDisplay.ts';
import type { RunTemplateSettings } from '../runners/runTemplate.ts';
import type { ProductionMode } from '../types/modes.ts';
import type { AnyShape } from '../types/shapes.ts';
import type { Template } from '../types/templates.ts';
import { fillDefaultOptions } from './fillDefaultOptions.ts';
import { findLocation } from './findLocation.ts';
import { inferOptionValues } from './inferOptionValues.ts';
import { getInvalidOptions, omitErrored, type OptionError } from './optionErrors.ts';

/**
 * Bingo's own flags that have an equivalent in `runTemplate`'s settings.
 */
const flagsShape = {
  directory: z.string().optional(),
  mode: z.enum(['setup', 'transition']).optional(),
  offline: z.boolean().optional(),
  repository: z.string().optional(),
  'skip-files': z.boolean().optional(),
  'skip-requests': z.boolean().optional(),
  'skip-scripts': z.boolean().optional(),
};

/**
 * Settings to resolve a template's options with {@link resolveOptions}.
 * @see {@link https://create.bingo/build/apis/resolve-options#settings}
 */
export interface ResolveOptionsSettings extends Partial<BingoSystem> {
  /**
   * CLI arguments to read flags from, such as `process.argv.slice(2)`.
   */
  args?: string[];

  /**
   * Path to the template's config file, if in transition mode.
   * If not provided, it's found in the directory by the template's package name.
   */
  configFile?: string;

  /**
   * Directory the template will be run in, instead of any `--directory`.
   */
  directory?: string;

  /**
   * Receives anything logged by the template's `prepare()`, instead of the console.
   */
  display?: Display;

  /**
   * Existing files, if in transition mode. If not provided, they're read from the directory.
   */
  files?: IntakeDirectory;

  /**
   * Which mode the template will be run in, instead of any `--mode`.
   */
  mode?: ProductionMode;

  /**
   * Whether to hint not to make network requests, instead of any `--offline`.
   */
  offline?: boolean;

  /**
   * The template's package name, for finding its config file.
   * If not provided, it's read from the closest package.json to the calling file.
   */
  packageName?: string;
}

/**
 * Either settings for `runTemplate`, or errors for why there aren't any.
 * @see {@link https://create.bingo/build/apis/resolve-options}
 */
export type ResolvedOptions<OptionsShape extends AnyShape, Refinements> =
  | {
      errors: OptionError[];
      settings?: undefined;
    }
  | {
      errors?: undefined;
      settings: RunTemplateSettings<OptionsShape, Refinements>;
    };

/**
 * Finds and validates a template's options the same way its CLI would,
 * but without prompting for options or writing to disk.
 * @see {@link https://create.bingo/build/apis/resolve-options}
 */
export const resolveOptions = async <OptionsShape extends AnyShape, Refinements>(
  template: Template<OptionsShape, Refinements>,
  settings: ResolveOptionsSettings = {},
): Promise<ResolvedOptions<OptionsShape, Refinements>> => {
  const {
    args = [],
    configFile,
    directory,
    display,
    files,
    mode,
    offline,
    packageName,
    ...system
  } = settings;

  // This finds the calling file from the call stack, so it can't come after another await.
  const templatePackage =
    packageName === undefined ? await getTemplatePackageData() : { name: packageName };

  const bingoFlags = await collectZodArgs(args, flagsShape);
  const optionFlags = await collectZodArgs(args, template.options);
  const errors = [
    ...getUnknownFlags(bingoFlags.values, template.options).map(({ flag, suggestion }) => ({
      message: `Unknown CLI flag: --${flag}.${suggestion ? ` Did you mean --${suggestion}?` : ''}`,
      option: flag,
    })),
    ...bingoFlags.errors,
    ...optionFlags.errors,
    ...optionFlags.unsupported,
  ];
  if (bingoFlags.errors.length) {
    return fail(errors);
  }

  const flags = bingoFlags.values;
  const location = await findLocation({
    configFile,
    directory: directory ?? flags.directory,
    mode: mode ?? flags.mode,
    repository: flags.repository,
    templatePackage,
  });
  if ('message' in location) {
    return fail([...errors, location]);
  }

  const config = await readConfigSettings(location.configFile, '.', template);
  if (config instanceof Error) {
    return fail([...errors, { message: config.message }]);
  }

  const configOptions = config?.options ?? {};
  errors.push(
    ...(await getInvalidOptions(
      template.options,
      configOptions,
      'config file',
      optionFlags.values,
    )),
  );

  const isSetup = location.mode === 'setup';
  const shared = {
    ...system,
    directory: location.directory,
    files:
      files ??
      (isSetup
        ? undefined
        : await intakeDirectory(location.directory, { exclude: /node_modules|^\.git$/ })),
    offline: offline ?? flags.offline,
  };

  // Invalid values are left out so that prepare() is only given ones that match its types.
  const inferred = await inferOptionValues(template, {
    ...shared,
    config: omitErrored(configOptions, errors),
    display,
    files: shared.files ?? {},
    flags: omitErrored(optionFlags.values, errors),
    repository: isSetup ? location.directory : undefined,
    runner: system.runner ?? createSystemRunner(getClosestExistingDirectory(location.directory)),
  });
  const { missing, options } = await fillDefaultOptions(template.options, inferred.values);

  errors.push(...inferred.errors, ...missing);
  if (errors.length) {
    return fail(errors);
  }

  return {
    settings: {
      ...shared,
      mode: location.mode,
      options,
      refinements: config?.refinements,
      skips: {
        files: flags['skip-files'],
        requests: flags['skip-requests'],
        scripts: flags['skip-scripts'],
      },
    },
  };
};

/**
 * Only the first error for each option is kept, as any later ones are caused by it.
 */
const fail = (errors: OptionError[]) => ({
  errors: errors.filter(
    ({ option }, index) => errors.findIndex((error) => error.option === option) === index,
  ),
});

/**
 * Commands can't be run in a directory that doesn't exist, which it won't yet in setup mode.
 */
const getClosestExistingDirectory = (directory: string): string =>
  existsSync(directory) ? directory : getClosestExistingDirectory(path.dirname(directory));
