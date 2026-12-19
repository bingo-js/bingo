import { beforeEach, describe, expect, it, vi } from 'vitest';

import { cliStatuses } from '../status.ts';
import { runInsideClackDisplay } from './runInsideClackDisplay.ts';
import { runSpinnerTask } from './runSpinnerTask.ts';

const mockLogError = vi.fn();

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  log: {
    get error() {
      return mockLogError;
    },
  },
  spinner: () => ({
    cancel: vi.fn(),
    start: vi.fn(),
  }),
}));

const mockLogOutro = vi.fn();

vi.mock('../loggers/logOutro.ts', () => ({
  get logOutro() {
    return mockLogOutro;
  },
}));

const createError = (stackLines: string[] = []) => {
  const error = new Error('Oh no!');
  Object.defineProperty(error, 'stack', { value: ['Error: Oh no!', ...stackLines].join('\n') });
  return error;
};

const templatePackageData = { name: 'create-example', version: '1.2.3' };

describe(runInsideClackDisplay, () => {
  beforeEach(() => {
    vi.stubEnv('DEBUG', undefined);
  });

  it('returns the status without logging when the runner resolves with a status', async () => {
    const actual = await runInsideClackDisplay(templatePackageData, () =>
      Promise.resolve(cliStatuses.error),
    );

    expect(actual).toBe(cliStatuses.error);
    expect(mockLogError).not.toHaveBeenCalled();
    expect(mockLogOutro).not.toHaveBeenCalled();
  });

  it('logs the outro without an error when the runner succeeds', async () => {
    const actual = await runInsideClackDisplay(templatePackageData, () =>
      Promise.resolve({ outro: 'Bye!', status: cliStatuses.success }),
    );

    expect(actual).toBe(cliStatuses.success);
    expect(mockLogError).not.toHaveBeenCalled();
    expect(mockLogOutro).toHaveBeenCalledWith('Bye!', expect.objectContaining({ items: {} }));
  });

  it('passes item errors and the template package name to the outro', async () => {
    const error = createError();

    await runInsideClackDisplay(templatePackageData, (display) => {
      display.item('request', 'abc', { error });
      return Promise.resolve({ outro: 'Bye!', status: cliStatuses.success });
    });

    expect(mockLogOutro).toHaveBeenCalledWith(
      'Bye!',
      expect.objectContaining({ from: 'create-example', items: { request: { abc: { error } } } }),
    );
  });

  it('logs the error when the runner resolves with one', async () => {
    const actual = await runInsideClackDisplay(templatePackageData, () =>
      Promise.resolve({ error: createError(), status: cliStatuses.error }),
    );

    expect(actual).toBe(cliStatuses.error);
    expect(mockLogError.mock.calls).toEqual([['Error: Oh no!']]);
  });

  it('logs the error when the runner rejects', async () => {
    const actual = await runInsideClackDisplay(templatePackageData, () =>
      Promise.reject(createError()),
    );

    expect(actual).toBe(cliStatuses.error);
    expect(mockLogError.mock.calls).toEqual([['Error: Oh no!']]);
    expect(mockLogOutro).toHaveBeenCalled();
  });

  it('only logs the error once when a spinner task already logged it', async () => {
    const error = createError();

    await runInsideClackDisplay(templatePackageData, async (display) => {
      await runSpinnerTask(display, 'Running', 'Ran', () => Promise.reject(error));
      return { error, status: cliStatuses.error };
    });

    expect(mockLogError.mock.calls).toEqual([['Error: Oh no!']]);
  });

  it.each([
    ['create-example', true],
    ['bingo', false],
  ])(
    'when the display is for %s, shows stack frames from that package: %s',
    async (name, expected) => {
      const frame = `    at run (/node_modules/${name}/index.js:1:2)`;

      await runInsideClackDisplay({ name, version: '1.2.3' }, () =>
        Promise.resolve({ error: createError([frame]), status: cliStatuses.error }),
      );

      const [[message]] = mockLogError.mock.calls as [[string]];

      expect(message.includes(`at run (${name}/index.js:1:2)`)).toBe(expected);
    },
  );
});
