import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export const clearTemplateFiles = async (directory: string): Promise<void> => {
  const children = await fs.readdir(directory);

  await Promise.all(
    children
      .filter((child) => child !== '.git')
      .map(async (child) => {
        await fs.rm(path.join(directory, child), { recursive: true });
      }),
  );
};
