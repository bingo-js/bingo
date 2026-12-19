import type { Template } from '../types/templates.ts';

export const isTemplate = (value: unknown): value is Template =>
  !!value &&
  typeof value === 'object' &&
  'options' in value &&
  !!value.options &&
  typeof value.options === 'object' &&
  'produce' in value &&
  typeof value.produce === 'function';
