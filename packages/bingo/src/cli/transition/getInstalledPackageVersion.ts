import path from 'node:path';

import { readPackage } from 'read-pkg';

import { tryCatchSafe } from '../../utils/tryCatch.ts';

/**
 * Finds the version of a package that files in a directory would import from node_modules.
 * This reads from disk because packages often don't include their package.json in their exports.
 */
export const getInstalledPackageVersion = async (
  directory: string,
  packageName: string,
): Promise<string | undefined> => {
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
