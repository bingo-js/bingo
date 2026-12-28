import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { tryImportConfig } from './tryImportConfig.ts';

const validConfigContents = `
  import { createTemplate } from ${JSON.stringify(new URL('../creators/createTemplate.ts', import.meta.url).href)};
  export default createTemplate({ produce: () => ({}) }).createConfig({
    refinements: { abc: 123 },
  });
`;

describe(tryImportConfig, () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(path.join(os.tmpdir(), 'bingo-config-'));
  });

  afterEach(async () => {
    await rm(directory, { force: true, recursive: true });
  });

  it('returns the config when the file exports one', async () => {
    const configFile = path.join(directory, 'valid.config.mjs');
    await writeFile(configFile, validConfigContents);

    const actual = await tryImportConfig(configFile);

    expect(actual).toMatchObject({ refinements: { abc: 123 } });
  });

  // Vitest's module loader accepts Windows paths that Node.js rejects, so this runs Node.js itself.
  it('returns the config in Node.js when the path has characters that are special in URLs', async () => {
    const configFile = path.join(directory, 'with space #1.config.mjs');
    await writeFile(configFile, validConfigContents);

    const { stdout } = await promisify(execFile)(process.execPath, [
      '--input-type=module',
      '--eval',
      `
        import { tryImportConfig } from ${JSON.stringify(new URL('tryImportConfig.ts', import.meta.url).href)};
        const config = await tryImportConfig(${JSON.stringify(configFile)});
        if (config instanceof Error) throw config;
        console.log(JSON.stringify(config.refinements));
      `,
    ]);

    expect(JSON.parse(stdout)).toEqual({ abc: 123 });
  });

  it('returns an error naming the file when the file throws an error', async () => {
    const configFile = path.join(directory, 'throws.config.mjs');
    await writeFile(configFile, 'throw new Error("Oh no!");');

    const actual = await tryImportConfig(configFile);

    expect(actual).toEqual(
      new Error(`Could not import ${configFile}: Oh no!`, { cause: new Error('Oh no!') }),
    );
  });

  it('returns an error when the file does not export a config', async () => {
    const configFile = path.join(directory, 'invalid.config.mjs');
    await writeFile(configFile, 'export default {};');

    const actual = await tryImportConfig(configFile);

    expect(actual).toEqual(
      new Error(`The default export of ${configFile} should be a config from createConfig().`),
    );
  });
});
