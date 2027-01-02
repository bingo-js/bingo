import { describe, expect, it } from 'vitest';

import { createMissingOptionsError } from './createMissingOptionsError.ts';

describe(createMissingOptionsError, () => {
  it('lists the flag for every missing option', () => {
    const actual = createMissingOptionsError(['name', 'port']);

    expect(actual).toEqual(
      new Error(
        "Missing required options: --name, --port. There's no terminal to prompt for them, so pass them as flags.",
      ),
    );
  });
});
