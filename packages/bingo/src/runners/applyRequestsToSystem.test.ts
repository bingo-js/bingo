import type { WritingFileSystem } from 'bingo-systems';
import type { Octokit } from 'octokit';
import { describe, expect, it, vi } from 'vitest';

import { applyRequestsToSystem } from './applyRequestsToSystem.ts';

const mockGetRequestSender = vi.fn();

vi.mock('./getRequestSender.js', () => ({
  get getRequestSender() {
    return mockGetRequestSender;
  },
}));

const createStubSystem = () => ({
  directory: '',
  display: {
    item: vi.fn(),
    log: vi.fn(),
  },
  fetchers: {
    fetch: vi.fn(),
    octokit: {} as Octokit,
  },
  fs: {} as WritingFileSystem,
  runner: vi.fn(),
  take: vi.fn(),
});

describe(applyRequestsToSystem, () => {
  it('does not do anything when getRequestSender returns undefined', async () => {
    mockGetRequestSender.mockReturnValueOnce(undefined);

    const suggestions = await applyRequestsToSystem(
      [
        {
          onFailSuggestion: 'Send the request by hand.',
          type: 'fetch',
          url: 'https://example.com',
        },
      ],
      createStubSystem(),
    );

    expect(suggestions).toEqual([]);
  });

  it('does not display an error when a request does not reject', async () => {
    const id = 'abc';
    const send = vi.fn();
    const system = createStubSystem();

    mockGetRequestSender.mockReturnValueOnce({ id, send });

    await applyRequestsToSystem(
      [
        {
          type: 'fetch',
          url: 'https://example.com',
        },
      ],
      system,
    );

    expect(system.display.item.mock.calls).toEqual([
      ['request', id, { start: expect.any(Number) }],
      ['request', id, { end: expect.any(Number) }],
    ]);
  });

  it('does not display an error when a silent request rejects', async () => {
    const id = 'abc';
    const send = vi.fn().mockRejectedValueOnce(new Error('Oh no!'));
    const system = createStubSystem();

    mockGetRequestSender.mockReturnValueOnce({ id, send });

    await applyRequestsToSystem(
      [
        {
          silent: true,
          type: 'fetch',
          url: 'https://example.com',
        },
      ],
      system,
    );

    expect(system.display.item.mock.calls).toEqual([
      ['request', id, { start: expect.any(Number) }],
      ['request', id, { end: expect.any(Number) }],
    ]);
  });

  it('displays the error when a request rejects', async () => {
    const error = new Error('Oh no!');
    const id = 'abc';
    const send = vi.fn().mockRejectedValueOnce(error);
    const system = createStubSystem();

    mockGetRequestSender.mockReturnValueOnce({ id, send });

    await applyRequestsToSystem(
      [
        {
          type: 'fetch',
          url: 'https://example.com',
        },
      ],
      system,
    );

    expect(system.display.item.mock.calls).toEqual([
      ['request', id, { start: expect.any(Number) }],
      ['request', id, { error }],
      ['request', id, { end: expect.any(Number) }],
    ]);
  });

  it('returns the suggestion instead of displaying the error when a request with onFailSuggestion rejects', async () => {
    const id = 'abc';
    const send = vi.fn().mockRejectedValueOnce(new Error('Oh no!'));
    const system = createStubSystem();

    mockGetRequestSender.mockReturnValueOnce({ id, send });

    const suggestions = await applyRequestsToSystem(
      [
        {
          onFailSuggestion: 'Send the request by hand.',
          type: 'fetch',
          url: 'https://example.com',
        },
      ],
      system,
    );

    expect(suggestions).toEqual(['Send the request by hand.']);
    expect(system.display.item.mock.calls).toEqual([
      ['request', id, { start: expect.any(Number) }],
      ['request', id, { end: expect.any(Number) }],
    ]);
  });

  it('returns the suggestion when a silent request with onFailSuggestion rejects', async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error('Oh no!'));

    mockGetRequestSender.mockReturnValueOnce({ id: 'abc', send });

    const suggestions = await applyRequestsToSystem(
      [
        {
          onFailSuggestion: 'Send the request by hand.',
          silent: true,
          type: 'fetch',
          url: 'https://example.com',
        },
      ],
      createStubSystem(),
    );

    expect(suggestions).toEqual(['Send the request by hand.']);
  });

  it('does not return the suggestion when a request with onFailSuggestion does not reject', async () => {
    mockGetRequestSender.mockReturnValueOnce({ id: 'abc', send: vi.fn() });

    const suggestions = await applyRequestsToSystem(
      [
        {
          onFailSuggestion: 'Send the request by hand.',
          type: 'fetch',
          url: 'https://example.com',
        },
      ],
      createStubSystem(),
    );

    expect(suggestions).toEqual([]);
  });

  it('returns each distinct suggestion once, in request order, when multiple requests reject', async () => {
    const createRequest = (id: string, onFailSuggestion: string) => ({
      id,
      onFailSuggestion,
      type: 'fetch' as const,
      url: 'https://example.com',
    });

    mockGetRequestSender
      .mockReturnValueOnce({
        id: 'a',
        send: async () => {
          await new Promise((resolve) => setTimeout(resolve, 1));
          throw new Error('Oh no!');
        },
      })
      .mockReturnValueOnce({ id: 'b', send: vi.fn().mockRejectedValueOnce(new Error('Oh no!')) })
      .mockReturnValueOnce({ id: 'c', send: vi.fn().mockRejectedValueOnce(new Error('Oh no!')) });

    const suggestions = await applyRequestsToSystem(
      [
        createRequest('a', 'First suggestion.'),
        createRequest('b', 'Second suggestion.'),
        createRequest('c', 'First suggestion.'),
      ],
      createStubSystem(),
    );

    expect(suggestions).toEqual(['First suggestion.', 'Second suggestion.']);
  });
});
