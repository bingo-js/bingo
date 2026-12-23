import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { tryImportConfig } from './tryImportConfig.ts';

describe(tryImportConfig, () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(path.join(os.tmpdir(), 'bingo-config-'));
  });

  afterEach(async () => {
    await rm(directory, { force: true, recursive: true });
  });

  it('returns an error naming the file when the file throws an error', async () => {
    const filePath = path.join(directory, 'throws.config.mjs');
    const configFile = pathToFileURL(filePath).href;
    await writeFile(filePath, 'throw new Error("Oh no!");');

    const actual = await tryImportConfig(configFile);

    expect(actual).toEqual(
      new Error(`Could not import ${configFile}: Oh no!`, { cause: new Error('Oh no!') }),
    );
  });

  it('returns an error when the file does not export a config', async () => {
    const filePath = path.join(directory, 'invalid.config.mjs');
    const configFile = pathToFileURL(filePath).href;
    await writeFile(filePath, 'export default {};');

    const actual = await tryImportConfig(configFile);

    expect(actual).toEqual(
      new Error(`The default export of ${configFile} should be a config from createConfig().`),
    );
  });
});
