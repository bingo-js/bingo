import path from 'node:path';

import { assertType, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createInput } from '../creators/createInput.ts';
import type { InputContextWithProps } from '../types/inputs.ts';
import { runInput } from './runInput.ts';

const input = createInput({
  props: {
    value: z.number(),
  },
  produce: async ({ props, runner }) => ({
    directory:
      process.platform === 'win32' ? (await runner('cd')).stdout : (await runner('pwd')).stdout,
    doubled: props.value * 2,
  }),
});

const inputWithoutProps = createInput({
  produce: ({ offline }) => ({ offline }),
});

describe(runInput, () => {
  it('runs an Input without props when settings are not provided', () => {
    const actual = runInput(inputWithoutProps);

    assertType<{ offline: boolean | undefined }>(actual);
    expect(actual).toEqual({ offline: undefined });
  });

  it('runs an Input without props when settings are empty', () => {
    const actual = runInput(inputWithoutProps, {});

    assertType<{ offline: boolean | undefined }>(actual);
    expect(actual).toEqual({ offline: undefined });
  });

  it.each([true, false])('passes offline to an Input without props when it is %s', (offline) => {
    const actual = runInput(inputWithoutProps, { offline });

    expect(actual).toEqual({ offline });
  });

  it('passes offline to an Input with props', () => {
    const inputWithProps = createInput({
      props: { value: z.number() },
      produce: ({ offline, props }) => ({ offline, value: props.value }),
    });

    const actual = runInput(inputWithProps, { offline: true, props: { value: 2 } });

    assertType<{ offline: boolean | undefined; value: number }>(actual);
    expect(actual).toEqual({ offline: true, value: 2 });
  });

  it('requires props in types when an Input defines them', () => {
    // These calls are only type checked, not run, because the Input would reject them.
    assertType(() => {
      // @ts-expect-error -- Settings are required for an Input with props.
      void runInput(input);

      // @ts-expect-error -- Props are required for an Input with props.
      void runInput(input, {});

      // @ts-expect-error -- Props are required alongside any other settings.
      void runInput(input, { offline: true });

      // @ts-expect-error -- Props must match the Input's props schema.
      void runInput(input, { props: { value: 'abc' } });
    });
  });

  it('infers the result type of an Input with a generic call signature', () => {
    const inputGeneric = <const Value extends string>({
      props,
    }: InputContextWithProps<{ value: Value }>) => props.value;

    const actual = runInput(inputGeneric, { props: { value: 'abc' } });

    assertType<'abc'>(actual);
    expect(actual).toBe('abc');
  });

  it("defaults directory to '.' when not provided", async () => {
    const actual = await runInput(input, { props: { value: 2 } });

    expect(actual).toEqual({
      directory: process.cwd(),
      doubled: 4,
    });
  });

  it('sets directory when provided', async () => {
    const directory = path.join(process.cwd(), '..');

    const actual = await runInput(input, {
      props: { value: 2 },
      directory,
    });

    expect(actual).toEqual({
      directory,
      doubled: 4,
    });
  });

  it('reads files relative to the directory', async () => {
    const readFile = vi.fn().mockResolvedValue('contents');

    const actual = await runInput(({ fs }) => fs.readFile('marker.txt'), {
      directory: 'out',
      fs: {
        glob: vi.fn(),
        readDirectory: vi.fn(),
        readFile,
        removeFile: vi.fn(),
        writeDirectory: vi.fn(),
        writeFile: vi.fn(),
      },
      props: {},
    });

    expect(actual).toBe('contents');
    expect(readFile).toHaveBeenCalledWith(path.join('out', 'marker.txt'));
  });
});
