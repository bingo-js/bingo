import { styleText } from 'node:util';

import { allPropertiesLazy } from 'all-properties-lazy';
import { produceTemplate, runTemplate, runTemplateCli } from 'bingo';
import { assertType, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createBase } from './createBase.ts';

const mockInferExistingBlocks = vi.fn();

vi.mock('./inferExistingBlocks.js', () => ({
  get inferExistingBlocks() {
    return mockInferExistingBlocks;
  },
}));

const base = createBase({
  options: { name: z.string() },
});

const preset = base.createPreset({
  about: { name: 'Example' },
  blocks: [],
});

const mockLog = vi.fn();

const mockOptions = { name: 'Test Name' };

describe('createStratumTemplate', () => {
  it('can be passed to APIs taking in a generic Template', async () => {
    const template = base.createStratumTemplate({
      presets: [
        base.createPreset({
          about: { name: 'Example' },
          blocks: [
            base.createBlock({
              produce: () => ({ files: { 'example.txt': 'example' } }),
            }),
          ],
        }),
      ],
    });

    const actual = await produceTemplate(template, {
      options: { ...mockOptions, preset: 'example' },
    });

    expect(actual).toEqual({ files: { 'example.txt': 'example' } });
  });

  it('converts preset names in configs to the format used by the preset option', () => {
    const template = base.createStratumTemplate({
      presets: [base.createPreset({ about: { name: 'Common Stuff' }, blocks: [] })],
    });

    expect(template.createConfig({ options: { name: 'abc', preset: 'Common Stuff' } })).toEqual({
      options: { name: 'abc', preset: 'common-stuff' },
      template,
    });
    expect(template.createConfig({ options: { name: 'abc' } })).toEqual({
      options: { name: 'abc' },
      template,
    });
    expect(template.createConfig()).toEqual({ template });
  });

  it('requires a preset option when passed to template APIs', () => {
    const baseWithoutOptions = createBase({ options: {} });
    const template = baseWithoutOptions.createStratumTemplate({
      presets: [baseWithoutOptions.createPreset({ about: { name: 'Example' }, blocks: [] })],
    });

    assertType(async () => {
      await produceTemplate(template, { options: { preset: 'example' } });
      await runTemplate(template, { options: { preset: 'example' } });

      // @ts-expect-error -- Settings are required because the preset option is required.
      await produceTemplate(template);

      // @ts-expect-error -- The preset option is required.
      await produceTemplate(template, { options: {} });

      // @ts-expect-error -- Settings are required because the preset option is required.
      await runTemplate(template);

      // @ts-expect-error -- The preset option is required.
      await runTemplate(template, { options: {} });
    });
  });

  it('can be passed to runTemplateCli', () => {
    const template = base.createStratumTemplate({
      presets: [preset],
    });

    assertType<() => Promise<unknown>>(() => runTemplateCli(template));
  });

  describe('blocks', () => {
    it('adds extra blocks alongside those from presets when the template definition includes them', () => {
      const blockInsidePreset = base.createBlock({
        about: { name: 'Block From Preset' },
        produce: vi.fn(),
      });
      const blockOutsidePreset = base.createBlock({
        about: { name: 'Block Outside Preset' },
        produce: vi.fn(),
      });

      const template = base.createStratumTemplate({
        blocks: [blockOutsidePreset],
        presets: [
          base.createPreset({
            about: { name: 'Example Preset' },
            blocks: [blockInsidePreset],
          }),
        ],
      });

      expect(template.blocks).toEqual([blockOutsidePreset, blockInsidePreset]);
    });
  });

  describe('options', () => {
    it('does not add block exclusion options when no blocks are named', () => {
      const template = base.createStratumTemplate({
        presets: [
          base.createPreset({
            about: { name: 'Example' },
            blocks: [base.createBlock({ produce: vi.fn() })],
          }),
        ],
      });

      expect(Object.keys(template.options)).toEqual(['name', 'preset']);
    });

    it('adds a block exclusion option when a block is named', () => {
      const template = base.createStratumTemplate({
        presets: [
          base.createPreset({
            about: { name: 'Example Preset' },
            blocks: [
              base.createBlock({
                about: { name: 'Example Block' },
                produce: vi.fn(),
              }),
            ],
          }),
        ],
      });

      expect(Object.keys(template.options)).toEqual([
        'name',
        'preset',
        'add-example-block',
        'exclude-example-block',
      ]);
    });

    it('adds a block refinement option when a named block is only outside presets', () => {
      const template = base.createStratumTemplate({
        blocks: [
          base.createBlock({
            about: { name: 'Outside Block' },
            produce: vi.fn(),
          }),
        ],
        presets: [
          base.createPreset({
            about: { name: 'Example Preset' },
            blocks: [
              base.createBlock({
                about: { name: 'Example Block' },
                produce: vi.fn(),
              }),
            ],
          }),
        ],
      });

      expect(Object.keys(template.options)).toEqual([
        'name',
        'preset',
        'add-example-block',
        'add-outside-block',
        'exclude-example-block',
        'exclude-outside-block',
      ]);
    });

    describe('inference', () => {
      const templateWithPreset = base.createStratumTemplate({
        presets: [preset],
      });

      it('does not call inferExistingBlocks when context.files is not provided', async () => {
        const lazyOptions = templateWithPreset.prepare({
          log: mockLog,
          options: mockOptions,
          take: vi.fn(),
        });

        const options = await allPropertiesLazy(lazyOptions);

        expect(mockInferExistingBlocks).not.toHaveBeenCalled();
        expect(options).toEqual({});
      });

      it('does not display a log when inferExistingBlocks returns no blocks or preset', async () => {
        mockInferExistingBlocks.mockReturnValueOnce({
          blocks: [],
          preset: undefined,
        });

        const lazyOptions = templateWithPreset.prepare({
          files: {
            'README.md': '...',
          },
          log: mockLog,
          options: mockOptions,
          take: vi.fn(),
        });

        const options = await allPropertiesLazy(lazyOptions);

        expect(mockLog).not.toHaveBeenCalled();
        expect(options).toEqual({});
      });

      it('does not display a log when inferExistingBlocks infers a block that was explicitly excluded', async () => {
        mockInferExistingBlocks.mockReturnValueOnce({
          blocks: [],
          preset: undefined,
        });

        const lazyOptions = templateWithPreset.prepare({
          files: {
            'README.md': '...',
          },
          log: mockLog,
          options: {
            ...mockOptions,
            'exclude-a': true,
          } as typeof mockOptions,
          take: vi.fn(),
        });

        const options = await allPropertiesLazy(lazyOptions);

        expect(mockLog).not.toHaveBeenCalled();
        expect(options).toEqual({});
      });

      it('displays a log when inferExistingBlocks infers one block', async () => {
        const blockA = base.createBlock({
          about: { name: 'A' },
          produce: vi.fn(),
        });
        mockInferExistingBlocks.mockReturnValueOnce({
          blocks: [blockA],
          preset: undefined,
        });

        const lazyOptions = templateWithPreset.prepare({
          files: {
            'README.md': '...',
          },
          log: mockLog,
          options: mockOptions,
          take: vi.fn(),
        });

        const options = await allPropertiesLazy(lazyOptions);

        expect(mockLog).toHaveBeenCalledWith(
          `Detected ${styleText('blue', `--add-a`)} from existing files on disk`,
        );
        expect(options).toEqual({ 'add-a': true });
      });

      it('displays a log when inferExistingBlocks infers two blocks', async () => {
        const blockA = base.createBlock({
          about: { name: 'A' },
          produce: vi.fn(),
        });
        const blockB = base.createBlock({
          about: { name: 'B' },
          produce: vi.fn(),
        });
        mockInferExistingBlocks.mockReturnValueOnce({
          blocks: [blockA, blockB],
          preset: undefined,
        });

        const lazyOptions = templateWithPreset.prepare({
          files: {
            'README.md': '...',
          },
          log: mockLog,
          options: mockOptions,
          take: vi.fn(),
        });

        const options = await allPropertiesLazy(lazyOptions);

        expect(mockLog).toHaveBeenCalledWith(
          `Detected ${styleText('blue', `--add-a`)} ${styleText('blue', `--add-b`)} from existing files on disk`,
        );
        expect(options).toEqual({
          'add-a': true,
          'add-b': true,
        });
      });

      it('displays a log when inferExistingBlocks infers a preset', async () => {
        const presetName = 'example';
        mockInferExistingBlocks.mockReturnValueOnce({
          blocks: [],
          preset: presetName,
        });

        const lazyOptions = templateWithPreset.prepare({
          files: {
            'README.md': '...',
          },
          log: mockLog,
          options: mockOptions,
          take: vi.fn(),
        });

        const options = await allPropertiesLazy(lazyOptions);

        expect(mockLog).toHaveBeenCalledWith(
          `Detected ${styleText('blue', `--preset example`)} from existing files on disk`,
        );
        expect(options).toEqual({ preset: presetName });
      });
    });
  });
});
