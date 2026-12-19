import type { IntakeDirectory, IntakeEntry } from 'bingo-fs';

export const getSourceFromDirectory = (
  directoryPath: string,
  directory: IntakeDirectory,
  filePath: string,
): IntakeEntry => {
  const source = getSourceFromPathArray(directory, filePath.split(/[/\\]/));

  if (!source) {
    throw new Error(`Source '${filePath}' does not exist under '${directoryPath}'.`);
  }

  return source;
};

const getSourceFromPathArray = (
  directory: IntakeDirectory,
  filePath: string[],
): IntakeDirectory | IntakeEntry | undefined => {
  if (!filePath.length) {
    return directory;
  }

  const child = directory[filePath[0]];

  return Array.isArray(child) || !child ? child : getSourceFromPathArray(child, filePath.slice(1));
};
