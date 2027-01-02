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

let root: string;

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
        args: [
          `--directory=${directory}`,
          '--name=abc',
          '--offline',
          '--skip-requests',
          '--skip-scripts',
        ],
      });

      expect(actual).toEqual({
        settings: {
          directory,
          mode: 'setup',
          offline: true,
          options: { access: 'public', name: 'abc' },
          skips: { requests: true, scripts: true },
        },
      });
      expect(await fs.readdir(root)).toEqual([]);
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
            message: expect.stringContaining('Invalid value for --access ("unknown"): '),
            option: 'access',
          },
          {
            message: expect.stringContaining('Invalid value for --port ("abc"): '),
            option: 'port',
          },
          { message: '--rich needs a value.', option: 'rich' },
          { message: 'Unknown CLI flag: --ports. Did you mean --port?', option: 'ports' },
          { message: 'Missing required option: --name.', option: 'name' },
        ],
      });
    });

    it('returns an error when there is no directory', async () => {
      const actual = await resolveOptions(template, { args: ['--access', 'a'], mode: 'setup' });

      expect(actual).toEqual({
        errors: [
          { message: expect.stringContaining('--access'), option: 'access' },
          { message: 'Missing required option: --directory.', option: 'directory' },
        ],
      });
    });

    it("does not run prepare() when one of Bingo's own flags is invalid", async () => {
      const prepare = vi.fn();

      const actual = await resolveOptions(createTemplate({ ...template, prepare }), {
        args: ['--offline=yes'],
        directory: path.join(root, 'created'),
      });

      expect(actual).toEqual({
        errors: [{ message: expect.stringContaining('--offline'), option: 'offline' }],
      });
      expect(prepare).not.toHaveBeenCalled();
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
              await take(async ({ offline, runner }) => {
                const { stdout } = await runner(`node -p process.cwd()`);

                return [stdout, JSON.stringify(files), offline].join(' ');
              }),
          }),
          produce: vi.fn(),
        }),
        { args: ['--offline'], directory: path.join(root, 'nested/created'), mode: 'setup' },
      );

      expect(actual.settings?.options).toEqual({ name: `${root} {} true` });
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
        args: ['--first', 'flag', '--skip-files', '--skip-scripts'],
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
          skips: { files: true, scripts: true },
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

    it('returns errors for invalid config file and inferred values, without giving invalid values to prepare()', async () => {
      const prepare = vi.fn(() => ({ inferred: 'a', name: 'prepare' }));
      const templateWithPrepare = createTemplate({
        options: {
          configured: z.string().min(2),
          flagged: z.string().min(2),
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
        args: ['--flagged', 'a', '--overridden', 'abc'],
        configFile: 'custom.js',
        directory: root,
        offline: true,
      });

      expect(actual).toEqual({
        errors: [
          {
            message: expect.stringContaining('Invalid value for --flagged ("a"): '),
            option: 'flagged',
          },
          {
            message: expect.stringContaining('Invalid config file value for --configured: '),
            option: 'configured',
          },
          {
            message: expect.stringContaining('Invalid inferred value for --inferred: '),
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
      {
        message: `Invalid value for --directory (${JSON.stringify(root)}): That directory already exists. Please choose another one.`,
        option: 'directory',
      },
    ]);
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
      { directory: path.join(root, 'created'), mode: 'setup', offline: true },
    );

    expect(actual).toEqual({
      errors: [{ message: 'Missing required option: --name.', option: 'name' }],
    });
  });

  it('returns errors for invalid inferred values even if their options are not required', async () => {
    const actual = await resolveOptions(
      createTemplate({
        options: { port: z.number().optional(), tags: z.array(z.string()) },
        prepare: () => ({ port: 'abc' as unknown as number, tags: 'abc' as unknown as string[] }),
        produce: vi.fn(),
      }),
      { directory: path.join(root, 'created'), mode: 'setup', offline: true },
    );

    expect(actual).toEqual({
      errors: [
        { message: expect.stringContaining('Invalid inferred value for --port: '), option: 'port' },
        { message: expect.stringContaining('Invalid inferred value for --tags: '), option: 'tags' },
      ],
    });
  });

  it('returns errors for CLI flags that have no effect on settings', async () => {
    const actual = await resolveOptions(template, {
      args: ['--help', '--name', 'abc', '--remote'],
      directory: path.join(root, 'created'),
      mode: 'setup',
      offline: true,
    });

    expect(actual).toEqual({
      errors: [
        { message: 'Unknown CLI flag: --help.', option: 'help' },
        { message: 'Unknown CLI flag: --remote.', option: 'remote' },
      ],
    });
  });

  it('does not transform inferred values, as they are already outputs', async () => {
    const actual = await resolveOptions(
      createTemplate({
        options: { port: z.string().transform(Number) },
        prepare: () => ({ port: 3000 }),
        produce: vi.fn(),
      }),
      { directory: path.join(root, 'created'), mode: 'setup', offline: true },
    );

    expect(actual.settings?.options).toEqual({ port: 3000 });
  });

  it('uses the provided display and system', async () => {
    const display = { item: vi.fn(), log: vi.fn() };
    const fetchers = { fetch: vi.fn(), octokit: {} as Octokit };
    const runner = vi.fn().mockResolvedValue({ stdout: 'ran' });

    const actual = await resolveOptions(
      createTemplate({
        options: { name: z.string() },
        prepare: ({ log, take }) => ({
          name: () => {
            log('logged');
            return take(async (context) => {
              expect(context.fetchers).toBe(fetchers);
              return (await context.runner('command')).stdout as string;
            });
          },
        }),
        produce: vi.fn(),
      }),
      { directory: root, display, fetchers, mode: 'transition', runner },
    );

    expect(actual.settings).toMatchObject({ fetchers, options: { name: 'ran' }, runner });
    expect(display.log.mock.calls).toEqual([['logged']]);
  });
});
