import { pathToFileURL } from 'node:url';

import { tryImportWithPredicate } from '../cli/tryImportWithPredicate.ts';
import { isTemplateConfig } from '../predicates/isTemplateConfig.ts';
import type { TemplateConfig } from '../types/configs.ts';
import type { AnyShape } from '../types/shapes.ts';
import { tryCatchError } from '../utils/tryCatch.ts';

export const tryImportConfig = async (
  configFile: string,
): Promise<Error | TemplateConfig<AnyShape, unknown>> => {
  return await tryImportWithPredicate(
    async (filePath) => {
      // Windows absolute paths, such as C:\..., can only be imported as file URLs.
      const imported = await tryCatchError(import(pathToFileURL(filePath).href) as Promise<object>);

      // Some errors, such as for invalid syntax, don't otherwise mention the file.
      return imported instanceof Error
        ? new Error(`Could not import ${filePath}: ${imported.message}`, { cause: imported })
        : imported;
    },
    configFile,
    isTemplateConfig,
    'config from createConfig()',
  );
};
