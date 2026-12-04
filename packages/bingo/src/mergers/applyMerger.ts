export const applyMerger = <T>(
  first: T | undefined,
  second: T | undefined,
  merger: (first: T, second: T) => T,
): T | undefined => {
  return first == null || second == null ? (second ?? first ?? undefined) : merger(first, second);
};
