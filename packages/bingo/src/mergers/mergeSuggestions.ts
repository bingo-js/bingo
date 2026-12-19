export const mergeSuggestions = (first: string[], second: string[]): string[] =>
  Array.from(new Set([...first, ...second]));
