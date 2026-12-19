import { styleText } from 'node:util';

import * as prompts from '@clack/prompts';

import { formatError } from '../../errors/formatError.ts';
import { packageData } from '../../packageData.ts';
import { tryCatchError } from '../../utils/tryCatch.ts';
import { logOutro } from '../loggers/logOutro.ts';
import { cliMessages } from '../messages.ts';
import { type CliStatus, cliStatuses } from '../status.ts';
import type { ModeResults } from '../types.ts';
import { type ClackDisplay, createClackDisplay } from './createClackDisplay.ts';

export interface DisplayPackageData {
  name: string;
  version: string;
}

export const runInsideClackDisplay = async (
  { name, version }: DisplayPackageData,
  runner: (display: ClackDisplay) => Promise<CliStatus | ModeResults>,
): Promise<CliStatus> => {
  const display = createClackDisplay(name === packageData.name ? undefined : name);

  prompts.intro(
    [
      styleText('blueBright', `✨ `),
      styleText(['bgGreenBright', 'black'], name),
      styleText('blue', `@${version}`),
      styleText('blueBright', ` ✨`),
    ].join(''),
  );

  const ran = await tryCatchError(runner(display));
  const results: CliStatus | ModeResults =
    ran instanceof Error ? { error: ran, status: cliStatuses.error } : ran;

  if (typeof results === 'number') {
    return results;
  }

  if (
    results.status === cliStatuses.error &&
    results.error &&
    !display.reported.has(results.error)
  ) {
    prompts.log.error(formatError(results.error, { from: display.from }));
  }

  logOutro(results.outro ?? styleText('yellow', `Operation cancelled. ${cliMessages.exiting}`), {
    from: display.from,
    items: display.dumpItems(),
    suggestions: results.suggestions,
  });

  return results.status;
};
