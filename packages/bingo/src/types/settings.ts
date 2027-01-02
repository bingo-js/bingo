import type { AnyShape, InferredObject } from './shapes.ts';

/**
 * Trailing settings argument for a function that takes in a template.
 * The settings, and the `options` inside them, are only required if the template has required options.
 *
 * The first union member doesn't depend on whether options are required.
 * That allows generic functions to pass complete settings without a type assertion.
 * @template OptionsShape Schemas of options the template takes in.
 * @template Settings Full settings for the function, including `options`.
 */
export type TemplateSettingsArgs<
  OptionsShape extends AnyShape,
  Settings extends { options: InferredObject<OptionsShape> },
> =
  | [settings: Settings]
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  | ({} extends InferredObject<OptionsShape>
      ? [settings?: Omit<Settings, 'options'> & Partial<Pick<Settings, 'options'>>]
      : never);
