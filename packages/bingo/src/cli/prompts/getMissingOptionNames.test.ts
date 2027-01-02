import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { getMissingOptionNames } from './getMissingOptionNames.ts';

describe(getMissingOptionNames, () => {
  it('returns an empty array when every option is existing, optional, or has a default', async () => {
    const actual = await getMissingOptionNames(
      {
        existing: z.boolean(),
        optional: z.string().optional(),
        withDefault: z.string().default('abc'),
      },
      { existing: false },
    );

    expect(actual).toEqual([]);
  });

  it('returns the name of every missing option when several are missing', async () => {
    const actual = await getMissingOptionNames(
      { existing: z.string(), name: z.string(), port: z.number() },
      { existing: 'abc' },
    );

    expect(actual).toEqual(['name', 'port']);
  });

  it('supports options with async transforms', async () => {
    const actual = await getMissingOptionNames(
      {
        optional: z
          .string()
          .optional()
          .transform((value) => Promise.resolve(value?.length)),
        required: z.string().transform((value) => Promise.resolve(value.length)),
      },
      {},
    );

    expect(actual).toEqual(['required']);
  });
});
