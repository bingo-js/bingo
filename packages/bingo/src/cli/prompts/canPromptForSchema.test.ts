import { describe, expect, test } from 'vitest';
import { z } from 'zod';

import { canPromptForSchema } from './canPromptForSchema.ts';

describe(canPromptForSchema, () => {
  test.each([
    ['boolean', z.boolean(), true],
    ['enum', z.enum(['a', 'b']), true],
    ['number', z.number(), true],
    ['string', z.string(), true],
    ['nullable string', z.string().nullable(), true],
    ['piped string', z.string().trim().pipe(z.string().min(2)), true],
    ['readonly string', z.string().readonly(), true],
    ['union of literals', z.union([z.literal('a'), z.literal('b')]), true],
    ['union with a non-literal', z.union([z.literal('a'), z.object({})]), false],
    ['array', z.array(z.string()), false],
    ['intersection', z.intersection(z.object({}), z.object({})), false],
    ['map', z.map(z.string(), z.string()), false],
    ['object', z.object({}), false],
    ['nullable object', z.object({}).nullable(), false],
    ['record', z.record(z.string(), z.string()), false],
    ['set', z.set(z.string()), false],
    ['tuple', z.tuple([z.string()]), false],
  ])('%s', (_, schema, expected) => {
    expect(canPromptForSchema(schema)).toBe(expected);
  });
});
