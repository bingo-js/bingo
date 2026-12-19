import type { CreatedRequest } from 'bingo-requests';

import type { SystemContext } from '../types/system.ts';
import { getRequestSender } from './getRequestSender.ts';

export const applyRequestsToSystem = async (
  requests: CreatedRequest[],
  system: SystemContext,
): Promise<string[]> => {
  const suggestions = await Promise.all(
    requests.map(async (request) => {
      const sender = getRequestSender(system.fetchers, request);
      if (!sender) {
        return undefined;
      }

      const { id, send } = sender;

      system.display.item('request', id, { start: Date.now() });

      let suggestion: string | undefined;

      try {
        await send();
      } catch (error) {
        if (request.onFailSuggestion) {
          suggestion = request.onFailSuggestion;
        } else if (!request.silent) {
          system.display.item('request', id, { error });
        }
      }

      system.display.item('request', id, { end: Date.now() });

      return suggestion;
    }),
  );

  // Similar requests, such as one per label, often share the same suggestion
  return Array.from(new Set(suggestions.filter((suggestion) => suggestion !== undefined)));
};
