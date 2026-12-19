import type { IntakeFileEntry } from 'bingo-fs';
import { describe, expect, it, test, vi } from 'vitest';
import { z } from 'zod';

import { createBase } from '../creators/createBase.ts';
import { produceBlocks } from './produceBlocks.ts';

const base = createBase({
  options: {
    value: z.string(),
  },
});

describe(produceBlocks, () => {
  test('files from one block', () => {
    const block = base.createBlock({
      about: {
        name: 'Example Block',
      },
      produce: ({ options }) => ({
        files: { 'README.md': options.value },
      }),
    });

    const result = produceBlocks([block], {
      options: { value: 'Hello, world!' },
    });

    expect(result).toEqual({
      files: {
        'README.md': 'Hello, world!',
      },
    });
  });

  it('adds props when provided only under blockExtensions', () => {
    const block = base.createBlock({
      about: {
        name: 'Example Block',
      },
      props: {
        extra: z.string().optional(),
      },
      produce: ({ options, props }) => ({
        files: { 'README.md': [options.value, props.extra].join('\n') },
      }),
    });

    const result = produceBlocks([block], {
      blockExtensions: [block({ extra: 'line' })],
      options: { value: 'Hello, world!' },
    });

    expect(result).toEqual({
      files: {
        'README.md': 'Hello, world!\nline',
      },
    });
  });

  it('adds props when provided only via Block intake', () => {
    const block = base.createBlock({
      about: {
        name: 'Example Block',
      },
      props: {
        extra: z.string().optional(),
      },
      intake: ({ files }) => ({
        extra: (files['README.md'] as IntakeFileEntry)[0].split('\n').at(-1),
      }),
      produce: ({ options, props }) => ({
        files: { 'README.md': [options.value, props.extra].join('\n') },
      }),
    });

    const result = produceBlocks([block], {
      files: {
        'README.md': ['Before\nline'],
      },
      options: { value: 'Hello, world!' },
    });

    expect(result).toEqual({
      files: {
        'README.md': 'Hello, world!\nline',
      },
    });
  });

  it('merges props when provided by Block intake and blockExtensions', () => {
    const propsSchema = {
      a: z.string().optional(),
      b: z.string().optional(),
      c: z.string().optional(),
    };

    const block = base.createBlock<typeof propsSchema>({
      about: {
        name: 'Example Block',
      },
      props: propsSchema,
      intake: () => ({
        a: 'intake a',
        b: 'intake b',
      }),
      produce: ({ options, props }) => ({
        files: {
          'README.md': [options.value, props.a, props.b, props.c].join('\n'),
        },
      }),
    });

    const result = produceBlocks([block], {
      blockExtensions: [
        block({
          b: 'provided b',
          c: 'provided c',
        }),
      ],
      options: { value: 'Hello, world!' },
    });

    expect(result).toEqual({
      files: {
        'README.md': 'Hello, world!\nintake a\nprovided b\nprovided c',
      },
    });
  });

  it("doesn't include props to blocks that aren't defined", () => {
    const blockKnown = base.createBlock({
      about: {
        name: 'Known Block',
      },
      produce: ({ options }) => ({
        extensions: [blockUnknown({ extra: 'line' })],
        files: { 'README.md': options.value },
      }),
    });

    const blockUnknown = base.createBlock({
      about: {
        name: 'Unknown Block',
      },
      props: {
        extra: z.string().optional(),
      },
      produce: vi.fn(),
    });

    const result = produceBlocks([blockKnown], {
      options: { value: 'Hello, world!' },
    });

    expect(result).toEqual({
      extensions: [blockUnknown({ extra: 'line' })],
      files: {
        'README.md': 'Hello, world!',
      },
    });
  });

  it("merges props produced by a Block into another Block's existing props", () => {
    const blockReceiving = base.createBlock({
      about: {
        name: 'Receiving Block',
      },
      props: {
        lines: z.array(z.string()).default([]),
      },
      produce: ({ props }) => ({
        files: { 'README.md': props.lines.join('\n') },
      }),
    });

    const blockProducing = base.createBlock({
      about: {
        name: 'Producing Block',
      },
      produce: () => ({
        extensions: [blockReceiving({ lines: ['b', 'c'] })],
      }),
    });

    const result = produceBlocks([blockReceiving, blockProducing], {
      blockExtensions: [blockReceiving({ lines: ['a', 'b'] })],
      options: { value: 'Hello, world!' },
    });

    expect(result).toEqual({
      extensions: [blockReceiving({ lines: ['b', 'c'] })],
      files: {
        'README.md': 'a\nb\nc',
      },
    });
  });

  it("throws an error when a Block produces extensions that conflict with another Block's existing props", () => {
    const blockReceiving = base.createBlock({
      about: {
        name: 'Receiving Block',
      },
      props: {
        nested: z.object({ value: z.string() }).optional(),
      },
      produce: ({ props }) => ({
        files: { 'README.md': props.nested?.value },
      }),
    });

    const blockProducingFirst = base.createBlock({
      about: {
        name: 'First Producing Block',
      },
      produce: () => ({
        extensions: [blockReceiving({ nested: { value: 'a' } })],
      }),
    });

    const blockProducingSecond = base.createBlock({
      about: {
        name: 'Second Producing Block',
      },
      produce: () => ({
        extensions: [blockReceiving({ nested: { value: 'b' } })],
      }),
    });

    expect(() =>
      produceBlocks([blockReceiving, blockProducingFirst, blockProducingSecond], {
        options: { value: 'Hello, world!' },
      }),
    ).toThrow(
      `Could not merge the props from Block Second Producing Block's extension into Block Receiving Block. Mismatched props at 'nested.value': existing 'a' vs. new 'b'.`,
    );
  });

  it("describes Blocks as anonymous in merge errors when they don't have names", () => {
    const blockReceiving = base.createBlock({
      props: {
        value: z.string().optional(),
      },
      produce: ({ props }) => ({
        files: { 'README.md': props.value },
      }),
    });

    const blockProducing = base.createBlock({
      produce: () => ({
        extensions: [blockReceiving({ value: 'b' })],
      }),
    });

    expect(() =>
      produceBlocks([blockReceiving, blockProducing], {
        blockExtensions: [blockReceiving({ value: 'a' })],
        options: { value: 'Hello, world!' },
      }),
    ).toThrow(
      `Could not merge the props from Block (anonymous)'s extension into Block (anonymous). Mismatched props at 'value': existing 'a' vs. new 'b'.`,
    );
  });

  describe('modes', () => {
    const block = base.createBlock({
      about: {
        name: 'Example Block',
      },
      produce: ({ options }) => ({
        files: { 'README.md': options.value },
      }),
      setup: ({ options }) => ({
        files: {
          'data.txt': options.value,
        },
      }),
      transition: () => ({
        scripts: ['rm old.txt'],
      }),
    });

    it("does not augment creations with a Block's setup() or transition() when mode is undefined", () => {
      const result = produceBlocks([block], {
        options: { value: 'Hello, world!' },
      });

      expect(result).toEqual({
        files: {
          'README.md': 'Hello, world!',
        },
      });
    });

    it("augments creations with a Block's setup() when mode is 'setup'", () => {
      const result = produceBlocks([block], {
        mode: 'setup',
        options: { value: 'Hello, world!' },
      });

      expect(result).toEqual({
        files: {
          'data.txt': 'Hello, world!',
          'README.md': 'Hello, world!',
        },
      });
    });

    it("augments creations with a Block's transition() when mode is 'transition'", () => {
      const result = produceBlocks([block], {
        mode: 'transition',
        options: { value: 'Hello, world!' },
      });

      expect(result).toEqual({
        files: {
          'README.md': 'Hello, world!',
        },
        scripts: ['rm old.txt'],
      });
    });
  });

  describe('errors', () => {
    const base = createBase({ options: {} });

    it.each([
      [new Error('Oh no!'), 'Block Example failed: Oh no!'],
      ['Oh no!', 'Block Example failed: Oh no!'],
      ['', 'Block Example failed'],
      [Object.create(null), 'Block Example failed'],
    ])('names the Block when it throws %o', (cause: unknown, message) => {
      const block = base.createBlock({
        about: { name: 'Example' },
        produce: () => {
          throw cause;
        },
      });

      expect(() => produceBlocks([block], { options: {} })).toThrow(
        expect.objectContaining({ cause, message }),
      );
    });

    it('names the Block when its intake throws', () => {
      const cause = new Error('Oh no!');
      const block = base.createBlock({
        about: { name: 'Example' },
        intake: () => {
          throw cause;
        },
        produce: () => ({}),
        props: {},
      });

      expect(() => produceBlocks([block], { options: {} })).toThrow(
        expect.objectContaining({ cause, message: 'Block Example failed: Oh no!' }),
      );
    });
  });
});
