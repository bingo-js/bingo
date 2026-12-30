import { type AnyShape, createTemplate, type InferredObject, type Template } from 'bingo';
import { assertType, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { testTemplate } from './testTemplate.ts';

describe(testTemplate, () => {
  describe('options', () => {
    const template = createTemplate({
      options: {
        value: z.string(),
      },
      produce: ({ options }) => ({
        files: {
          'value.txt': options.value,
        },
      }),
    });

    it('passes options to the block when provided via options', async () => {
      const actual = await testTemplate(template, {
        options: { value: 'abc' },
      });

      expect(actual).toEqual({
        files: { 'value.txt': 'abc' },
      });
    });
  });

  it.each([
    ['settings are not provided', undefined],
    ['settings are empty', {}],
  ])('provides empty options to produce when %s', async (_, settings) => {
    const produce = vi.fn().mockReturnValue({});

    await testTemplate(createTemplate({ produce }), settings);

    expect(produce).toHaveBeenCalledWith(expect.objectContaining({ options: {} }));
  });

  it('only requires settings for templates with required options', () => {
    const produce = () => ({});
    const none = createTemplate({ produce });
    const empty = createTemplate({ options: {}, produce });
    const optional = createTemplate({ options: { value: z.string().optional() }, produce });
    const required = createTemplate({
      options: { extra: z.string().optional(), value: z.string() },
      produce,
    });
    const defaulted = createTemplate({ options: { value: z.string().default('abc') }, produce });

    assertType(async () => {
      await testTemplate(none);
      await testTemplate(none, {});
      await testTemplate(none, { options: {} });
      await testTemplate(empty);
      await testTemplate(empty, {});
      await testTemplate(optional);
      await testTemplate(optional, {});
      await testTemplate(optional, { options: {} });
      await testTemplate(optional, { options: { value: 'abc' } });
      await testTemplate(required, { options: { value: 'abc' } });
      await testTemplate(defaulted, { options: { value: 'abc' } });

      // @ts-expect-error -- Provided options must match the template's options.
      await testTemplate(optional, { options: { value: 123 } });

      // @ts-expect-error -- Settings are required for a template with required options.
      await testTemplate(required);

      // @ts-expect-error -- Options are required for a template with required options.
      await testTemplate(required, {});

      // @ts-expect-error -- All required options must be provided.
      await testTemplate(required, { options: {} });

      // @ts-expect-error -- Settings are required because defaults aren't applied.
      await testTemplate(defaulted);

      // @ts-expect-error -- Options are required because defaults aren't applied.
      await testTemplate(defaulted, {});

      // @ts-expect-error -- Options with defaults must be provided because defaults aren't applied.
      await testTemplate(defaulted, { options: {} });
    });
  });

  it('allows generic functions to pass complete settings', () => {
    assertType(
      async <OptionsShape extends AnyShape, Refinements>(
        template: Template<OptionsShape, Refinements>,
        options: InferredObject<OptionsShape>,
      ) => await testTemplate(template, { options }),
    );
  });
});
