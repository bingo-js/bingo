import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { getMissingOptionsError } from './getMissingOptionsError.ts';

describe(getMissingOptionsError, () => {
  beforeEach(() => {
    process.stdin.isTTY = false;
  });

  it('returns undefined when there is a terminal', () => {
    process.stdin.isTTY = true;

    expect(getMissingOptionsError({ value: z.string() }, {})).toBeUndefined();
  });

  it('returns undefined when every option is existing, optional, or has a default', () => {
    const actual = getMissingOptionsError(
      {
        existing: z.boolean(),
        optional: z.string().optional(),
        withDefault: z.string().default('abc'),
      },
      { existing: false },
    );

    expect(actual).toBeUndefined();
  });

  it('returns an error listing every missing option when several are missing', () => {
    const actual = getMissingOptionsError(
      { existing: z.string(), name: z.string(), port: z.number() },
      { existing: 'abc' },
    );

    expect(actual).toEqual(
      new Error(
        "Missing required options: --name, --port. There's no terminal to prompt for them, so pass them as flags.",
      ),
    );
  });
});
