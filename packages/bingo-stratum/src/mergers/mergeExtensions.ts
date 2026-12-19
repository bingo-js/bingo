import hashObject from 'hash-object';

import type { BlockWithProps } from '../types/blocks.ts';
import type { CreatedBlockExtension } from '../types/creations.ts';
import { createBlockExtension } from '../utils/createBlockExtension.ts';

export const mergeExtensions = <Options extends object | unknown[]>(
  first: CreatedBlockExtension<object, Options>[],
  second: CreatedBlockExtension<object, Options>[],
): CreatedBlockExtension<object, Options>[] => {
  const byBlock = new Map<BlockWithProps<object, Options>, object | unknown[]>();

  for (const { block, props } of [...first, ...second]) {
    const merged = mergeBlockProps(byBlock.get(block), props);

    if (isNotNullish(merged)) {
      byBlock.set(block, merged);
    }
  }

  return Array.from(byBlock, ([block, props]) =>
    createBlockExtension(block, props, block.about?.name),
  );
};

const isNotNullish = (value: unknown) => value != null;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const mergeBlockPropArrays = (firsts: unknown[], seconds: unknown[]) => {
  const firstNonNullish = firsts.filter(isNotNullish);
  const secondNonNullish = seconds.filter(isNotNullish);

  return mergeBlockPropArraysNonNullish(firstNonNullish, secondNonNullish);
};

const mergeBlockPropArraysNonNullish = (firsts: unknown[], seconds: unknown[]) => {
  const seen = new Set<unknown>();

  return [...firsts, ...seconds].filter((value) => {
    const identity = value && typeof value === 'object' ? hashObject(value) : value;

    if (seen.has(identity)) {
      return false;
    }

    seen.add(identity);
    return true;
  });
};

const mergeBlockProps = (first: unknown, second: unknown): unknown => {
  if (Array.isArray(first) && Array.isArray(second)) {
    return mergeBlockPropArrays(first, second);
  }

  if (isPlainObject(first) && isPlainObject(second)) {
    const merged: Record<string, unknown> = { ...first };

    for (const [key, value] of Object.entries(second)) {
      merged[key] = mergeBlockProps(first[key], value);
    }

    return merged;
  }

  return first ?? second;
};
