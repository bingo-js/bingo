import { createSystemFetchers } from 'bingo-systems';
import { describe, expect, test, vi } from 'vitest';
import { z } from 'zod';

import { createInput } from './createInput.ts';

describe(createInput, () => {
  test('production without props', () => {
    const expected = 123;

    const input = createInput({
      produce: () => expected,
    });

    const actual = input({
      fetchers: createSystemFetchers({ fetch: vi.fn() }),
      fs: {
        glob: vi.fn(),
        readDirectory: vi.fn(),
        readFile: vi.fn(),
      },
      runner: vi.fn(),
      take: vi.fn(),
    });

    expect(actual).toBe(expected);
  });

  test('production with props', () => {
    const expected = 234;

    const input = createInput({
      props: {
        offset: z.number(),
      },
      produce: ({ props }) => expected + props.offset,
    });

    const actual = input({
      props: {
        offset: 1000,
      },
      fetchers: createSystemFetchers({ fetch: vi.fn() }),
      fs: {
        glob: vi.fn(),
        readDirectory: vi.fn(),
        readFile: vi.fn(),
      },
      runner: vi.fn(),
      take: vi.fn(),
    });

    expect(actual).toBe(1234);
  });
});
