import { createRequire } from 'node:module';
import path from 'node:path';

import { readPackage } from 'read-pkg';

import { tryCatchSafe, tryCatchSafeSync } from '../../utils/tryCatch.ts';

/**
 * Finds the version of a package that files in a directory would import.
 */
export const getInstalledPackageVersion = async (
  directory: string,
  packageName: string,
): Promise<string | undefined> => {
  // This resolves from the directory, whereas import() would resolve from Bingo's own install.
  const require = createRequire(path.resolve(directory, 'package.json'));
  const exported = tryCatchSafeSync(
    () => require(`${packageName}/package.json`) as { version?: string },
  );
  if (exported?.version) {
    return exported.version;
  }

  // Packages that define exports don't always include their package.json.
  let current = path.resolve(directory);

  while (true) {
    const packageData = await tryCatchSafe(
      readPackage({ cwd: path.join(current, 'node_modules', packageName) }),
    );
    if (packageData) {
      return packageData.version;
    }

    const parent = path.dirname(current);
    if (parent === current) {
      return undefined;
    }

    current = parent;
  }
};
