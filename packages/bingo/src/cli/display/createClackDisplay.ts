import * as prompts from '@clack/prompts';
import { CachedFactory } from 'cached-factory';

import type { Display, DisplayItem } from '../../contexts/createDisplay.ts';

export interface ClackDisplay extends Display {
  dumpItems(): SystemItemsDump;
  /** Name of the running template's package, if not a local file. */
  from?: string | undefined;
  /** Errors that have already been shown to the user. */
  reported: WeakSet<Error>;
  spinner: ClackSpinner;
}

// TODO: suggest making a type for all these things to Clack :)
// https://github.com/bombshell-dev/clack/issues/248
export type ClackSpinner = ReturnType<typeof prompts.spinner>;

export type SystemItemsDump = Record<string, Record<string, DisplayItem>>;

export const createClackDisplay = (from?: string): ClackDisplay => {
  const spinner = prompts.spinner();
  const groups = new CachedFactory<string, CachedFactory<string, DisplayItem>>(
    () => new CachedFactory(() => ({})),
  );

  const display = {
    item: (group, id, item) => {
      Object.assign(groups.get(group).get(id), item);
    },
    log: (message) => {
      // https://github.com/bingo-js/bingo/issues/343
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      process.stdout.moveCursor?.(0, -1);
      prompts.log.step(message + '\n');
    },
  } satisfies Display;

  return {
    ...display,
    from,
    dumpItems: (): SystemItemsDump =>
      Object.fromEntries(
        Array.from(groups.entries(), ([key, factory]) => [
          key,
          Object.fromEntries(factory.entries()),
        ]),
      ),
    reported: new WeakSet(),
    spinner,
  };
};
