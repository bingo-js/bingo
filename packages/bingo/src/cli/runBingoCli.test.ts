import { describe, expect, it, vi } from 'vitest';

import { runBingoCli } from './runBingoCli.ts';
import { cliStatuses } from './status.ts';

const mockLogError = vi.fn();

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  log: {
    get error() {
      return mockLogError;
    },
  },
  outro: vi.fn(),
  spinner: vi.fn(),
}));

const mockTryImportTemplate = vi.fn();

vi.mock('./importers/tryImportTemplate.ts', () => ({
  get tryImportTemplate() {
    return mockTryImportTemplate;
  },
}));

vi.mock('./parseProcessArgv.ts', () => ({
  parseProcessArgv: () => ({ argv: [], positionals: ['template.js'], values: {} }),
}));

describe(runBingoCli, () => {
  it('logs the error when the template cannot be imported', async () => {
    mockTryImportTemplate.mockResolvedValueOnce(new Error('Oh no!'));

    const actual = await runBingoCli();

    expect(actual).toBe(cliStatuses.error);
    expect(mockTryImportTemplate).toHaveBeenCalledWith('./template.js');
    expect(mockLogError.mock.calls).toEqual([[expect.stringContaining('Error: Oh no!')]]);
  });
});
