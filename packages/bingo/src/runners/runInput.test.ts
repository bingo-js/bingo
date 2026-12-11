import path from 'node:path';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createInput } from '../creators/createInput.ts';
import { runInput } from './runInput.ts';

const input = createInput({
  props: {
    value: z.number(),
  },
  async produce({ props, runner }) {
    return {
      directory:
        process.platform === 'win32' ? (await runner('cd')).stdout : (await runner('pwd')).stdout,
      doubled: props.value * 2,
    };
  },
});

describe(runInput, () => {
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
});
