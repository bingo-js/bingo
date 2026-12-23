import { styleText } from 'node:util';

import * as prompts from '@clack/prompts';

import { formatError } from '../../errors/formatError.ts';
import type { SystemItemsDump } from '../display/createClackDisplay.ts';

export interface OutroErrata {
  from?: string | undefined;
  items?: SystemItemsDump;
  suggestions?: string[];
}

export const logOutro = (message: string, { from, items, suggestions }: OutroErrata = {}): void => {
  if (items) {
    for (const [group, groupItems] of Object.entries(items)) {
      for (const [id, item] of Object.entries(groupItems)) {
        if (item.error) {
          prompts.log.error(
            `The ${styleText('red', id)} ${group} failed. You should re-run it and fix its complaints.\n${formatError(item.error, { from })}`,
          );
        }
      }
    }
  }

  prompts.outro(message);

  if (!suggestions?.length) {
    return;
  }

  console.log('Be sure to:');
  console.log();

  for (const suggestion of suggestions) {
    console.log(suggestion);
  }

  console.log();
};
