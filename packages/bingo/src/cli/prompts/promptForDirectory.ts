import * as fs from 'node:fs/promises';

import * as prompts from '@clack/prompts';
import slugify from 'slugify';

import type { AnyShape } from '../../types/shapes.ts';
import type { Template } from '../../types/templates.ts';
import { validateNewDirectory } from './validators.ts';

export interface PromptForDirectorySettings<OptionsShape extends AnyShape, Refinements> {
  requestedDirectory?: string;
  requestedRepository?: string;
  template: Template<OptionsShape, Refinements>;
}

export const promptForDirectory = async <OptionsShape extends AnyShape, Refinements>({
  requestedRepository,
  requestedDirectory = requestedRepository,
  template,
}: PromptForDirectorySettings<OptionsShape, Refinements>): Promise<Error | string | undefined> => {
  if (requestedDirectory) {
    const complaint = validateNewDirectory(requestedDirectory);
    if (complaint) {
      const message = `Can't set up in '${requestedDirectory}'. ${complaint}`;
      if (!process.stdin.isTTY) {
        return new Error(`${message} Pass a different --directory.`);
      }

      prompts.log.warn(message);
    } else {
      await fs.mkdir(requestedDirectory, { recursive: true });
      return requestedDirectory;
    }
  }

  const directory = await prompts.text({
    initialValue: template.about?.name && createDefaultDirectory(template.about.name),
    message: 'What will the directory and name of the repository be? (--directory)',
    validate: validateNewDirectory,
  });

  if (prompts.isCancel(directory)) {
    return undefined;
  } else {
    await fs.mkdir(directory, { recursive: true });
  }

  return directory;
};

const createDefaultDirectory = (name: string) => {
  const [, scope = '', base = name] = /^@([^/]+)\/(.*)$/.exec(name) ?? [];
  const words = [scope, base.replace(/^create(?:[^a-z]+|$)/i, '')].filter(Boolean).join('-');

  return `my-${slugify(words, { lower: true })}`;
};
