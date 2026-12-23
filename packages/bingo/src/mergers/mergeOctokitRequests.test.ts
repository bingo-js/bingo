import type { CreatedOctokitRequest } from 'bingo-requests';
import { describe, expect, it } from 'vitest';

import { mergeOctokitRequests } from './mergeOctokitRequests.ts';

const owner = 'test-owner';
const repo = 'test-repo';
const title = 'Test Title';

describe(mergeOctokitRequests, () => {
  it('returns the second request when there are no existing requests', () => {
    const second: CreatedOctokitRequest = {
      endpoint: 'POST /repos/{owner}/{repo}/labels',
      parameters: { name: '...', owner, repo },
      type: 'octokit',
    };

    const actual = mergeOctokitRequests([], second);

    expect(actual).toEqual([second]);
  });

  it('returns both requests when they have different endpoints', () => {
    const first: CreatedOctokitRequest = {
      endpoint: 'POST /repos/{owner}/{repo}/labels',
      parameters: { name: '...', owner, repo },
      type: 'octokit',
    };

    const second: CreatedOctokitRequest<'POST /repos/{owner}/{repo}/issues'> = {
      endpoint: 'POST /repos/{owner}/{repo}/issues',
      parameters: { owner, repo, title },
      type: 'octokit',
    };

    const actual = mergeOctokitRequests([first], second);

    expect(actual).toEqual([first, second]);
  });

  it('returns just the first request when a next request is identical', () => {
    const first: CreatedOctokitRequest = {
      endpoint: 'POST /repos/{owner}/{repo}/labels',
      parameters: { name: 'first', owner, repo },
      type: 'octokit',
    };

    const second = { ...first };

    const actual = mergeOctokitRequests([first], second);

    expect(actual).toEqual([first]);
  });

  it('returns a merged parameters version of the first request when a next request has the same endpoint and different data', () => {
    const first: CreatedOctokitRequest = {
      endpoint: 'POST /repos/{owner}/{repo}/labels',
      parameters: {
        description: 'First description.',
        name: 'first',
        owner,
        repo,
      },
      type: 'octokit',
    };

    const second: CreatedOctokitRequest = {
      endpoint: 'POST /repos/{owner}/{repo}/labels',
      parameters: { name: 'second', owner, repo },
      type: 'octokit',
    };

    const actual = mergeOctokitRequests([first], second);

    expect(actual).toEqual([
      {
        endpoint: 'POST /repos/{owner}/{repo}/labels',
        parameters: {
          description: 'First description.',
          name: 'second',
          owner,
          repo,
        },
        type: 'octokit',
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
    const base = {
      endpoint: 'POST /repos/{owner}/{repo}/labels',
      parameters: { name: '...', owner, repo },
      type: 'octokit',
    } as const;

    const actual = mergeOctokitRequests([{ ...base, silent: firstSilent }], {
      ...base,
      silent: secondSilent,
    });

    expect(actual).toEqual([{ ...base, ...(expected && { silent: expected }) }]);
  });

  it('is only silent after three merges when every request is silent', () => {
    const base = {
      endpoint: 'POST /repos/{owner}/{repo}/labels',
      parameters: { name: '...', owner, repo },
      type: 'octokit',
    } as const;

    const actual = [{ ...base, silent: true }, { ...base }, { ...base, silent: true }].reduce<
      CreatedOctokitRequest[] | undefined
    >(mergeOctokitRequests, undefined);

    expect(actual).toEqual([base]);
  });

  it.each([
    ['only the first request has one', 'First', undefined, 'First'],
    ['only the second request has one', undefined, 'Second', 'Second'],
    ['both requests have one', 'First', 'Second', 'Second'],
    ['the second request has an empty one', 'First', '', 'First'],
  ])('keeps the latest onFailSuggestion when %s', (_, first, second, expected) => {
    const request: CreatedOctokitRequest = {
      endpoint: 'POST /repos/{owner}/{repo}/labels',
      parameters: { name: '...', owner, repo },
      type: 'octokit',
    };

    const actual = mergeOctokitRequests(
      [{ ...request, ...(first && { onFailSuggestion: first }) }],
      { ...request, ...(second !== undefined && { onFailSuggestion: second }) },
    );

    expect(actual).toEqual([{ ...request, onFailSuggestion: expected }]);
  });
});
