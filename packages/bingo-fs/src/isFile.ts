import type { CreatedEntry, CreatedFileEntry } from './types.ts';

export const isFile = (entry: CreatedEntry | undefined): entry is CreatedFileEntry =>
  typeof entry === 'string' || Array.isArray(entry);
