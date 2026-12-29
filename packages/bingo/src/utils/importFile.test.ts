import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { importFile } from './importFile.ts';

describe(importFile, () => {
  // Vitest's module loader accepts Windows paths that Node.js rejects, so this runs Node.js itself.
  it('imports a file in Node.js when its path has characters that are special in URLs', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'bingo import #'));
    const filePath = path.join(directory, 'file.mjs');
    const script = `
      import { importFile } from '${new URL('importFile.ts', import.meta.url).href}';
      console.log((await importFile(process.argv[1])).default);
    `;

    try {
      await writeFile(filePath, 'export default "imported";');

      const actual = execFileSync(
        process.execPath,
        ['--input-type=module', '--eval', script, filePath],
        { encoding: 'utf8' },
      );

      expect(actual.trim()).toBe('imported');
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });
});
