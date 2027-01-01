import path from 'node:path';

import { tryImportConfig } from '../../config/tryImportConfig.ts';
import type { TemplateConfig } from '../../types/configs.ts';
import type { AnyShape } from '../../types/shapes.ts';
import type { Template } from '../../types/templates.ts';
import type { DisplayPackageData } from '../display/runInsideClackDisplay.ts';
import { getInstalledPackageVersion } from './getInstalledPackageVersion.ts';
import { templateMismatchError } from './templateMismatchError.ts';

/**
 * Reads the config file, if there is one, and checks that it's for the running template.
 * The config's template might be a separate install of the same version as the running template.
 * If so, the config's template should be the one that's run: refinements can refer to objects
 * from its install, such as Stratum Blocks, which wouldn't be recognized by the running template.
 */
export const readConfigSettings = async <OptionsShape extends AnyShape, Refinements>(
  configFile: string | undefined,
  template: Template<OptionsShape, Refinements>,
  templatePackageData?: DisplayPackageData,
): Promise<Error | TemplateConfig<OptionsShape, Refinements> | undefined> => {
  if (!configFile) {
    return undefined;
  }

  const configPath = path.resolve(configFile);
  const contents = (await tryImportConfig(configPath)) as
    | Error
    | TemplateConfig<OptionsShape, Refinements>;

  if (contents instanceof Error) {
    return contents;
  }

  if (contents.template === template) {
    return contents;
  }

  const templateName = template.about?.name;
  if (!templatePackageData || !templateName || contents.template.about?.name !== templateName) {
    return templateMismatchError(contents.template, template);
  }

  const installedVersion = await getInstalledPackageVersion(
    path.dirname(configPath),
    templatePackageData.name,
  );

  return installedVersion === templatePackageData.version
    ? contents
    : templateMismatchError(contents.template, template, {
        configFile,
        installedVersion,
        running: templatePackageData,
      });
};
