import { tryImportWithPredicate } from '../cli/tryImportWithPredicate.ts';
import { toError } from '../errors/toError.ts';
import { isTemplateConfig } from '../predicates/isTemplateConfig.ts';
import type { TemplateConfig } from '../types/configs.ts';
import type { AnyShape } from '../types/shapes.ts';

export const tryImportConfig = async (
  configFile: string,
): Promise<Error | TemplateConfig<AnyShape, unknown>> => {
  return await tryImportWithPredicate(
    async (moduleName) => {
      try {
        return (await import(moduleName)) as object;
      } catch (error) {
        // Some errors, such as for invalid syntax, don't otherwise mention the file.
        throw new Error(`Could not import ${moduleName}: ${toError(error).message}`, {
          cause: error,
        });
      }
    },
    configFile,
    isTemplateConfig,
    'config from createConfig()',
  );
};
