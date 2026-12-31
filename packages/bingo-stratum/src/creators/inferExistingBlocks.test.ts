import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createBase } from './createBase.ts';
import { inferExistingBlocks } from './inferExistingBlocks.ts';

const base = createBase({
  options: { name: z.string() },
});

const blockA = base.createBlock({
  about: { name: 'A' },
  produce: () => ({
    files: {
      a: '...',
    },
  }),
});

const blockB = base.createBlock({
  about: { name: 'B' },
  produce: () => ({
    files: {
      b: '...',
    },
  }),
});

const blockAB = base.createBlock({
  produce: () => ({
    files: {
      a: '...',
      b: '...',
    },
  }),
});

describe('inferPreset', () => {
  describe('blocks', () => {
    it('returns no blocks when no blocks match and a preset is inferred', () => {
      const presetAB = base.createPreset({
        about: { name: 'AB' },
        blocks: [blockA, blockB],
      });

      const context = {
        files: {
          b: '...',
        },
        options: {
          name: '...',
        },
      };

      const template = base.createStratumTemplate({
        presets: [presetAB],
      });

      const actual = inferExistingBlocks(context, template);

      expect(actual.blocks).toEqual([]);
    });

    it('returns no blocks when a block only partially matches and a preset is inferred', () => {
      const presetAB = base.createPreset({
        about: { name: 'AB' },
        blocks: [blockAB],
      });

      const context = {
        files: {
          a: '...',
        },
        options: {
          name: '...',
        },
      };

      const template = base.createStratumTemplate({
        presets: [presetAB],
      });

      const actual = inferExistingBlocks(context, template);

      expect(actual.blocks).toEqual([]);
    });

    it('returns no blocks when one block in the inferred preset matches', () => {
      const presetA = base.createPreset({
        about: { name: 'A' },
        blocks: [blockA],
      });

      const context = {
        files: {
          a: '...',
        },
        options: {
          name: '...',
        },
      };

      const template = base.createStratumTemplate({
        blocks: [blockB],
        presets: [presetA],
      });

      const actual = inferExistingBlocks(context, template);

      expect(actual.blocks).toEqual([]);
    });

    it('returns only inferred blocks not in the preset when blocks in and out of the inferred preset match', () => {
      const presetA = base.createPreset({
        about: { name: 'A' },
        blocks: [blockA],
      });

      const context = {
        files: {
          a: '...',
          b: '...',
        },
        options: {
          name: '...',
        },
      };

      const template = base.createStratumTemplate({
        blocks: [blockB],
        presets: [presetA],
      });

      const actual = inferExistingBlocks(context, template);

      expect(actual.blocks).toEqual([blockB]);
    });
  });

  describe('preset', () => {
    const files = {
      a: '...',
      b: '...',
      c: '...',
      d: '...',
      e: '...',
    };

    const context = {
      files,
      options: {
        name: '...',
      },
    };

    const presetErrors = base.createPreset({
      about: { name: 'Errors' },
      blocks: [
        base.createBlock({
          produce: () => {
            throw new Error('Oh no!');
          },
        }),
      ],
    });

    const presetLowPercentageA = base.createPreset({
      about: { name: 'Low Percentage A' },
      blocks: [blockA],
    });

    const presetLowPercentageB = base.createPreset({
      about: { name: 'Low Percentage B' },
      blocks: [blockB],
    });

    const presetHighPercentage = base.createPreset({
      about: { name: 'High Percentage' },
      blocks: [blockAB],
    });

    it('infers no preset without erroring when a block throws an error', () => {
      const template = base.createStratumTemplate({
        presets: [presetErrors],
      });

      const actual = inferExistingBlocks(context, template);

      expect(actual.preset).toBeUndefined();
    });

    it('infers no preset when no preset has a 35% match', () => {
      const template = base.createStratumTemplate({
        presets: [presetLowPercentageA, presetLowPercentageB],
      });

      const actual = inferExistingBlocks(context, template);

      expect(actual.preset).toBeUndefined();
    });

    it('infers the matching preset when a preset has a 35% match', () => {
      const template = base.createStratumTemplate({
        presets: [presetLowPercentageA, presetLowPercentageB, presetHighPercentage],
      });

      const actual = inferExistingBlocks(context, template);

      expect(actual.preset).toBe('high-percentage');
    });

    it('infers the smaller preset when a larger preset matches one extra file but misses several of its own', () => {
      const blockC = base.createBlock({
        about: { name: 'C' },
        produce: () => ({
          files: {
            c: '...',
          },
        }),
      });
      const blockExtra = base.createBlock({
        about: { name: 'Extra' },
        produce: () => ({
          files: {
            f: '...',
            g: '...',
            h: '...',
            i: '...',
            j: '...',
          },
        }),
      });

      const presetCommon = base.createPreset({
        about: { name: 'Common' },
        blocks: [blockAB],
      });
      const presetEverything = base.createPreset({
        about: { name: 'Everything' },
        blocks: [blockAB, blockC, blockExtra],
      });

      const template = base.createStratumTemplate({
        presets: [presetCommon, presetEverything],
      });

      const actual = inferExistingBlocks(
        {
          files: {
            a: '...',
            b: '...',
            c: '...',
            d: '...',
          },
          options: {
            name: '...',
          },
        },
        template,
      );

      expect(actual.preset).toBe('common');
    });

    it('infers no preset when missing produced files push a preset below the 35% threshold', () => {
      const blockLarge = base.createBlock({
        about: { name: 'Large' },
        produce: () => ({
          files: {
            a: '...',
            b: '...',
            f: '...',
            g: '...',
            h: '...',
            i: '...',
            j: '...',
          },
        }),
      });

      const presetLarge = base.createPreset({
        about: { name: 'Large' },
        blocks: [blockLarge],
      });

      const template = base.createStratumTemplate({
        presets: [presetLarge],
      });

      const actual = inferExistingBlocks(context, template);

      expect(actual.preset).toBeUndefined();
    });
  });

  describe('previous file paths', () => {
    const blockRenamed = base.createBlock({
      about: { name: 'Renamed' },
      produce: () => ({
        files: {
          directory: {
            'renamed.yaml': ['...', { previously: ['renamed.yml'] }],
          },
        },
      }),
    });

    const presetRenamed = base.createPreset({
      about: { name: 'Renamed' },
      blocks: [blockRenamed],
    });

    it('infers a preset when its files exist at previous paths', () => {
      const template = base.createStratumTemplate({
        presets: [presetRenamed],
      });

      const actual = inferExistingBlocks(
        {
          files: {
            directory: { 'renamed.yml': '...' },
            other: '...',
          },
          options: { name: '...' },
        },
        template,
      );

      expect(actual.preset).toBe('renamed');
    });

    it('infers a Block outside the preset when its files exist at previous paths', () => {
      const presetA = base.createPreset({
        about: { name: 'A' },
        blocks: [blockA],
      });
      const template = base.createStratumTemplate({
        blocks: [blockRenamed],
        presets: [presetA],
      });

      const actual = inferExistingBlocks(
        {
          files: {
            a: '...',
            directory: { 'renamed.yml': '...' },
          },
          options: { name: '...' },
        },
        template,
      );

      expect(actual.blocks).toEqual([blockRenamed]);
    });

    it('does not treat a file at a previous path as a match when the current file also exists', () => {
      const template = base.createStratumTemplate({
        presets: [presetRenamed],
      });

      const actual = inferExistingBlocks(
        {
          files: {
            another: '...',
            directory: { 'renamed.yaml': '...', 'renamed.yml': '...' },
            other: '...',
          },
          options: { name: '...' },
        },
        template,
      );

      expect(actual.preset).toBeUndefined();
    });
  });
});
