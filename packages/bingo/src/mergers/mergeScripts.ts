import hashObject from 'hash-object';

import type { CreatedScript, CreatedScriptWithOptions } from '../types/creations.ts';

export const mergeScripts = (first: CreatedScript[], second: CreatedScript[]): CreatedScript[] => {
  const commandsByPhase = new Map<number | undefined, string[][]>();
  const commandsWithoutPhase: string[] = [];
  const nonSilentPhaseScripts = new Set<string>();
  const phaseScripts: CreatedScriptWithOptions[] = [];

  for (const command of [...first, ...second]) {
    if (typeof command === 'string') {
      commandsWithoutPhase.push(command);
      continue;
    }

    phaseScripts.push(command);

    if (!command.silent) {
      nonSilentPhaseScripts.add(makeSilenceHash(command));
    }

    const byPhase = commandsByPhase.get(command.phase);
    if (!byPhase) {
      commandsByPhase.set(command.phase, [command.commands.slice()]);
      continue;
    }

    for (const existing of byPhase) {
      if (existing.length <= command.commands.length) {
        if (firstHasSameStart(existing, command.commands)) {
          existing.push(...command.commands.slice(existing.length));
        } else {
          byPhase.push(command.commands.slice());
        }
      } else if (!firstHasSameStart(command.commands, existing)) {
        byPhase.push(command.commands.slice());
      }
    }
  }

  const seenPhaseCommands = new Set<string>();

  return [
    ...Array.from(commandsByPhase).flatMap(([phase, phaseCommands]) =>
      phaseCommands
        .map((commands) => {
          const onFailSuggestion = phaseScripts.findLast(
            (script) =>
              script.phase === phase &&
              script.onFailSuggestion !== undefined &&
              firstHasSameStart(script.commands, commands),
          )?.onFailSuggestion;

          return {
            commands,
            phase,
            ...(onFailSuggestion !== undefined
              ? { onFailSuggestion }
              : !nonSilentPhaseScripts.has(makeSilenceHash({ commands, phase })) && {
                  silent: true,
                }),
          };
        })
        .filter((phaseCommand) => {
          const hash = hashObject(phaseCommand);
          if (seenPhaseCommands.has(hash)) {
            return false;
          }

          seenPhaseCommands.add(hash);
          return true;
        }),
    ),
    ...new Set(commandsWithoutPhase),
  ];
};

const firstHasSameStart = (first: string[], second: string[]) =>
  first.every((entry, i) => entry === second[i]);

const makeSilenceHash = (command: CreatedScriptWithOptions) =>
  hashObject([command.phase, command.commands]);
