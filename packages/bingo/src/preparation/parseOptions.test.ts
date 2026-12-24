import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { parseOptions } from './parseOptions.ts';

const toEmails = (email: string | { github: string; npm: string }) =>
  typeof email === 'string' ? { github: email, npm: email } : email;

const zEmail = z.union([z.string(), z.object({ github: z.string(), npm: z.string() })]);

describe(parseOptions, () => {
  it.each([
    ['transform', zEmail.transform(toEmails)],
    ['optional transform', zEmail.transform(toEmails).optional()],
    ['transformed optional', zEmail.optional().transform((email) => email && toEmails(email))],
    ['transform with a default', zEmail.transform(toEmails).default({ github: '', npm: '' })],
    ['transformed default', zEmail.default('').transform(toEmails)],
    ['transform with a prefault', zEmail.transform(toEmails).prefault('')],
    ['transform inside a union', z.union([z.string().transform(toEmails), z.object({})])],
    ['async transform', zEmail.transform((email) => Promise.resolve(toEmails(email)))],
  ])('transforms a value when its schema is a(n) %s', async (_, email) => {
    expect(await parseOptions({ email }, { email: 'a@b.c' })).toEqual({
      email: { github: 'a@b.c', npm: 'a@b.c' },
    });
  });

  it('leaves out options that are not provided', async () => {
    const options = {
      missing: z.string().default('abc'),
      required: z.string(),
      undefined: z.string().transform(Number),
    };

    expect(await parseOptions(options, { undefined: undefined })).toEqual({});
  });

  it('keeps values that do not have a schema', async () => {
    const provided = { directory: 'abc', value: '1' };

    expect(await parseOptions({ value: z.string().transform(Number) }, provided)).toEqual({
      directory: 'abc',
      value: 1,
    });
  });

  it('throws an error with the names of options whose values do not match their schemas', async () => {
    const act = async () =>
      await parseOptions(
        { first: z.string(), second: z.email().transform(toEmails) },
        { first: 'abc', second: 'def' },
      );

    await expect(act).rejects.toThrow(
      expect.objectContaining({ issues: [expect.objectContaining({ path: ['second'] })] }),
    );
  });
});
