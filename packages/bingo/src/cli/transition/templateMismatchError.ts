import type { AnyShape } from '../../types/shapes.ts';
import type { Template } from '../../types/templates.ts';
import type { DisplayPackageData } from '../display/runInsideClackDisplay.ts';

const anonymousName = '(anonymous)';

export interface TemplateMismatchPackages {
  configFile: string;
  installedVersion: string | undefined;
  running: DisplayPackageData;
}

export const templateMismatchError = <OptionsShape extends AnyShape, Refinements>(
  fromConfig: Template<OptionsShape, Refinements>,
  running: Template<OptionsShape, Refinements>,
  packages?: TemplateMismatchPackages,
): Error => {
  const fromConfigName = getTemplateName(fromConfig);
  const runningName = getTemplateName(running);

  if (fromConfigName !== runningName) {
    return new Error(
      `Config file template ${fromConfigName} is not the same as running template ${runningName}.`,
    );
  }

  if (fromConfigName === anonymousName) {
    return new Error(
      `Config file and running template are mismatched and do not have identifying names.`,
    );
  }

  if (packages) {
    const { configFile, installedVersion, running: runningPackage } = packages;
    const { name, version } = runningPackage;

    return new Error(
      [
        installedVersion
          ? `Config file ${configFile} uses ${name}@${installedVersion}, but the running version is ${version}.`
          : `Config file ${configFile} uses a separate copy of ${name}, and it couldn't be determined whether it's the same version as the running one, ${version}.`,
        'Either:',
        `- Run the installed version, such as with: npx ${name}`,
        `- Install ${name}@${version} in the repository, then re-run`,
      ].join('\n'),
    );
  }

  return new Error(
    `Config file and running template have the same name, ${runningName}, but are not the same object. Are there multiple template versions?`,
  );
};

const getTemplateName = <OptionsShape extends AnyShape, Refinements>(
  template: Template<OptionsShape, Refinements>,
) => template.about?.name ?? anonymousName;
