import type { CreatedOctokitRequest } from 'bingo-requests';
import { withoutUndefinedProperties } from 'without-undefined-properties';

export const mergeOctokitRequests = (
  allExisting: CreatedOctokitRequest[] | undefined,
  added: CreatedOctokitRequest,
): CreatedOctokitRequest[] => {
  if (!allExisting) {
    return [added];
  }

  for (let i = 0; i < allExisting.length; i++) {
    const existing = allExisting[i];
    if (added.endpoint !== existing.endpoint || added.id !== existing.id) {
      continue;
    }

    const merged: typeof existing = withoutUndefinedProperties({
      ...existing,
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- Empty strings should be overridden
      onFailSuggestion: added.onFailSuggestion || existing.onFailSuggestion,
      parameters: Object.assign({}, existing.parameters, added.parameters),
      silent: existing.silent && added.silent ? true : undefined,
    });

    allExisting[i] = merged;

    return allExisting;
  }

  return [...allExisting, added];
};
