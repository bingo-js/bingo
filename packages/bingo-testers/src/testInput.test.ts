import { createInput } from 'bingo';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { testInput } from './testInput.ts';

const inputDoubler = createInput({
  props: {
    value: z.number(),
  },
  produce({ props }) {
    return props.value * 2;
  },
});

describe(testInput, () => {
  it('forwards props to the input', () => {
    const actual = testInput(inputDoubler, { props: { value: 2 } });

    expect(actual).toEqual(4);
  });
});
