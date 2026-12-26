import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { parseOptions } from './parseOptions.ts';

describe(parseOptions, () => {
  it('runs provided values through async transforms', async () => {
    const length = z.string().transform((value) => Promise.resolve(value.length));

    expect(await parseOptions({ length }, { length: 'abc' })).toEqual({ length: 3 });
  });

  it('does not add options that are not provided', async () => {
    const options = { missing: z.string().default('abc'), required: z.string() };

    expect(await parseOptions(options, { required: undefined })).toEqual({});
  });

  it('keeps the directory when its schema does not allow it', async () => {
    expect(await parseOptions({ directory: z.string().min(2) }, { directory: '.' })).toEqual({
      directory: '.',
    });
  });

  it('throws an error with the names of options whose values do not match their schemas', async () => {
    const act = async () =>
      await parseOptions({ first: z.string(), second: z.email() }, { first: 'abc', second: 'def' });

    await expect(act).rejects.toThrow(
      expect.objectContaining({ issues: [expect.objectContaining({ path: ['second'] })] }),
    );
  });
});
