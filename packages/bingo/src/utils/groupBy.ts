/**
 * Ponyfill of ES2024's Object.groupBy, pending Node LTS supporting it.
 */
export const groupBy = <T, K extends number | string>(
  items: T[],
  getKey: (item: T) => K,
): Record<K, T[]> => {
  const grouped = {} as Record<K, T[]>;

  for (const item of items) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    (grouped[getKey(item)] ??= []).push(item);
  }

  return Object.fromEntries(
    Object.entries(grouped).toSorted(([a], [b]) => a.localeCompare(b)),
  ) as typeof grouped;
};
