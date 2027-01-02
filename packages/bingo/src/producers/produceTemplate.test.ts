import { assertType, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../creators/createTemplate.ts';
import type { AnyShape, InferredObject } from '../types/shapes.ts';
import type { Template } from '../types/templates.ts';
import { produceTemplate } from './produceTemplate.ts';

const template = createTemplate({
  about: { name: 'Test Template' },
  options: {
    title: z.string(),
  },
  produce: ({ options }) => ({
    files: {
      'README.md': `# ${options.title}`,
    },
  }),
  setup: ({ options }) => ({
    files: {
      'README-setup.md': `# ${options.title}`,
    },
  }),
  transition: ({ options }) => ({
    files: {
      'README-transition.md': `# ${options.title}`,
    },
  }),
});

describe(produceTemplate, () => {
  it("runs the template's produce without augmentations when mode is undefined", async () => {
    const creation = await produceTemplate(template, {
      options: { title: 'Test Title' },
    });

    expect(creation).toEqual({
      files: {
        'README.md': `# Test Title`,
      },
    });
  });

  it("runs the template's produce and setup when mode is setup", async () => {
    const creation = await produceTemplate(template, {
      mode: 'setup',
      options: { title: 'Test Title' },
    });

    expect(creation).toEqual({
      files: {
        'README-setup.md': `# Test Title`,
        'README.md': `# Test Title`,
      },
    });
  });

  it("runs the template's produce and transition when mode is transition", async () => {
    const creation = await produceTemplate(template, {
      mode: 'transition',
      options: { title: 'Test Title' },
    });

    expect(creation).toEqual({
      files: {
        'README-transition.md': `# Test Title`,
        'README.md': `# Test Title`,
      },
    });
  });

  it.each([
    ['settings are not provided', undefined],
    ['settings are empty', {}],
    ['options are undefined', { options: undefined }],
  ])('provides empty options to produce when %s', async (_, settings) => {
    const produce = vi.fn().mockReturnValue({});

    await produceTemplate(createTemplate({ produce }), settings);

    expect(produce).toHaveBeenCalledWith(expect.objectContaining({ options: {} }));
  });

  it.each(['setup', 'transition'] as const)(
    'provides empty options to %s without modifying settings when options are not provided',
    async (mode) => {
      const augmenter = vi.fn().mockReturnValue({});
      const settings = { mode };

      await produceTemplate(createTemplate({ produce: () => ({}), [mode]: augmenter }), settings);

      expect(augmenter).toHaveBeenCalledWith(expect.objectContaining({ options: {} }));
      expect(settings).toEqual({ mode });
    },
  );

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
      await produceTemplate(none);
      await produceTemplate(none, {});
      await produceTemplate(none, { options: {} });
      await produceTemplate(empty);
      await produceTemplate(empty, {});
      await produceTemplate(optional);
      await produceTemplate(optional, {});
      await produceTemplate(optional, { options: {} });
      await produceTemplate(optional, { options: { value: 'abc' } });
      await produceTemplate(required, { options: { value: 'abc' } });
      await produceTemplate(defaulted, { options: { value: 'abc' } });

      // @ts-expect-error -- Provided options must match the template's options.
      await produceTemplate(optional, { options: { value: 123 } });

      // @ts-expect-error -- Settings are required for a template with required options.
      await produceTemplate(required);

      // @ts-expect-error -- Options are required for a template with required options.
      await produceTemplate(required, {});

      // @ts-expect-error -- All required options must be provided.
      await produceTemplate(required, { options: {} });

      // @ts-expect-error -- Settings are required because defaults aren't applied.
      await produceTemplate(defaulted);

      // @ts-expect-error -- Options are required because defaults aren't applied.
      await produceTemplate(defaulted, {});

      // @ts-expect-error -- Options with defaults must be provided because defaults aren't applied.
      await produceTemplate(defaulted, { options: {} });
    });
  });

  it('allows generic functions to pass complete settings', () => {
    assertType(
      async <OptionsShape extends AnyShape, Refinements>(
        template: Template<OptionsShape, Refinements>,
        options: InferredObject<OptionsShape>,
      ) => await produceTemplate(template, { options }),
    );
  });
});
