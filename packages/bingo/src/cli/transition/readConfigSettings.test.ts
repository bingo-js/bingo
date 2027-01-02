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

  it('returns a mismatch error when the imported config matches the provided template', async () => {
    const config = template.createConfig();
    mockTryImportConfig.mockResolvedValueOnce(config);

    const actual = await readConfigSettings('example.config.ts', template);

    expect(actual).toBe(config);
  });
});
