import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { inferOptionValues } from './inferOptionValues.ts';

const directory = 'test-directory';

describe(inferOptionValues, () => {
  it('uses flags, then the config file, then prepare()', async () => {
    const options = {
      first: z.string(),
      fourth: z.string(),
      second: z.string(),
      third: z.string(),
    };
    const prepare = vi.fn(() => ({ first: 'prepare', second: 'prepare', third: 'prepare' }));

    const actual = await inferOptionValues(
      { options, prepare },
      {
        config: { first: 'config', second: 'config' },
        directory,
        flags: { first: 'flag', owner: 'flag' },
        offline: true,
      },
    );

    expect(actual).toEqual({
      errors: [],
      values: { directory, first: 'flag', owner: 'flag', second: 'config', third: 'prepare' },
    });
    expect(prepare).toHaveBeenCalledWith(
      expect.objectContaining({ options: { directory, first: 'flag', second: 'config' } }),
    );
  });

  it('always uses the directory being run in', async () => {
    const actual = await inferOptionValues(
      { options: { directory: z.string() } },
      { config: { directory: 'config' }, directory, flags: { directory: 'flag' } },
    );

    expect(actual.values).toEqual({ directory });
  });

  it('only validates inferred values', async () => {
    const options = { config: z.number(), flag: z.number(), inferred: z.number() };

    const actual = await inferOptionValues(
      { options, prepare: () => ({ inferred: 'abc' as unknown as number }) },
      {
        config: { config: 'abc' as unknown as number },
        directory,
        flags: { flag: 'abc' },
        offline: true,
      },
    );

    expect(actual).toEqual({
      errors: [expect.objectContaining({ option: 'inferred' })],
      values: { config: 'abc', directory, flag: 'abc' },
    });
  });

  it('does not validate the directory or fallback repository, as neither the user nor template chose them', async () => {
    const schema = z.string().regex(/^\w+$/);

    const actual = await inferOptionValues(
      { options: { directory: schema, repository: schema } },
      { directory, flags: {}, repository: 'path/to/abc' },
    );

    expect(actual).toEqual({ errors: [], values: { directory, repository: 'path/to/abc' } });
  });
});
