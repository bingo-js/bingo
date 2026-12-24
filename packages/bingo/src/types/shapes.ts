import type { z } from 'zod';

/**
 * Any object containing Zod schemas that are optional.
 * In other words, allows providing an empty object {} value.
 */
export type AnyOptionalShape = Record<string, z.ZodDefault<z.ZodType> | z.ZodOptional<z.ZodType>>;

/**
 * Any object containing Zod schemas as values.
 */
export type AnyShape = Record<string, z.ZodType>;

/**
 * Given an object containing Zod schemas, produces the equivalent runtime type.
 * @example
 * ```ts
 * InferredObject<{ value: z.ZodNumber }>
 * ```
 * is the same as:
 * ```ts
 * { value: number }
 * ```
 */
export type InferredObject<OptionsShape extends AnyShape | undefined> =
  OptionsShape extends AnyShape
    ? keyof OptionsShape extends never
      ? object
      : z.infer<z.ZodObject<OptionsShape>>
    : undefined;

/**
 * Given an object containing Zod schemas, produces the values users may provide for it.
 * These differ from {@link InferredObject} for any schemas with transforms.
 * @example
 * ```ts
 * ProvidedOptions<{ value: z.ZodPipe<z.ZodString, z.ZodTransform<number, string>> }>
 * ```
 * is the same as:
 * ```ts
 * { value?: string }
 * ```
 */
export type ProvidedOptions<OptionsShape extends AnyShape> = {
  [Key in keyof OptionsShape]?: ProvidedOption<OptionsShape[Key]>;
};

// Schemas typed as z.ZodType<Output> have an unknown input, which wouldn't be type-safe.
type ProvidedOption<Schema extends z.ZodType> =
  unknown extends z.input<Schema> ? z.output<Schema> : z.input<Schema>;
