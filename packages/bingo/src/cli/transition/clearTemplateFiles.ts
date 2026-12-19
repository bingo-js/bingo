import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export const clearTemplateFiles = async (directory: string): Promise<void> => {
  const children = await fs.readdir(directory);

  const results = await Promise.allSettled(
    children
      .filter((child) => child !== '.git')
      .map(async (child) => {
        await fs.rm(path.join(directory, child), { recursive: true });
      }),
  );

  for (const result of results) {
    if (result.status === 'rejected') {
      throw result.reason;
    }
  }
};
