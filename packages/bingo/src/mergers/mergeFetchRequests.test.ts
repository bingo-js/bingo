import type { CreatedFetchRequest } from 'bingo-requests';
import { describe, expect, it } from 'vitest';

import { mergeFetchRequests } from './mergeFetchRequests.ts';

describe(mergeFetchRequests, () => {
  it('returns the second request when there are no existing requests', () => {
    const second: CreatedFetchRequest = {
      type: 'fetch',
      url: 'https://create.bingo',
    };

    const actual = mergeFetchRequests([], second);

    expect(actual).toEqual([second]);
  });

  it('returns both requests when they have different URLs', () => {
    const first: CreatedFetchRequest = {
      type: 'fetch',
      url: 'https://create.bingo/about',
    };

    const second: CreatedFetchRequest = {
      type: 'fetch',
      url: 'https://create.bingo/build/about',
    };

    const actual = mergeFetchRequests([first], second);

    expect(actual).toEqual([first, second]);
  });

  it('returns just the first request when a next request is identical', () => {
    const first: CreatedFetchRequest = {
      type: 'fetch',
      url: 'https://create.bingo',
    };

    const second = { ...first };

    const actual = mergeFetchRequests([first], second);

    expect(actual).toEqual([first]);
  });

  it('returns a merged init version of the first request when a next request has the same endpoint and different init', () => {
    const first: CreatedFetchRequest = {
      init: { keepalive: false, method: 'GET' },
      type: 'fetch',
      url: 'https://create.bingo',
    };

    const second: CreatedFetchRequest = {
      init: { body: '...', method: 'POST' },
      type: 'fetch',
      url: 'https://create.bingo',
    };

    const actual = mergeFetchRequests([first], second);

    expect(actual).toEqual([
      {
        init: {
          body: '...',
          keepalive: false,
          method: 'POST',
        },
        type: 'fetch',
        url: 'https://create.bingo',
      },
    ]);
  });

  it.each([
    [true, true, true],
    [true, false, undefined],
    [false, true, undefined],
    [true, undefined, undefined],
    [undefined, true, undefined],
    [false, false, undefined],
    [undefined, undefined, undefined],
  ])('merges silent %s and %s into %s', (firstSilent, secondSilent, expected) => {
    const base = { type: 'fetch', url: 'https://create.bingo' } as const;

    const actual = mergeFetchRequests([{ ...base, silent: firstSilent }], {
      ...base,
      silent: secondSilent,
    });

    expect(actual).toEqual([{ ...base, ...(expected && { silent: expected }) }]);
  });

  it('is only silent after three merges when every request is silent', () => {
    const base = { type: 'fetch', url: 'https://create.bingo' } as const;

    const actual = [{ ...base, silent: true }, { ...base }, { ...base, silent: true }].reduce<
      CreatedFetchRequest[] | undefined
    >(mergeFetchRequests, undefined);

    expect(actual).toEqual([base]);
  });

  it.each([
    ['only the first request has one', 'First', undefined, 'First'],
    ['only the second request has one', undefined, 'Second', 'Second'],
    ['both requests have one', 'First', 'Second', 'Second'],
    ['the second request has an empty one', 'First', '', 'First'],
  ])('keeps the latest onFailSuggestion when %s', (_, first, second, expected) => {
    const request: CreatedFetchRequest = {
      type: 'fetch',
      url: 'https://create.bingo',
    };

    const actual = mergeFetchRequests([{ ...request, ...(first && { onFailSuggestion: first }) }], {
      ...request,
      ...(second !== undefined && { onFailSuggestion: second }),
    });

    expect(actual).toEqual([{ ...request, onFailSuggestion: expected }]);
  });
});
