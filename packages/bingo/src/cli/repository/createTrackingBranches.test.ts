import { describe, expect, test, vi } from 'vitest';

import { createTrackingBranches } from './createTrackingBranches.ts';

describe(createTrackingBranches, () => {
  test('commands', async () => {
    const runner = vi.fn();

    await createTrackingBranches({ owner: 'TestOwner', repository: 'test-repository' }, runner);

    expect(runner.mock.calls).toMatchInlineSnapshot(`
			[
			  [
			    "git -c init.defaultBranch=main init",
			  ],
			  [
			    "git remote add origin https://github.com/TestOwner/test-repository",
			  ],
			]
		`);
  });
});
