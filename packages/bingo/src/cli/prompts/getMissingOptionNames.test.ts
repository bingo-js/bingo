import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { getMissingOptionNames } from './getMissingOptionNames.ts';

describe(getMissingOptionNames, () => {
  it('returns an empty array when every option is existing, optional, or has a default', () => {
    const actual = getMissingOptionNames(
      {
        existing: z.boolean(),
        optional: z.string().optional(),
        withDefault: z.string().default('abc'),
      },
      { existing: false },
    );

    expect(actual).toEqual([]);
  });

  it('returns the name of every missing option when several are missing', () => {
    const actual = getMissingOptionNames(
      { existing: z.string(), name: z.string(), port: z.number() },
      { existing: 'abc' },
    );

    expect(actual).toEqual(['name', 'port']);
  });
});
