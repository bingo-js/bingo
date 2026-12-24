import { describe, expectTypeOf, it } from 'vitest';
import { z } from 'zod';

import { createTemplate } from '../creators/createTemplate.ts';
import type { InferredObject, ProvidedOptions } from './shapes.ts';

const options = {
  length: z.string().transform((value) => value.length),
  plain: z.number(),
  typed: z.string() as z.ZodType<string>,
};

describe('ProvidedOptions', () => {
  it('uses types from before transforms, except for schemas with an unknown input', () => {
    expectTypeOf<ProvidedOptions<typeof options>>().toEqualTypeOf<{
      length?: string;
      plain?: number;
      typed?: string;
    }>();
    expectTypeOf<InferredObject<typeof options>>().toEqualTypeOf<{
      length: number;
      plain: number;
      typed: string;
    }>();
  });

  it('is used by createConfig(), while produce() receives transformed options', () => {
    const template = createTemplate({
      options,
      produce: (context) => {
        expectTypeOf(context.options.length).toEqualTypeOf<number>();
        return {};
      },
    });

    expectTypeOf(template.createConfig)
      .parameter(0)
      .extract<object>()
      .toHaveProperty('options')
      .toEqualTypeOf<Partial<ProvidedOptions<typeof options>> | undefined>();
  });
});
