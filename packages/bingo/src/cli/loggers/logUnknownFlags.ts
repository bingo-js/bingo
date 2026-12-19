import { styleText } from 'node:util';

import * as prompts from '@clack/prompts';

import type { UnknownFlag } from '../parsers/getUnknownFlags.ts';

export const logUnknownFlags = (unknownFlags: UnknownFlag[]): void => {
  prompts.log.error(
    unknownFlags
      .map(({ flag, suggestion }) =>
        [
          `Unknown CLI flag: ${styleText('red', formatFlagAsWritten(flag))}`,
          ...(suggestion ? [`  Did you mean ${styleText('green', `--${suggestion}`)}?`] : []),
        ].join('\n'),
      )
      .join('\n'),
  );
};

const formatFlagAsWritten = (flag: string) => (flag.length === 1 ? `-${flag}` : `--${flag}`);
