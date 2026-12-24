import { validateNewDirectory } from '../cli/prompts/validators.ts';
import { readProductionSettings } from '../cli/readProductionSettings.ts';
import type { ProductionMode } from '../types/modes.ts';

export interface FindLocationSettings {
  configFile: string | undefined;
  directory: string | undefined;
  from: string;
  mode: ProductionMode | undefined;
  repository: string | undefined;
}

export interface Location {
  configFile?: string | undefined;
  directory: string;
  mode: ProductionMode;
}

export const findLocation = async ({
  configFile,
  directory,
  from,
  mode = configFile === undefined ? undefined : 'transition',
  repository,
}: FindLocationSettings): Promise<Error | Location> => {
  const found =
    mode === 'setup' ? { mode } : await readProductionSettings({ directory, from, mode });
  if (found instanceof Error) {
    return found;
  }

  if (found.mode === 'transition') {
    return {
      configFile: configFile ?? found.configFile,
      directory: directory ?? '.',
      mode: 'transition',
    };
  }

  const newDirectory = directory ?? repository;
  if (!newDirectory) {
    return new Error('Missing required option: --directory.');
  }

  const complaint = validateNewDirectory(newDirectory);

  return complaint
    ? new Error(`Invalid value for --directory (${JSON.stringify(newDirectory)}): ${complaint}`)
    : { directory: newDirectory, mode: 'setup' };
};
