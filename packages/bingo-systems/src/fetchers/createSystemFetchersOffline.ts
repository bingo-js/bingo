import { createSystemFetchers } from './createSystemFetchers.ts';
import type { SystemFetchers } from './types.ts';

export const createSystemFetchersOffline = (): SystemFetchers =>
  createSystemFetchers({
    fetch: () =>
      Promise.reject(new Error('Offline specified. This request should be caught by its Input.')),
  });
