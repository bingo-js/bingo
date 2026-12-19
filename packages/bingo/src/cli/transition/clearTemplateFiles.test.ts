import * as path from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { clearTemplateFiles } from './clearTemplateFiles.ts';

const mockReaddir = vi.fn();
const mockRm = vi.fn();

vi.mock('node:fs/promises', () => ({
  get readdir() {
    return mockReaddir;
  },
  get rm() {
    return mockRm;
  },
}));

const mockIsForkOfTemplate = vi.fn();

vi.mock('./isForkOfTemplate', () => ({
  get isForkOfTemplate() {
    return mockIsForkOfTemplate;
  },
}));

const directory = 'path/to';

describe(clearTemplateFiles, () => {
  beforeEach(() => {
    mockRm.mockReset();
  });

  it('deletes non-.git children', async () => {
    mockIsForkOfTemplate.mockResolvedValueOnce(true);
    mockReaddir.mockResolvedValueOnce(['.git', '.github', 'src', 'package.json']);

    await clearTemplateFiles(directory);

    expect(mockReaddir).toHaveBeenCalledWith(directory);
    expect(mockRm).toHaveBeenCalledTimes(3);
    expect(mockRm).not.toHaveBeenCalledWith(path.join(directory, '.git'), expect.any(Object));
    expect(mockRm).toHaveBeenCalledWith(path.join(directory, '.github'), { recursive: true });
    expect(mockRm).toHaveBeenCalledWith(path.join(directory, 'src'), { recursive: true });
    expect(mockRm).toHaveBeenCalledWith(path.join(directory, 'package.json'), {
      recursive: true,
    });
  });

  it('waits for every deletion to settle before rejecting when one fails', async () => {
    const error = new Error('Oh no!');
    let finished = false;

    mockReaddir.mockResolvedValueOnce(['a', 'b']);
    mockRm.mockRejectedValueOnce(error).mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      finished = true;
    });

    await expect(clearTemplateFiles(directory)).rejects.toBe(error);

    expect(finished).toBe(true);
  });
});
