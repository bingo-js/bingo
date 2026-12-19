import type { CreatedEntry } from './types.ts';

export const isFile = (entry: CreatedEntry | undefined): entry is CreatedEntry =>
  typeof entry === 'string' || Array.isArray(entry);
