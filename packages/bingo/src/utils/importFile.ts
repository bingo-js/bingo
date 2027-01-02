import { pathToFileURL } from 'node:url';

/**
 * Imports a file by its absolute path.
 * Node.js can only import Windows absolute paths, such as C:\..., as file URLs.
 */
export const importFile = async (filePath: string): Promise<object> => {
  return (await import(pathToFileURL(filePath).href)) as object;
};
