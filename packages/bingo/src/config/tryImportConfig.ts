import { tryImportWithPredicate } from '../cli/tryImportWithPredicate.ts';
import { isTemplateConfig } from '../predicates/isTemplateConfig.ts';
import type { TemplateConfig } from '../types/configs.ts';
import type { AnyShape } from '../types/shapes.ts';
import { importFile } from '../utils/importFile.ts';
import { tryCatchError } from '../utils/tryCatch.ts';

export const tryImportConfig = async (
  configFile: string,
): Promise<Error | TemplateConfig<AnyShape, unknown>> => {
  return await tryImportWithPredicate(
    async (moduleName) => {
      const imported = await tryCatchError(importFile(moduleName));

      // Some errors, such as for invalid syntax, don't otherwise mention the file.
      return imported instanceof Error
        ? new Error(`Could not import ${moduleName}: ${imported.message}`, { cause: imported })
        : imported;
    },
    configFile,
    isTemplateConfig,
    'config from createConfig()',
  );
};
