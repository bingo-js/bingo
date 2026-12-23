import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createDisplay } from './createDisplay.ts';

const mockConsole = {
  error: vi.fn(),
  log: vi.fn(),
};

describe(createDisplay, () => {
  beforeEach(() => {
    Object.assign(console, mockConsole);
  });

  it('logs messages', () => {
    createDisplay().log('Hello!');

    expect(mockConsole.log.mock.calls).toEqual([['Hello!']]);
  });

  it('does not log items without an error', () => {
    createDisplay().item('request', 'abc', { start: 1 });

    expect(mockConsole.error).not.toHaveBeenCalled();
  });

  it('logs errors without the authorization header from their request', () => {
    const error = Object.assign(new Error('Oh no!'), {
      request: { headers: { authorization: 'token abc123' } },
    });

    createDisplay().item('request', 'my-request', { error });

    expect(mockConsole.error.mock.calls).toEqual([
      ['Error in', 'request', 'my-request', expect.stringContaining('Error: Oh no!')],
    ]);
    expect(String(mockConsole.error.mock.calls[0])).not.toContain('abc123');
  });
});
