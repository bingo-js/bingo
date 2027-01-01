import path from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { createTemplate } from '../../creators/createTemplate.ts';
import { readConfigSettings } from './readConfigSettings.ts';

const mockTryImportConfig = vi.fn();

vi.mock('../../config/tryImportConfig.js', () => ({
  get tryImportConfig() {
    return mockTryImportConfig;
  },
}));

const mockGetInstalledPackageVersion = vi.fn();

vi.mock('./getInstalledPackageVersion.js', () => ({
  get getInstalledPackageVersion() {
    return mockGetInstalledPackageVersion;
  },
}));

const createNamedTemplate = () =>
  createTemplate({
    about: { name: 'Create Example' },
    produce: vi.fn(),
  });

const packageData = { name: 'create-example', version: '1.2.3' };

const template = createTemplate({
  produce: vi.fn(),
});

const templateOther = createTemplate({
  produce: vi.fn(),
});

describe(readConfigSettings, () => {
  it('returns undefined when configFile is undefined', async () => {
    const actual = await readConfigSettings(undefined, template);

    expect(actual).toBeUndefined();
    expect(mockTryImportConfig).not.toHaveBeenCalled();
  });

  it.each([
    ['the current directory', '.', process.cwd()],
    ['a subfolder', 'app', path.join(process.cwd(), 'app')],
    ['a sibling folder', '../app', path.join(process.cwd(), '../app')],
    ['an absolute directory', path.resolve('/repos/app'), path.resolve('/repos/app')],
  ])('imports the config file from %s', async (_, directory, expectedDirectory) => {
    const config = template.createConfig();
    mockTryImportConfig.mockResolvedValueOnce(config);

    const actual = await readConfigSettings(path.join(directory, 'example.config.ts'), template);

    expect(actual).toBe(config);
    expect(mockTryImportConfig).toHaveBeenCalledExactlyOnceWith(
      path.join(expectedDirectory, 'example.config.ts'),
    );
  });

  it('returns the error when tryImportConfig resolves an error', async () => {
    const error = new Error('Oh no!');
    mockTryImportConfig.mockResolvedValueOnce(error);

    const actual = await readConfigSettings('example.config.ts', template);

    expect(actual).toBe(error);
  });

  it('returns a mismatch error when the imported config has a different template than the provided one', async () => {
    mockTryImportConfig.mockResolvedValueOnce(templateOther.createConfig());

    const actual = await readConfigSettings('example.config.ts', template);

    expect(actual).toEqual(expect.any(Error));
  });

  it('returns the config with its own template when a separate install has the same name and version', async () => {
    const config = createNamedTemplate().createConfig();
    mockTryImportConfig.mockResolvedValueOnce(config);
    mockGetInstalledPackageVersion.mockResolvedValueOnce('1.2.3');

    const actual = await readConfigSettings(
      path.join('app', 'example.config.ts'),
      createNamedTemplate(),
      packageData,
    );

    expect(actual).toBe(config);
    expect(mockGetInstalledPackageVersion).toHaveBeenCalledExactlyOnceWith(
      path.resolve('app'),
      'create-example',
    );
  });

  it.each([
    ['is a different version', '1.0.0', 'uses create-example@1.0.0'],
    ['has an unknown version', undefined, `couldn't be determined`],
  ])('returns a mismatch error when a separate install %s', async (_, version, message) => {
    mockTryImportConfig.mockResolvedValueOnce(createNamedTemplate().createConfig());
    mockGetInstalledPackageVersion.mockResolvedValueOnce(version);

    const actual = await readConfigSettings(
      'example.config.ts',
      createNamedTemplate(),
      packageData,
    );

    expect(actual).toEqual(
      expect.objectContaining({ message: expect.stringContaining(message) as string }),
    );
  });

  it('returns a mismatch error without checking versions when the templates are anonymous', async () => {
    mockTryImportConfig.mockResolvedValueOnce(templateOther.createConfig());

    const actual = await readConfigSettings('example.config.ts', template, packageData);

    expect(actual).toEqual(expect.any(Error));
    expect(mockGetInstalledPackageVersion).not.toHaveBeenCalled();
  });

  it('returns the config when the imported config matches the provided template', async () => {
    const config = template.createConfig();
    mockTryImportConfig.mockResolvedValueOnce(config);

    const actual = await readConfigSettings('example.config.ts', template);

    expect(actual).toBe(config);
  });
});
