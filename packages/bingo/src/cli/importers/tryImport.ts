import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { styleText } from 'node:util';

import * as prompts from '@clack/prompts';

import { tryCatchError } from '../../utils/tryCatch.ts';

export const tryImport = async (from: string): Promise<Error | object> => {
  const spinner = prompts.spinner();

  spinner.start(`Importing ${styleText('blue', from)}`);
  // Windows absolute paths, such as C:\..., can only be imported as file URLs.
  const imported = await tryCatchError(
    import(pathToFileURL(path.join(process.cwd(), from)).href) as Promise<object>,
  );

  if (imported instanceof Error) {
    spinner.cancel(`Could not import ${styleText('blue', from)}.`);
  } else {
    spinner.stop(`Imported ${styleText('blue', from)}.`);
  }

  return imported;
};
