import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import path from 'node:path';

import type { Octokit } from 'octokit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../creators/createTemplate.ts';
import { resolveOptions } from './resolveOptions.ts';

const mockTryImportConfig = vi.fn();

vi.mock('../config/tryImportConfig.ts', () => ({
  get tryImportConfig() {
    return mockTryImportConfig;
  },
}));

const mockGetTemplatePackageData = vi.fn();

vi.mock('../cli/getTemplatePackageData.ts', () => ({
  get getTemplatePackageData() {
    return mockGetTemplatePackageData;
  },
}));

const template = createTemplate({
  options: {
    access: z.enum(['public', 'restricted']).default('public'),
    description: z.string().optional(),
    name: z.string(),
  },
  produce: vi.fn(),
});

const noSkips = { files: undefined, requests: undefined, scripts: undefined };

let root: string;

const list = async () => await fs.readdir(root, { recursive: true });

describe(resolveOptions, () => {
  beforeEach(async () => {
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-resolve-options-')));
    mockGetTemplatePackageData.mockResolvedValue({ name: '@scope/create-example' });
  });

  afterEach(async () => {
    await fs.rm(root, { force: true, recursive: true });
  });

  describe('setup mode', () => {
    it('returns settings with schema defaults filled in, without creating the directory', async () => {
      const directory = path.join(root, 'nested/created');

      const actual = await resolveOptions(template, {
        args: ['--directory', directory, '--name', 'abc', '--offline', '--skip-requests'],
        mode: 'setup',
      });

      expect(actual).toEqual({
        settings: {
          directory,
          mode: 'setup',
          offline: true,
          options: { access: 'public', name: 'abc' },
          skips: { ...noSkips, requests: true },
        },
      });
      expect(await list()).toEqual([]);
      expect(mockGetTemplatePackageData).not.toHaveBeenCalled();
    });

    it('does not include undefined system settings, as those would override created ones', async () => {
      const actual = await resolveOptions(template, {
        args: ['--name', 'abc'],
        directory: path.join(root, 'created'),
        mode: 'setup',
      });

      expect(actual.settings).toBeDefined();
      expect(actual.settings).not.toHaveProperty('fetchers');
      expect(actual.settings).not.toHaveProperty('fs');
      expect(actual.settings).not.toHaveProperty('runner');
    });

    it('is used when no mode is given and the directory does not exist', async () => {
      const actual = await resolveOptions(template, {
        args: ['--name', 'abc'],
        directory: path.join(root, 'created'),
      });

      expect(actual.settings?.mode).toBe('setup');
    });

    it('returns every flag, option, and missing error together', async () => {
      const actual = await resolveOptions(
        createTemplate({
          options: {
            ...template.options,
            port: z.number(),
            rich: z.object({ value: z.string() }).optional(),
          },
          produce: vi.fn(),
        }),
        {
          args: ['--ports', '123', '--access', 'unknown', '--port', 'abc', '--rich', 'abc'],
          directory: path.join(root, 'created'),
          mode: 'setup',
        },
      );

      expect(actual).toEqual({
        errors: [
          {
            message: 'Unknown CLI flag: --ports. Did you mean --port?',
            option: 'ports',
          },
          {
            message: expect.stringContaining('Invalid value for --access ("unknown"): '),
            option: 'access',
          },
          {
            message: expect.stringContaining('Invalid value for --port ("abc"): '),
            option: 'port',
          },
          {
            message: "create does not know how to parse --rich's Zod type on the CLI: object",
            option: 'rich',
          },
          { message: 'Missing required option: --name.', option: 'name' },
        ],
      });
    });

    it("returns errors for Bingo's own flags only once when the template also has them as options", async () => {
      const actual = await resolveOptions(
        createTemplate({ options: { repository: z.string() }, produce: vi.fn() }),
        { args: ['--repository'], mode: 'setup' },
      );

      expect(actual).toEqual({
        errors: [{ message: '--repository needs a value.', option: 'repository' }],
      });
    });

    it('returns an error when there is no directory', async () => {
      const actual = await resolveOptions(template, { args: ['--name', 'abc'], mode: 'setup' });

      expect(actual).toEqual({
        errors: [{ message: 'Missing required option: --directory.', option: 'directory' }],
      });
    });

    it('returns an error when the directory already exists', async () => {
      await fs.writeFile(path.join(root, 'file.txt'), '');

      const actual = await resolveOptions(template, {
        args: ['--name', 'abc'],
        directory: root,
        mode: 'setup',
      });

      expect(actual).toEqual({
        errors: [
          {
            message: `Invalid value for --directory (${JSON.stringify(root)}): That directory already exists. Please choose another one.`,
            option: 'directory',
          },
        ],
      });
    });

    it('fills in directory and repository options', async () => {
      const directory = path.join(root, 'created');
      const templateWithLocation = createTemplate({
        options: { directory: z.string(), repository: z.string() },
        produce: vi.fn(),
      });

      const fromDirectory = await resolveOptions(templateWithLocation, {
        directory,
        mode: 'setup',
      });
      const fromRepository = await resolveOptions(templateWithLocation, {
        args: ['--repository', directory],
        mode: 'setup',
      });
      const fromBoth = await resolveOptions(templateWithLocation, {
        args: ['--directory', directory, '--repository', 'abc'],
        mode: 'setup',
      });

      expect(fromDirectory.settings?.options).toEqual({ directory, repository: directory });
      expect(fromRepository.settings?.options).toEqual({ directory, repository: directory });
      expect(fromBoth.settings?.options).toEqual({ directory, repository: 'abc' });
    });

    it("runs prepare()'s commands in the closest directory that exists", async () => {
      const actual = await resolveOptions(
        createTemplate({
          options: { name: z.string() },
          prepare: ({ files, take }) => ({
            name: async () =>
              await take(async ({ runner }) => {
                const { stdout } = await runner(`node -p process.cwd()`);

                return [String(stdout), JSON.stringify(files)].join(' ');
              }),
          }),
          produce: vi.fn(),
        }),
        { directory: path.join(root, 'nested/created'), mode: 'setup', offline: true },
      );

      expect(actual.settings?.options).toEqual({ name: `${root} {}` });
    });
  });

  describe('transition mode', () => {
    it('uses flags, then the config file, then prepare(), then schema defaults', async () => {
      await fs.writeFile(path.join(root, 'scope-create-example.config.js'), '');
      await fs.writeFile(path.join(root, 'README.md'), 'abc');
      await fs.mkdir(path.join(root, 'node_modules'));
      await fs.mkdir(path.join(root, '.git'));

      const templateWithSources = createTemplate({
        options: {
          first: z.string(),
          fourth: z.string().default('default'),
          second: z.string().default('default'),
          third: z.string().default('default'),
        },
        prepare: () => ({ first: 'prepare', second: 'prepare', third: 'prepare' }),
        produce: vi.fn(),
      });
      const refinements = { value: true };
      mockTryImportConfig.mockResolvedValueOnce(
        templateWithSources.createConfig({
          options: { first: 'config', second: 'config' },
          refinements,
        }),
      );

      const actual = await resolveOptions(templateWithSources, {
        args: ['--first', 'flag'],
        directory: root,
        offline: true,
      });

      expect(actual).toEqual({
        settings: {
          directory: root,
          files: {
            'README.md': expect.arrayContaining(['abc']),
            'scope-create-example.config.js': expect.arrayContaining(['']),
          },
          mode: 'transition',
          offline: true,
          options: { first: 'flag', fourth: 'default', second: 'config', third: 'prepare' },
          refinements,
          skips: noSkips,
        },
      });
      expect(mockTryImportConfig.mock.calls).toEqual([
        [path.join(root, 'scope-create-example.config.js')],
      ]);
    });

    it('uses a provided package name to find the config file', async () => {
      await fs.writeFile(path.join(root, 'other.config.js'), '');
      mockTryImportConfig.mockResolvedValueOnce(
        template.createConfig({ options: { name: 'config' } }),
      );

      const actual = await resolveOptions(template, { directory: root, packageName: 'other' });

      expect(actual.settings?.options.name).toBe('config');
      expect(mockGetTemplatePackageData).not.toHaveBeenCalled();
    });

    it('uses a provided config file instead of finding one', async () => {
      await fs.writeFile(path.join(root, 'scope-create-example.config.js'), '');
      const configFile = path.join(root, 'elsewhere/custom.js');
      mockTryImportConfig.mockResolvedValueOnce(
        template.createConfig({ options: { name: 'config' } }),
      );

      const actual = await resolveOptions(template, {
        configFile: path.relative(process.cwd(), configFile),
        directory: root,
      });

      expect(actual.settings).toMatchObject({ mode: 'transition', options: { name: 'config' } });
      expect(mockGetTemplatePackageData).not.toHaveBeenCalled();
      expect(mockTryImportConfig.mock.calls).toEqual([[configFile]]);
    });

    it('returns an error when the config file cannot be loaded', async () => {
      mockTryImportConfig.mockResolvedValueOnce(new Error('Oh no!'));

      const actual = await resolveOptions(template, {
        args: ['--names', 'abc'],
        configFile: 'custom.js',
        directory: root,
      });

      expect(actual).toEqual({
        errors: [
          { message: 'Unknown CLI flag: --names. Did you mean --name?', option: 'names' },
          { message: 'Oh no!' },
        ],
      });
    });

    it('returns an error when the template package cannot be found', async () => {
      mockGetTemplatePackageData.mockResolvedValueOnce(new Error('Oh no!'));

      const actual = await resolveOptions(template, { args: ['--name', 'abc'], directory: root });

      expect(actual).toEqual({ errors: [{ message: 'Oh no!' }] });
    });

    it('returns an error when the directory does not exist', async () => {
      const actual = await resolveOptions(template, {
        args: ['--mode', 'transition', '--name', 'abc'],
        directory: path.join(root, 'missing'),
      });

      expect(actual).toEqual({
        errors: [
          {
            message: 'Cannot run with --mode transition on a directory that does not yet exist.',
            option: 'directory',
          },
        ],
      });
    });

    it('returns errors for invalid config file and inferred values, without giving invalid ones to prepare()', async () => {
      const prepare = vi.fn(() => ({ inferred: 'a', name: 'prepare' }));
      const templateWithPrepare = createTemplate({
        options: {
          configured: z.string().min(2),
          inferred: z.string().min(2),
          name: z.string(),
          overridden: z.string().min(2),
        },
        prepare,
        produce: vi.fn(),
      });
      mockTryImportConfig.mockResolvedValueOnce(
        templateWithPrepare.createConfig({ options: { configured: 'a', overridden: 'a' } }),
      );

      const actual = await resolveOptions(templateWithPrepare, {
        args: ['--overridden', 'abc'],
        configFile: 'custom.js',
        directory: root,
        offline: true,
      });

      expect(actual).toEqual({
        errors: [
          {
            message: expect.stringContaining('Invalid config file value for --configured ("a"): '),
            option: 'configured',
          },
          {
            message: expect.stringContaining('Invalid inferred value for --inferred ("a"): '),
            option: 'inferred',
          },
        ],
      });
      expect(prepare).toHaveBeenCalledWith(
        expect.objectContaining({ options: { directory: root, overridden: 'abc' } }),
      );
    });

    it('defaults to the current directory, without filling in a repository option', async () => {
      const actual = await resolveOptions(
        createTemplate({
          options: { directory: z.string(), repository: z.string() },
          produce: vi.fn(),
        }),
        { files: {}, mode: 'transition' },
      );

      expect(actual).toEqual({
        errors: [{ message: 'Missing required option: --repository.', option: 'repository' }],
      });
    });

    it('gives provided files to both prepare() and the settings', async () => {
      const files = { 'package.json': ['abc'] as [string] };
      const actual = await resolveOptions(
        createTemplate({
          options: { name: z.string() },
          prepare: (context) => ({ name: JSON.stringify(context.files) }),
          produce: vi.fn(),
        }),
        { directory: root, files, mode: 'transition', offline: true },
      );

      expect(actual.settings).toMatchObject({ files, options: { name: JSON.stringify(files) } });
    });
  });

  it('uses settings instead of their equivalent flags', async () => {
    const actual = await resolveOptions(template, {
      args: ['--directory', 'other', '--mode', 'setup', '--name', 'abc', '--offline'],
      directory: root,
      mode: 'transition',
      offline: false,
    });

    expect(actual.settings).toMatchObject({ directory: root, mode: 'transition', offline: false });
  });

  it('uses a requested setup mode even if the directory has a config file', async () => {
    await fs.writeFile(path.join(root, 'scope-create-example.config.js'), '');

    const actual = await resolveOptions(template, {
      args: ['--mode', 'setup', '--name', 'abc'],
      directory: root,
    });

    expect(actual.errors).toEqual([
      { message: expect.stringContaining('already exists'), option: 'directory' },
    ]);
  });

  it("tells prepare()'s inputs whether they are offline", async () => {
    const actual = await resolveOptions(
      createTemplate({
        options: { name: z.string() },
        prepare: ({ take }) => ({ name: () => take(({ offline }) => String(offline)) }),
        produce: vi.fn(),
      }),
      { args: ['--offline'], directory: root, mode: 'transition' },
    );

    expect(actual.settings?.options).toEqual({ name: 'true' });
  });

  it('passes on flags for skips', async () => {
    const actual = await resolveOptions(template, {
      args: ['--name', 'abc', '--skip-files', '--skip-requests', '--skip-scripts'],
      directory: root,
      mode: 'transition',
    });

    expect(actual.settings?.skips).toEqual({ files: true, requests: true, scripts: true });
  });

  it('does not need the template package when --mode is setup', async () => {
    mockGetTemplatePackageData.mockResolvedValueOnce(new Error('Oh no!'));

    const actual = await resolveOptions(template, {
      args: ['--mode', 'setup', '--name', 'abc'],
      directory: path.join(root, 'created'),
    });

    expect(actual.settings?.mode).toBe('setup');
  });

  it('allows schemas that cannot be parsed from flags when no flag is given', async () => {
    const actual = await resolveOptions(
      createTemplate({
        options: { rich: z.object({ value: z.string() }).optional() },
        produce: vi.fn(),
      }),
      { directory: path.join(root, 'created'), mode: 'setup' },
    );

    expect(actual.settings?.options).toEqual({});
  });

  it('reports coerced options as missing instead of coercing undefined', async () => {
    const actual = await resolveOptions(
      createTemplate({
        options: {
          defaulted: z.coerce.string().default('abc'),
          name: z.coerce.string(),
          optional: z.coerce.string().optional(),
        },
        produce: vi.fn(),
      }),
      { directory: path.join(root, 'created'), mode: 'setup' },
    );

    expect(actual).toEqual({
      errors: [{ message: 'Missing required option: --name.', option: 'name' }],
    });
  });

  it('does not give invalid flags to prepare()', async () => {
    const prepare = vi.fn(() => ({}));

    await resolveOptions(createTemplate({ ...template, prepare }), {
      args: ['--access', 'unknown'],
      directory: root,
      mode: 'transition',
      offline: true,
    });

    expect(prepare).toHaveBeenCalledWith(expect.objectContaining({ options: { directory: root } }));
  });

  describe("prepare()'s readDirectory", () => {
    const createReader = (directoryPath: string) =>
      createTemplate({
        options: { name: z.string() },
        prepare: ({ take }) => ({
          name: async () =>
            await take(async ({ fs }) => JSON.stringify(await fs.readDirectory(directoryPath))),
        }),
        produce: vi.fn(),
      });

    it('treats the directory as empty when it does not exist yet', async () => {
      const settings = {
        directory: path.join(root, 'created'),
        mode: 'setup',
        offline: true,
      } as const;

      const actual = await resolveOptions(createReader('.'), settings);

      expect(actual.settings?.options).toEqual({ name: '[]' });
      await expect(resolveOptions(createReader('missing'), settings)).rejects.toThrow('ENOENT');
    });

    it('reads the directory when it exists', async () => {
      await fs.writeFile(path.join(root, 'file.txt'), '');

      const actual = await resolveOptions(createReader('.'), {
        directory: root,
        mode: 'transition',
        offline: true,
      });

      expect(actual.settings?.options).toEqual({ name: '["file.txt"]' });
    });
  });

  it('uses defaults of schemas with async refinements', async () => {
    const schema = z.string().optional();
    const actual = await resolveOptions(
      createTemplate({
        options: {
          name: schema.refine(async (value) => {
            await Promise.resolve();
            return value !== 'abc';
          }),
        },
        produce: vi.fn(),
      }),
      { directory: path.join(root, 'created'), mode: 'setup' },
    );

    expect(actual.settings?.options).toEqual({});
  });

  it('gives prepare() the provided display, fetchers, and class-based file system', async () => {
    class FileSystem {
      contents = 'abc';
      glob = vi.fn();
      readDirectory = vi.fn();
      removeFile = vi.fn();
      writeDirectory = vi.fn();
      writeFile = vi.fn();

      async readFile() {
        await Promise.resolve();
        return this.contents;
      }
    }
    const display = { item: vi.fn(), log: vi.fn() };
    const fetchers = { fetch: vi.fn(), octokit: {} as Octokit };

    const actual = await resolveOptions(
      createTemplate({
        options: { name: z.string() },
        prepare: ({ log, take }) => ({
          name: async () => {
            log('logged');
            return await take(async (context) => {
              expect(context.fetchers).toBe(fetchers);
              return await context.fs.readFile('file.txt');
            });
          },
        }),
        produce: vi.fn(),
      }),
      { directory: root, display, fetchers, fs: new FileSystem(), mode: 'transition' },
    );

    expect(actual.settings).toMatchObject({ fetchers, options: { name: 'abc' } });
    expect(display.log).toHaveBeenCalledWith('logged');
  });

  it("does not let prepare()'s inputs change files", async () => {
    const system = {
      fs: {
        glob: vi.fn(),
        readDirectory: vi.fn(),
        readFile: vi.fn().mockResolvedValue('abc'),
        removeFile: vi.fn(),
        writeDirectory: vi.fn(),
        writeFile: vi.fn(),
      },
      runner: vi.fn(),
    };

    const actual = await resolveOptions(
      createTemplate({
        options: { name: z.string() },
        prepare: ({ take }) => ({
          name: async () =>
            await take(async (context) => {
              const writable = context.fs as typeof system.fs;
              const results = await Promise.allSettled([
                writable.readFile('file.txt'),
                writable.removeFile('file.txt'),
                writable.writeDirectory('created'),
                writable.writeFile('file.txt', ''),
              ]);

              return results.map(({ status }) => status).join(' ');
            }),
        }),
        produce: vi.fn(),
      }),
      { ...system, directory: root, mode: 'transition', offline: true },
    );

    expect(actual.settings).toMatchObject({
      ...system,
      options: { name: 'fulfilled rejected rejected rejected' },
    });
    expect(system.fs.removeFile).not.toHaveBeenCalled();
    expect(system.fs.writeDirectory).not.toHaveBeenCalled();
    expect(system.fs.writeFile).not.toHaveBeenCalled();
  });
});
