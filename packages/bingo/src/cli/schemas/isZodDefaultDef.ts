import type { z } from 'zod';

export const isZodDefaultDef = (def: z.core.$ZodTypeDef): def is z.core.$ZodDefaultDef =>
  def.type === 'default';
