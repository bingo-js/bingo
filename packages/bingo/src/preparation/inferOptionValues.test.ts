import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { inferOptionValues } from './inferOptionValues.ts';

const directory = 'test-directory';

describe(inferOptionValues, () => {
  it('uses the directory being run in, then flags, then the config file, then prepare()', async () => {
    const options = { first: z.string(), second: z.string(), third: z.string() };
    const prepare = vi.fn(() => ({ first: 'prepare', second: 'prepare', third: 'prepare' }));

    const actual = await inferOptionValues(
      { options: { ...options, directory: z.string() }, prepare },
      {
        config: { directory: 'config', first: 'config', second: 'config' },
        directory,
        flags: { directory: 'flag', first: 'flag', owner: 'flag' },
        offline: true,
      },
    );

    expect(actual).toEqual({
      errors: [],
      values: { directory, first: 'flag', second: 'config', third: 'prepare' },
    });
    expect(prepare).toHaveBeenCalledWith(
      expect.objectContaining({ options: { directory, first: 'flag', second: 'config' } }),
    );
  });

  it('only validates inferred values', async () => {
    const schema = z.string().min(100);

    const actual = await inferOptionValues(
      {
        options: { config: schema, directory: schema, flag: schema, inferred: schema },
        prepare: () => ({ inferred: 'abc' }),
      },
      { config: { config: 'abc' }, directory, flags: { flag: 'abc' }, offline: true },
    );

    expect(actual).toEqual({
      errors: [expect.objectContaining({ option: 'inferred' })],
      values: { config: 'abc', directory, flag: 'abc' },
    });
  });

  it('logs and keeps invalid inferred values for options that are not required', async () => {
    const display = { item: vi.fn(), log: vi.fn() };
    const invalid = 123 as unknown as string;

    const actual = await inferOptionValues(
      {
        options: {
          defaulted: z.string().default('abc'),
          optional: z.string().optional(),
          required: z.string(),
        },
        prepare: () => ({ defaulted: invalid, optional: invalid, required: invalid }),
      },
      { directory, display, flags: {}, offline: true },
    );

    expect(actual).toEqual({
      errors: [expect.objectContaining({ option: 'required' })],
      values: { defaulted: invalid, directory, optional: invalid },
    });
    expect(display.log.mock.calls).toEqual([
      [expect.stringContaining('Invalid inferred value for --defaulted: ')],
      [expect.stringContaining('Invalid inferred value for --optional: ')],
    ]);
  });
});
