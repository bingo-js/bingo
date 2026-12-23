import type { CreatedScript } from '../types/creations.ts';
import type { SystemContext } from '../types/system.ts';
import { groupBy } from '../utils/groupBy.ts';

export const scriptStatus = {
  success: 0,
  error: 1,
} as const;
export type ScriptStatus = (typeof scriptStatus)[ScriptStatusType];
export type ScriptStatusType = 'error' | 'success';

export interface ScriptRunResult {
  suggestion?: string;
  status: ScriptStatus;
}

export const applyScriptsToSystem = async (
  scripts: CreatedScript[],
  system: Pick<SystemContext, 'display' | 'runner'>,
): Promise<ScriptRunResult[]> => {
  const scriptsByPhase = groupBy(
    scripts.filter((script) => typeof script === 'object'),
    (script) => script.phase ?? Infinity,
  );
  const commandsStandalone = scripts.filter((script) => typeof script === 'string');
  const results: ScriptRunResult[] = [];

  const phaseKeys = Object.keys(scriptsByPhase)
    .map(Number)
    .toSorted((a, b) => a - b);

  const runCommand = async (command: string, hideError?: boolean): Promise<ScriptStatus> => {
    system.display.item('script', command, { start: Date.now() });
    const result = await system.runner(command);
    system.display.item('script', command, { end: Date.now() });

    const failed = result instanceof Error;

    if (failed && !hideError) {
      const output = [result.shortMessage, result.stderr, result.stdout]
        .filter((part) => !!part)
        .join('\n\n');

      system.display.item('script', command, { error: output || result });
    }

    return failed ? scriptStatus.error : scriptStatus.success;
  };

  const commandsStandaloneTask = Promise.all(
    commandsStandalone.map(async (command) => {
      const status = await runCommand(command);
      return { status };
    }),
  );

  for (const phase of phaseKeys) {
    const phaseResults: ScriptRunResult[] = await Promise.all(
      scriptsByPhase[phase].map(async (script) => {
        let failed = false;

        for (const command of script.commands) {
          const status = await runCommand(command, !!script.silent || !!script.onFailSuggestion);
          failed = status === scriptStatus.error || failed;
        }

        return failed
          ? { status: scriptStatus.error, suggestion: script.onFailSuggestion }
          : { status: scriptStatus.success };
      }),
    );

    results.push(...phaseResults);
  }

  const standaloneScriptResults = await commandsStandaloneTask;

  return [...results, ...standaloneScriptResults];
};
