import type { Creation } from '../types/creations.ts';
import type { RequestedSkips } from '../types/skips.ts';
import type { SystemContext } from '../types/system.ts';
import { applyFilesToSystem } from './applyFilesToSystem.ts';
import { applyRequestsToSystem } from './applyRequestsToSystem.ts';
import { applyScriptsToSystem, scriptStatus } from './applyScriptsToSystem.ts';

export interface ApplyCreationSettings {
  offline?: boolean;
  skips?: RequestedSkips;
  system: SystemContext;
}

export interface ApplyCreationResult {
  newSuggestions: Creation['suggestions'];
}

export const runCreation = async (
  creation: Partial<Creation>,
  { offline, skips = {}, system }: ApplyCreationSettings,
): Promise<ApplyCreationResult> => {
  if (creation.files && !skips.files) {
    await applyFilesToSystem(creation.files, system.fs, system.directory);
  }

  const scriptsTask =
    creation.scripts && !skips.scripts
      ? applyScriptsToSystem(creation.scripts, system)
      : Promise.resolve([]);
  const requestsTask =
    !offline && creation.requests && !skips.requests
      ? applyRequestsToSystem(creation.requests, system)
      : Promise.resolve([]);

  const [scriptResults, requestSuggestions] = await Promise.all([scriptsTask, requestsTask]);
  const scriptSuggestions = scriptResults.flatMap(({ status, suggestion }) =>
    status === scriptStatus.error && suggestion !== undefined ? [suggestion] : [],
  );

  return { newSuggestions: [...scriptSuggestions, ...requestSuggestions] };
};
