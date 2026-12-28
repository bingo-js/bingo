import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { tryImport } from './tryImport.ts';

const mockSpinner = {
  cancel: vi.fn(),
  clear: vi.fn(),
  error: vi.fn(),
  isCancelled: false,
  message: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
};
vi.mock('@clack/prompts', () => ({
  spinner: () => mockSpinner,
}));

describe(tryImport, () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(path.join(os.tmpdir(), 'bingo-import-'));
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(directory, { force: true, recursive: true });
  });

  it('returns the error when the file throws an error', async () => {
    await writeFile(path.join(directory, 'throws.mjs'), 'throw new Error("Oh no!");');

    const actual = await tryImport('./throws.mjs');

    expect(actual).toEqual(new Error('Oh no!'));
    expect(mockSpinner.start).toHaveBeenCalledTimes(1);
    expect(mockSpinner.cancel).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('./throws.mjs'),
    );
    expect(mockSpinner.stop).not.toHaveBeenCalled();
  });

  it('returns the module when the file can be imported', async () => {
    await writeFile(path.join(directory, 'template.mjs'), 'export default { abc: 123 };');

    const actual = await tryImport('./template.mjs');

    expect(actual).toMatchObject({ default: { abc: 123 } });
    expect(mockSpinner.start).toHaveBeenCalledTimes(1);
    expect(mockSpinner.cancel).not.toHaveBeenCalled();
    expect(mockSpinner.stop).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('./template.mjs'),
    );
  });

  // Vitest's module loader accepts Windows paths that Node.js rejects, so this runs Node.js itself.
  it('returns the module in Node.js when the path has characters that are special in URLs', async () => {
    await writeFile(
      path.join(directory, 'with space #1.mjs'),
      'export default "imported template";',
    );

    const { stdout } = await promisify(execFile)(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `
          import { tryImport } from ${JSON.stringify(new URL('tryImport.ts', import.meta.url).href)};
          const imported = await tryImport('./with space #1.mjs');
          if (imported instanceof Error) throw imported;
          console.log(imported.default);
        `,
      ],
      { cwd: directory },
    );

    expect(stdout).toContain('imported template');
  });
});
