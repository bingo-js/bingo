import type { z } from 'zod';

export const getSchemaDefaultValue = (schema: z.ZodType): unknown => {
  return schema.def.type === 'pipe'
    ? getSchemaDefaultValue((schema.def as z.core.$ZodPipeDef).in as z.ZodType)
    : (schema.def as Partial<z.core.$ZodDefaultDef>).defaultValue;
};
