import { z } from 'zod';

import type { AnyShape, InferredObject } from '../types/shapes.ts';
import type { OptionError } from './optionErrors.ts';

export const fillDefaultOptions = async <OptionsShape extends AnyShape>(
  shape: OptionsShape,
  values: Record<string, unknown>,
): Promise<{ missing: OptionError[]; options: InferredObject<OptionsShape> }> => {
  // Known values are already what their schemas would output, so they can't be parsed again.
  const shapeToFill = Object.fromEntries(
    Object.entries(shape).map(([option, schema]) => [
      option,
      values[option] === undefined ? schema : z.any(),
    ]),
  );
  const { data, error } = await z.object(shapeToFill).safeParseAsync(values);

  return {
    missing: (error?.issues ?? []).map(({ path }) => ({
      message: `Missing required option: --${String(path[0])}.`,
      option: String(path[0]),
    })),
    options: data as InferredObject<OptionsShape>,
  };
};
