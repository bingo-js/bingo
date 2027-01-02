import type { z } from 'zod';

import { getSchemaInner } from '../../utils/getSchemaInner.ts';

/**
 * Whether a schema's prompt can be answered, as answers are always typed or selected text.
 */
export const canPromptForSchema = (schema: z.ZodType): boolean => {
  const { def } = getSchemaInner(schema);

  switch (def.type) {
    case 'array':
    case 'intersection':
    case 'map':
    case 'object':
    case 'record':
    case 'set':
    case 'tuple':
      return false;

    case 'union':
      return (def as z.core.$ZodUnionDef).options.every(
        (option) => (option as z.ZodType).def.type === 'literal',
      );

    default:
      return true;
  }
};
