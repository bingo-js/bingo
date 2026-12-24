import { withoutUndefinedProperties } from 'without-undefined-properties';
import { z } from 'zod';

import type { AnyShape, InferredObject } from '../types/shapes.ts';
import type { OptionError } from './optionErrors.ts';

export const fillDefaultOptions = async <OptionsShape extends AnyShape>(
  shape: OptionsShape,
  values: Partial<InferredObject<OptionsShape>>,
): Promise<{ missing: OptionError[]; options: InferredObject<OptionsShape> }> => {
  const known = withoutUndefinedProperties(values);

  // Known values are already what their schemas would output, so they can't be parsed again.
  const shapeToFill = Object.fromEntries(
    Object.entries(shape).map(([option, schema]) => [option, option in known ? z.any() : schema]),
  );
  const { data, error } = await z.object(shapeToFill).safeParseAsync(known);

  return {
    missing: (error?.issues ?? []).map(({ path }) => ({
      message: `Missing required option: --${String(path[0])}.`,
      option: String(path[0]),
    })),
    options: data as InferredObject<OptionsShape>,
  };
};
