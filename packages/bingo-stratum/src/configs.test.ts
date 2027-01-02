import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { runTemplateCli } from 'bingo';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createBase } from './creators/createBase.ts';

const packageData = { name: 'create-example', version: '1.2.3' };

// Each call creates separate objects, the same as importing from a separate install would.
const createInstall = () => {
  const base = createBase({ options: {} });

  const blockExcluded = base.createBlock({
    about: { name: 'Excluded' },
    produce: () => ({ files: { 'excluded.txt': 'excluded' } }),
  });

  const blockKept = base.createBlock({
    about: { name: 'Kept' },
    produce: () => ({ files: { 'kept.txt': 'kept' } }),
  });

  const template = base.createStratumTemplate({
    about: { name: 'Create Example' },
    presets: [
      base.createPreset({
        about: { name: 'Everything' },
        blocks: [blockExcluded, blockKept],
      }),
    ],
  });

  return { blockExcluded, template };
};

const globals = globalThis as { bingoStratumTestConfig?: unknown };

describe('configs', () => {
  let directory: string;

  beforeEach(async () => {
    directory = await fs.mkdtemp(path.join(os.tmpdir(), 'bingo-stratum-configs-'));
    vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  });

  afterEach(async () => {
    delete globals.bingoStratumTestConfig;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    await fs.rm(directory, { force: true, recursive: true });
  });

  it('applies Block refinements when the config file uses a separate install of the same version', async () => {
    const installed = createInstall();
    const running = createInstall();

    globals.bingoStratumTestConfig = installed.template.createConfig({
      refinements: { blocks: { exclude: [installed.blockExcluded] } },
    });

    const installedDirectory = path.join(directory, 'node_modules', packageData.name);
    await fs.mkdir(installedDirectory, { recursive: true });
    await fs.writeFile(path.join(installedDirectory, 'package.json'), JSON.stringify(packageData));
    await fs.writeFile(
      path.join(directory, 'create-example.config.mjs'),
      'export default globalThis.bingoStratumTestConfig;',
    );

    const argv = process.argv;
    process.argv = [
      'node',
      'create-example',
      '--directory',
      directory,
      '--offline',
      '--preset',
      'everything',
      '--skip-requests',
      '--skip-scripts',
    ];

    try {
      const status = await runTemplateCli(running.template, packageData);

      expect(status).toBe(0);
    } finally {
      process.argv = argv;
    }

    const files = await fs.readdir(directory);

    expect(files).toContain('kept.txt');
    expect(files).not.toContain('excluded.txt');
  }, 30_000);
});
