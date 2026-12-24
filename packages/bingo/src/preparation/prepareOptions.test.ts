import type { Octokit } from 'octokit';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../creators/createTemplate.ts';
import { type HasOptionsAndMaybePrepare, prepareOptions } from './prepareOptions.ts';

const system = {
  fetchers: {
    fetch: vi.fn(),
    octokit: {} as Octokit,
  },
  fs: {
    glob: vi.fn(),
    readDirectory: vi.fn(),
    readFile: vi.fn(),
    removeFile: vi.fn(),
    writeDirectory: vi.fn(),
    writeFile: vi.fn(),
  },
  runner: vi.fn(),
};

// Check if running in CI and on Windows ('win32')
const isWindowsCI = Boolean(process.env.CI) && process.platform === 'win32';

describe(prepareOptions, () => {
  it('returns {} when no settings.options exists and the base does not have a prepare()', async () => {
    const baseWithNoPrepare = {
      options: {
        value: z.string().optional(),
      },
    };

    const actual = await prepareOptions(baseWithNoPrepare, { ...system });

    expect(actual).toEqual({});
  });

  it('returns settings.options directly when it exists and the base does not have a prepare()', async () => {
    const baseWithNoPrepare = {
      options: {
        value: z.string().optional(),
      },
    };

    const options = { value: 'input' };
    const actual = await prepareOptions(baseWithNoPrepare, {
      ...system,
      existing: options,
    });

    expect(actual).toEqual(options);
  });

  it('transforms provided options when the base does not have a prepare()', async () => {
    const actual = await prepareOptions(
      { options: { value: z.string().transform((value) => value.length) } },
      { ...system, existing: { value: 'abc' } },
    );

    expect(actual).toEqual({ value: 3 });
  });

  it('rejects when a provided option does not match its schema', async () => {
    const act = async () =>
      await prepareOptions(
        { options: { value: z.email() } },
        { ...system, existing: { value: 'abc' } },
      );

    await expect(act).rejects.toThrow('Invalid email address');
  });

  describe('prepare', () => {
    it('runs only provided values through transforms, before passing them to prepare()', async () => {
      const zLength = z.string().transform((value) => value.length);
      const base: HasOptionsAndMaybePrepare<{
        doubled: typeof zLength;
        provided: typeof zLength;
      }> = {
        options: { doubled: zLength, provided: zLength },
        prepare: ({ options }) => ({
          doubled: () => options.provided && options.provided * 2,
          provided: 0,
        }),
      };

      const actual = await prepareOptions(base, { ...system, existing: { provided: 'abc' } });

      expect(actual).toEqual({ doubled: 6, provided: 3 });
    });

    const baseWithOptionalOption: HasOptionsAndMaybePrepare<{
      explicit: z.ZodOptional<z.ZodString>;
      inferred: z.ZodOptional<z.ZodString>;
    }> = {
      options: {
        explicit: z.string().optional(),
        inferred: z.string().optional(),
      },
      prepare: ({ options }) => ({
        explicit: options.explicit ?? 'explicit-default',
      }),
    };

    it('uses an option value from produce when settings do not have options', async () => {
      const actual = await prepareOptions(baseWithOptionalOption, system);

      expect(actual).toEqual({ explicit: 'explicit-default' });
    });

    it('uses an option value from produce when settings do not have the options value', async () => {
      const actual = await prepareOptions(baseWithOptionalOption, {
        ...system,
        existing: {},
      });

      expect(actual).toEqual({ explicit: 'explicit-default' });
    });

    it('uses an option value from settings when settings have the options value', async () => {
      const actual = await prepareOptions(baseWithOptionalOption, {
        ...system,
        existing: {
          explicit: 'explicit-override',
          inferred: 'inferred-override',
        },
      });

      expect(actual).toEqual({
        explicit: 'explicit-override',
        inferred: 'inferred-override',
      });
    });

    it(
      'prepares options when given a template',
      async () => {
        const template = createTemplate({
          options: {
            explicit: z.string(),
          },
          prepare: () => ({
            explicit: () => Promise.resolve('default'),
          }),
          produce: () => ({}),
        });

        const actual = await prepareOptions(template);

        expect(actual).toEqual({ explicit: 'default' });
      },
      isWindowsCI ? 25_000 : 15_000,
    );
  });
});
