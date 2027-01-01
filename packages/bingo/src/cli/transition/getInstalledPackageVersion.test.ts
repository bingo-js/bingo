import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getInstalledPackageVersion } from './getInstalledPackageVersion.ts';

const writePackage = async (directory: string, name: string, version: string) => {
  const packageDirectory = path.join(directory, 'node_modules', name);
  await fs.mkdir(packageDirectory, { recursive: true });
  await fs.writeFile(
    path.join(packageDirectory, 'package.json'),
    JSON.stringify({ exports: './index.js', name, version }),
  );
};

describe(getInstalledPackageVersion, () => {
  let directory: string;

  beforeEach(async () => {
    directory = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-installed-'));
  });

  afterEach(async () => {
    await fs.rm(directory, { force: true, recursive: true });
  });

  it('returns undefined when the package is not installed', async () => {
    const actual = await getInstalledPackageVersion(directory, 'create-bingo-test-missing');

    expect(actual).toBeUndefined();
  });

  it('returns the version when the package is only resolvable through its exported package.json', async () => {
    await fs.writeFile(
      path.join(directory, 'package.json'),
      JSON.stringify({
        exports: { './package.json': './package.json' },
        name: 'create-example',
        version: '1.2.3',
      }),
    );

    const actual = await getInstalledPackageVersion(directory, 'create-example');

    expect(actual).toBe('1.2.3');
  });

  it.each(['create-example', '@scope/create'])(
    'returns the version when %s is installed without exporting its package.json',
    async (name) => {
      await writePackage(directory, name, '1.2.3');

      const actual = await getInstalledPackageVersion(directory, name);

      expect(actual).toBe('1.2.3');
    },
  );

  it('returns the closest version when the package is installed in multiple parent directories', async () => {
    const child = path.join(directory, 'packages', 'child');
    await writePackage(directory, 'create-example', '1.0.0');
    await writePackage(path.join(directory, 'packages'), 'create-example', '2.0.0');

    const actual = await getInstalledPackageVersion(child, 'create-example');

    expect(actual).toBe('2.0.0');
  });
});
