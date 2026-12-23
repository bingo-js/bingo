import type { CreatedFetchRequest } from 'bingo-requests';
import { withoutUndefinedProperties } from 'without-undefined-properties';

export const mergeFetchRequests = (
  allExisting: CreatedFetchRequest[] | undefined,
  added: CreatedFetchRequest,
): CreatedFetchRequest[] => {
  if (!allExisting) {
    return [added];
  }

  for (let i = 0; i < allExisting.length; i++) {
    const existing = allExisting[i];
    if (existing.id !== added.id || existing.url !== added.url) {
      continue;
    }

    const merged: typeof existing = withoutUndefinedProperties({
      ...existing,
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- Empty strings should be overridden
      onFailSuggestion: added.onFailSuggestion || existing.onFailSuggestion,
      init: added.init || existing.init ? Object.assign({}, existing.init, added.init) : undefined,
      silent: existing.silent && added.silent ? true : undefined,
    });

    allExisting[i] = merged;

    return allExisting;
  }

  return [...allExisting, added];
};
