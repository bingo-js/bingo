import type { TemplateConfig } from '../types/configs.ts';
import type { AnyShape } from '../types/shapes.ts';
import { isTemplate } from './isTemplate.ts';

export const isTemplateConfig = (value: unknown): value is TemplateConfig<AnyShape, unknown> =>
  !!value && typeof value === 'object' && 'template' in value && isTemplate(value.template);
