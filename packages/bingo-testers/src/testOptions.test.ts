import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { testOptions } from './testOptions.ts';

describe(testOptions, () => {
  it('returns the provided options when base.prepare is undefined', async () => {
    const options = { value: 'abc' };

    const actual = await testOptions(
      {
        options: {
          value: z.string(),
        },
      },
      { options },
    );

    expect(actual).toEqual(options);
  });

  it('returns undefined when base.prepare is undefined and no options are provided', async () => {
    expect(await testOptions({ options: { value: z.string() } })).toBeUndefined();
  });

  it('transforms provided options when base.prepare is undefined', async () => {
    const actual = await testOptions(
      { options: { value: z.string().transform((value) => value.length) } },
      { options: { value: 'abc' } },
    );

    expect(actual).toEqual({ value: 3 });
  });

  it('transforms provided options before passing them to prepare', async () => {
    const actual = await testOptions(
      {
        options: {
          email: z
            .union([z.string(), z.object({ github: z.string(), npm: z.string() })])
            .transform((email) =>
              typeof email === 'string' ? { github: email, npm: email } : email,
            ),
          funding: z.string(),
        },
        prepare: ({ options }) => ({
          email: { github: 'default', npm: 'default' },
          funding: () => options.email?.github,
        }),
      },
      { options: { email: 'a@b.c' } },
    );

    expect(actual).toEqual({
      email: { github: 'a@b.c', npm: 'a@b.c' },
      funding: 'a@b.c',
    });
  });

  it('rejects when a provided option does not match its schema', async () => {
    const act = async () =>
      await testOptions({ options: { value: z.email() } }, { options: { value: 'abc' } });

    await expect(act).rejects.toThrow('Invalid email address');
  });

  it('uses an options value from context when prepare also creates a value for it', async () => {
    const value = 'provided';
    const getValue = vi.fn().mockResolvedValueOnce('default');

    const actual = await testOptions(
      {
        options: {
          value: z.string(),
        },
        prepare: () => ({
          value: getValue,
        }),
      },
      {
        options: { value },
      },
    );

    expect(actual).toEqual({ value });
    expect(getValue).not.toHaveBeenCalled();
  });

  it('passes options to prepare when provided in context', async () => {
    const actual = await testOptions(
      {
        options: {
          first: z.string(),
          second: z.string(),
        },
        prepare: ({ options }) => ({
          second: () => Promise.resolve(String(options.first) + '!'),
        }),
      },
      {
        options: { first: 'abc' },
      },
    );

    expect(actual).toEqual({
      first: 'abc',
      second: 'abc!',
    });
  });

  it('throws an error when prepare calls log and log is not provided', async () => {
    const act = async () =>
      await testOptions({
        options: {},
        prepare: ({ log }) => {
          log('message');
          return {};
        },
      });

    await expect(act).rejects.toEqual(
      new Error(`Context property 'log' was used by prepare() but not provided.`),
    );
  });

  it('calls the provided log when prepare calls log and log is provided', async () => {
    const data = 'message';
    const log = vi.fn();

    await testOptions(
      {
        options: {},
        prepare: ({ log }) => {
          log(data);
          return {};
        },
      },
      { log },
    );

    expect(log).toHaveBeenCalledWith(data);
  });

  it('throws an error when prepare calls take and take is not provided', async () => {
    const act = async () =>
      await testOptions({
        options: {},
        prepare: ({ take }) => {
          take(vi.fn());
          return {};
        },
      });

    await expect(act).rejects.toEqual(
      new Error(`Context property 'take' was used by prepare() but not provided.`),
    );
  });

  it('calls the provided take when prepare calls take and take is provided', async () => {
    const input = vi.fn();
    const take = vi.fn();

    await testOptions(
      {
        options: {},
        prepare: ({ take }) => {
          take(input);
          return {};
        },
      },
      { take },
    );

    expect(take).toHaveBeenCalledWith(input);
  });
});
