import path from 'node:path';
import { styleText } from 'node:util';

import * as prompts from '@clack/prompts';

import { tryCatchError } from '../../utils/tryCatch.ts';

export const tryImport = async (from: string): Promise<Error | object> => {
  const spinner = prompts.spinner();

  spinner.start(`Importing ${styleText('blue', from)}`);
  const imported = await tryCatchError(import(path.join(process.cwd(), from)) as Promise<object>);

  if (imported instanceof Error) {
    spinner.cancel(`Could not import ${styleText('blue', from)}. Does it exist?`);
  } else {
    spinner.stop(`Imported ${styleText('blue', from)}.`);
  }

  return imported;
};
