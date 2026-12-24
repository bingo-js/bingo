import { existsSync } from 'node:fs';

import { readProductionSettings } from '../cli/readProductionSettings.ts';
import type { ProductionMode } from '../types/modes.ts';
import { describeMissingOption, type OptionError } from './optionErrors.ts';

export interface FindLocationSettings {
  configFile: string | undefined;
  directory: string | undefined;
  mode: ProductionMode | undefined;
  repository: string | undefined;
  templatePackage: Error | { name: string };
}

export interface Location {
  configFile?: string | undefined;
  directory: string;
  mode: ProductionMode;
}

export const findLocation = async ({
  configFile,
  directory,
  mode = configFile === undefined ? undefined : 'transition',
  repository,
  templatePackage,
}: FindLocationSettings): Promise<Location | OptionError> => {
  if (mode !== 'setup') {
    if (templatePackage instanceof Error && configFile === undefined) {
      return { message: templatePackage.message };
    }

    const found = await readProductionSettings({
      directory,
      from: templatePackage instanceof Error ? undefined : templatePackage.name,
      mode,
    });
    if (found instanceof Error) {
      return { message: found.message, option: 'directory' };
    }
    if (found.mode === 'transition') {
      return {
        configFile: configFile ?? found.configFile,
        directory: directory ?? '.',
        mode: 'transition',
      };
    }
  }

  const newDirectory = directory ?? repository;
  if (!newDirectory) {
    return { message: describeMissingOption('directory'), option: 'directory' };
  }

  return existsSync(newDirectory)
    ? {
        message: `Invalid value for --directory (${JSON.stringify(newDirectory)}): That directory already exists. Please choose another one.`,
        option: 'directory',
      }
    : { directory: newDirectory, mode: 'setup' };
};
