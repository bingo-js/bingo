import { existsSync } from 'node:fs';
import path from 'node:path';

import { type IntakeDirectory, intakeDirectory } from 'bingo-fs';
import {
  type BingoSystem,
  createReadingFileSystem,
  createSystemRunner,
  type ReadingFileSystem,
  type WritingFileSystem,
} from 'bingo-systems';
import { z } from 'zod';

import { getTemplatePackageData } from '../cli/getTemplatePackageData.ts';
import { getUnknownFlags } from '../cli/parsers/getUnknownFlags.ts';
import { collectZodArgs } from '../cli/parsers/parseZodArgs.ts';
import { validateNewDirectory } from '../cli/prompts/validators.ts';
import { readProductionSettings } from '../cli/readProductionSettings.ts';
import { readConfigSettings } from '../cli/transition/readConfigSettings.ts';
import type { ProductionSettings } from '../cli/types.ts';
import type { Display } from '../contexts/createDisplay.ts';
import type { RunTemplateSettings } from '../runners/runTemplate.ts';
import type { ProductionMode } from '../types/modes.ts';
import type { AnyShape, InferredObject } from '../types/shapes.ts';
import type { Template } from '../types/templates.ts';
import { inferOptionValues } from './inferOptionValues.ts';
import { getInvalidOptions, type OptionError } from './optionErrors.ts';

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
  const { args = [], configFile } = settings;

  // The calling file is found from the call stack, so that can't come after anything is awaited.
  const [templatePackage, { errors, flags, optionFlags }] = await Promise.all([
    settings.packageName === undefined && configFile === undefined && settings.mode !== 'setup'
      ? getTemplatePackageData()
      : { name: settings.packageName },
    readFlags(args, template),
  ]);
  if (!flags) {
    return { errors };
  }

  const requestedMode =
    settings.mode ?? flags.mode ?? (configFile === undefined ? undefined : 'transition');
  if (templatePackage instanceof Error && requestedMode !== 'setup') {
    return { errors: [...errors, { message: templatePackage.message }] };
  }

  const requestedDirectory = settings.directory ?? flags.directory;
  const productionSettings: Error | ProductionSettings =
    requestedMode === 'setup'
      ? { mode: requestedMode }
      : await readProductionSettings({
          directory: requestedDirectory,
          from: templatePackage instanceof Error ? undefined : templatePackage.name,
          mode: requestedMode,
        });
  if (productionSettings instanceof Error) {
    return { errors: [...errors, { message: productionSettings.message, option: 'directory' }] };
  }

  const { mode } = productionSettings;
  const isSetup = mode === 'setup';
  const directory = requestedDirectory ?? (isSetup ? (flags.repository ?? '') : '.');

  const directoryError = isSetup && validateNewDirectory(directory);
  if (directoryError) {
    return {
      errors: [
        ...errors,
        {
          message: directory
            ? `Invalid value for --directory (${JSON.stringify(directory)}): ${directoryError}`
            : describeMissingOption('directory'),
          option: 'directory',
        },
      ],
    };
  }

  const config = isSetup
    ? undefined
    : await readConfigSettings(configFile ?? productionSettings.configFile, '.', template);
  if (config instanceof Error) {
    return { errors: [...errors, { message: config.message }] };
  }

  const configOptions = config?.options ?? {};
  errors.push(
    ...(await getInvalidOptions(template.options, configOptions, 'config file', optionFlags)),
  );

  const files = settings.files ?? (isSetup ? undefined : await readFiles(directory));
  const offline = settings.offline ?? flags.offline;
  const { fetchers, fs, runner } = settings;

  // Invalid values are left out so that prepare() is only given ones that match its types.
  const inferred = await inferOptionValues(template, {
    config: omitErrored(configOptions, errors),
    directory,
    display: settings.display,
    fetchers,
    files: files ?? {},
    flags: omitErrored(optionFlags, errors),
    fs: createReadOnlyFileSystem(directory, fs),
    offline,
    repository: isSetup ? (flags.repository ?? directory) : undefined,
    runner: runner ?? createSystemRunner(getClosestExistingDirectory(directory)),
  });
  const { missing, options } = await fillDefaults(template.options, inferred.values);

  const errored = new Set(errors.map((error) => error.option));
  errors.push(...[...inferred.errors, ...missing].filter((error) => !errored.has(error.option)));

  if (errors.length) {
    return { errors };
  }

  return {
    settings: {
      // Undefined values would override the ones that runTemplate creates.
      ...(fetchers && { fetchers }),
      ...(fs && { fs }),
      ...(runner && { runner }),
      directory,
      files,
      mode,
      offline,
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

const readFlags = async (args: string[], template: { options: AnyShape }) => {
  const cli = await collectZodArgs(args, flagsShape);
  const { errors, unsupported, values } = await collectZodArgs(args, template.options);

  const unknown = getUnknownFlags(cli.values, template.options).map(({ flag, suggestion }) => ({
    message: `Unknown CLI flag: --${flag}.${suggestion ? ` Did you mean --${suggestion}?` : ''}`,
    option: flag,
  }));

  // Templates can also define some of Bingo's own flags as options, such as --owner.
  const optionErrors = [...errors, ...unsupported].filter(({ option }) =>
    cli.errors.every((error) => error.option !== option),
  );

  return {
    errors: [...unknown, ...cli.errors, ...optionErrors],
    flags: cli.errors.length ? undefined : cli.values,
    optionFlags: values,
  };
};

const fillDefaults = async <OptionsShape extends AnyShape>(shape: OptionsShape, values: object) => {
  const missing: OptionError[] = [];
  const options: Record<string, unknown> = {};

  for (const [option, schema] of Object.entries(shape)) {
    const value = (values as Record<string, unknown>)[option];
    if (value !== undefined) {
      options[option] = value;
      continue;
    }

    const { data, success } = await schema.safeParseAsync(undefined);
    // Coercions can turn undefined into a value, such as "undefined", without it being a default.
    const isCoerced = data !== undefined && schema._zod.optin === undefined;
    if (!success || isCoerced) {
      missing.push({ message: describeMissingOption(option), option });
    } else if (data !== undefined) {
      options[option] = data;
    }
  }

  return { missing, options: options as InferredObject<OptionsShape> };
};

const describeMissingOption = (option: string) => `Missing required option: --${option}.`;

const omitErrored = <Values extends object>(values: Values, errors: OptionError[]) =>
  Object.fromEntries(
    Object.entries(values).filter(([key]) => errors.every(({ option }) => option !== key)),
  ) as Partial<Values>;

const readFiles = async (directory: string) =>
  await intakeDirectory(directory, { exclude: /node_modules|^\.git$/ });

const createReadOnlyFileSystem = (
  directory: string,
  base: ReadingFileSystem = createReadingFileSystem(),
): WritingFileSystem => {
  const refuse = () =>
    Promise.reject(new Error('Files cannot be changed while resolving options.'));

  return {
    glob: async (patterns) => await base.glob(patterns),
    // The CLI would have already created an empty directory in setup mode.
    readDirectory: async (directoryPath) =>
      path.resolve(directoryPath) === path.resolve(directory) && !existsSync(directory)
        ? []
        : await base.readDirectory(directoryPath),
    readFile: async (filePath) => await base.readFile(filePath),
    removeFile: refuse,
    writeDirectory: refuse,
    writeFile: refuse,
  };
};

/**
 * Commands can't be run in a directory that doesn't exist, which it won't yet in setup mode.
 */
const getClosestExistingDirectory = (directory: string): string =>
  existsSync(directory) ? directory : getClosestExistingDirectory(path.dirname(directory));
