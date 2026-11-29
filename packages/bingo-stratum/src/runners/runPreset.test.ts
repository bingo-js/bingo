import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createBase } from '../creators/createBase.ts';
import { runPreset } from './runPreset.ts';

const mockCreateSystemContextWithAuth = vi.fn();
const mockRunCreation = vi.fn();

vi.mock('bingo', () => ({
  get createSystemContextWithAuth() {
    return mockCreateSystemContextWithAuth;
  },
  get runCreation() {
    return mockRunCreation;
  },
}));

const mockProducePreset = vi.fn();

vi.mock('../producers/producePreset.ts', () => ({
  get producePreset() {
    return mockProducePreset;
  },
}));

const base = createBase({
  options: {
    title: z.string(),
  },
});

const preset = base.createPreset({
  about: { name: 'Test Preset' },
  blocks: [],
});

const mockSystem = {
  directory: '.',
  fs: {},
};

const mockCreation = {
  extensions: [],
  files: {
    'README.md': '# Test',
  },
  requests: [],
  scripts: [],
  suggestions: ['Existing suggestion'],
};

describe(runPreset, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateSystemContextWithAuth.mockResolvedValue(mockSystem);
    mockProducePreset.mockReturnValue(mockCreation);
    mockRunCreation.mockResolvedValue({ newSuggestions: [] });
  });

  it('uses the default directory and passes settings to system creation', async () => {
    const settings = {
      offline: true,
      options: { title: 'abc' },
    };

    await runPreset(preset, settings);

    expect(mockCreateSystemContextWithAuth).toHaveBeenCalledWith({
      directory: '.',
      ...settings,
    });
  });

  it('uses a provided directory for system creation', async () => {
    await runPreset(preset, {
      directory: 'example-directory',
      options: { title: 'abc' },
    });

    expect(mockCreateSystemContextWithAuth).toHaveBeenCalledWith({
      directory: 'example-directory',
      options: { title: 'abc' },
    });
  });

  it('passes the preset and settings to producePreset', async () => {
    const settings = {
      files: {},
      mode: 'setup' as const,
      offline: false,
      options: { title: 'abc' },
      refinements: {
        blocks: {
          add: [],
          exclude: [],
        },
      },
    };

    await runPreset(preset, settings);

    expect(mockProducePreset).toHaveBeenCalledWith(preset, settings);
  });

  it('passes offline and skips settings to runCreation', async () => {
    const system = { directory: 'example-directory', fs: {} };
    mockCreateSystemContextWithAuth.mockResolvedValueOnce(system);

    await runPreset(preset, {
      directory: 'example-directory',
      offline: true,
      options: { title: 'abc' },
      skips: {
        files: true,
        requests: true,
        scripts: true,
      },
    });

    expect(mockRunCreation).toHaveBeenCalledWith(mockCreation, {
      offline: true,
      skips: {
        files: true,
        requests: true,
        scripts: true,
      },
      system,
    });
  });

  it('passes an empty skips object when skips are omitted', async () => {
    await runPreset(preset, {
      options: { title: 'abc' },
    });

    expect(mockRunCreation).toHaveBeenCalledWith(mockCreation, {
      offline: undefined,
      skips: {},
      system: mockSystem,
    });
  });

  it('adds script suggestions to the produced creation without mutating it', async () => {
    mockRunCreation.mockResolvedValueOnce({
      newSuggestions: ['Script suggestion', 'Second suggestion'],
    });

    await expect(
      runPreset(preset, {
        options: { title: 'abc' },
      }),
    ).resolves.toEqual({
      ...mockCreation,
      suggestions: ['Existing suggestion', 'Script suggestion', 'Second suggestion'],
    });

    expect(mockCreation.suggestions).toEqual(['Existing suggestion']);
  });

  it('preserves the created suggestions when runCreation adds none', async () => {
    await expect(
      runPreset(preset, {
        options: { title: 'abc' },
      }),
    ).resolves.toEqual(mockCreation);
  });

  it('returns all produced creation fields', async () => {
    const creation = {
      extensions: [{ block: {}, props: { enabled: true } }],
      files: {
        'src/index.ts': 'export {};',
      },
      requests: [{ type: 'fetch' as const, url: '/api' }],
      scripts: ['pnpm test'],
      suggestions: [],
    };
    mockProducePreset.mockReturnValueOnce(creation);

    await expect(
      runPreset(preset, {
        options: { title: 'abc' },
      }),
    ).resolves.toEqual(creation);
  });

  it('propagates system creation failures', async () => {
    const error = new Error('Could not create system');
    mockCreateSystemContextWithAuth.mockRejectedValueOnce(error);

    await expect(
      runPreset(preset, {
        options: { title: 'abc' },
      }),
    ).rejects.toBe(error);

    expect(mockProducePreset).not.toHaveBeenCalled();
    expect(mockRunCreation).not.toHaveBeenCalled();
  });

  it('propagates preset production failures', async () => {
    const error = new Error('Could not produce preset');
    mockProducePreset.mockImplementationOnce(() => {
      throw error;
    });

    await expect(
      runPreset(preset, {
        options: { title: 'abc' },
      }),
    ).rejects.toBe(error);

    expect(mockRunCreation).not.toHaveBeenCalled();
  });

  it('propagates creation application failures', async () => {
    const error = new Error('Could not apply creation');
    mockRunCreation.mockRejectedValueOnce(error);

    await expect(
      runPreset(preset, {
        options: { title: 'abc' },
      }),
    ).rejects.toBe(error);
  });
});
