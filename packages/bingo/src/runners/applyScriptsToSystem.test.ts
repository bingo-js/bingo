import { describe, expect, it, test, vi } from 'vitest';

import type { CreatedScriptWithOptions } from '../types/creations.ts';
import { applyScriptsToSystem, scriptStatus } from './applyScriptsToSystem.ts';

const createStubSystem = () => ({
  display: {
    item: vi.fn(),
    log: vi.fn(),
  },
  runner: vi.fn(),
});

describe(applyScriptsToSystem, () => {
  it('returns a script suggestion once when any command in the group fails', async () => {
    const system = createStubSystem();
    system.runner.mockReturnValueOnce(new Error('Oh no!')).mockReturnValueOnce(undefined);
    const script = {
      commands: ['first', 'second'],
      onFailSuggestion: 'Run the setup command again.',
    } satisfies CreatedScriptWithOptions;

    await expect(applyScriptsToSystem([script], system)).resolves.toEqual([
      { status: scriptStatus.error, suggestion: 'Run the setup command again.' },
    ]);

    expect(system.runner.mock.calls).toEqual([['first'], ['second']]);
    expect(system.display.item.mock.calls).toEqual([
      ['script', 'first', { start: expect.any(Number) }],
      ['script', 'first', { end: expect.any(Number) }],
      ['script', 'second', { start: expect.any(Number) }],
      ['script', 'second', { end: expect.any(Number) }],
    ]);
  });

  it('displays the error when a standalone command results in an error', async () => {
    const command = 'abc';
    const error = new Error('Oh no!');

    const system = createStubSystem();
    system.runner.mockReturnValueOnce(error);

    await expect(applyScriptsToSystem([command], system)).resolves.toEqual([
      { status: scriptStatus.error },
    ]);

    expect(system.display.item.mock.calls).toEqual([
      ['script', command, { start: expect.any(Number) }],
      ['script', command, { end: expect.any(Number) }],
      ['script', command, { error }],
    ]);
  });

  it('displays the raw command output when a failing command printed output', async () => {
    const command = 'abc';
    const error = Object.assign(new Error('Oh no!'), {
      shortMessage: 'Command failed with exit code 1: abc',
      stderr: '\u{1B}[31moh\u{1B}[39m',
      stdout: '\u{1B}[32mno\u{1B}[39m',
    });

    const system = createStubSystem();
    system.runner.mockReturnValueOnce(error);

    await expect(applyScriptsToSystem([command], system)).resolves.toEqual([
      { status: scriptStatus.error },
    ]);

    expect(system.display.item.mock.calls).toEqual([
      ['script', command, { start: expect.any(Number) }],
      ['script', command, { end: expect.any(Number) }],
      [
        'script',
        command,
        {
          error:
            'Command failed with exit code 1: abc\n\n\u{1B}[31moh\u{1B}[39m\n\n\u{1B}[32mno\u{1B}[39m',
        },
      ],
    ]);
  });

  it('displays the error when a phased command without the silent option results in an error', async () => {
    const command = 'abc';
    const error = new Error('Oh no!');

    const system = createStubSystem();
    system.runner.mockReturnValueOnce(error);

    await expect(
      applyScriptsToSystem([{ commands: [command], phase: 0 }], system),
    ).resolves.toEqual([{ status: scriptStatus.error }]);

    expect(system.display.item.mock.calls).toEqual([
      ['script', command, { start: expect.any(Number) }],
      ['script', command, { end: expect.any(Number) }],
      ['script', command, { error }],
    ]);
  });

  it('does not display the error when a phased command with silent: true results in an error', async () => {
    const command = 'abc';
    const error = new Error('Oh no!');

    const system = createStubSystem();
    system.runner.mockReturnValueOnce(error);

    await expect(
      applyScriptsToSystem([{ commands: [command], phase: 0, silent: true }], system),
    ).resolves.toEqual([{ status: scriptStatus.error }]);

    expect(system.display.item.mock.calls).toEqual([
      ['script', command, { start: expect.any(Number) }],
      ['script', command, { end: expect.any(Number) }],
    ]);
  });

  it('runs phase commands in different phases in order of phase', async () => {
    const scripts = [
      { commands: ['c', 'd'], phase: 1 },
      { commands: ['a', 'b'], phase: 0 },
    ];
    const system = createStubSystem();

    await expect(applyScriptsToSystem(scripts, system)).resolves.toEqual([
      { status: scriptStatus.success },
      { status: scriptStatus.success },
    ]);

    expect(system.runner.mock.calls).toEqual([['a'], ['b'], ['c'], ['d']]);
  });

  it('runs phases in ascending numeric order, then scripts without a phase', async () => {
    const scripts = [
      { commands: ['no phase'] },
      { commands: ['10'], phase: 10 },
      { commands: ['2'], phase: 2 },
      { commands: ['-1'], phase: -1 },
      { commands: ['-2'], phase: -2 },
    ];
    const system = createStubSystem();

    await applyScriptsToSystem(scripts, system);

    expect(system.runner.mock.calls).toEqual([['-2'], ['-1'], ['2'], ['10'], ['no phase']]);
  });

  it('runs phase commands in the same phase in series', async () => {
    const scripts = [
      { commands: ['a', 'b'], phase: 0 },
      { commands: ['c', 'd'], phase: 0 },
    ];
    const system = createStubSystem();

    await expect(applyScriptsToSystem(scripts, system)).resolves.toEqual([
      { status: scriptStatus.success },
      { status: scriptStatus.success },
    ]);

    expect(system.runner.mock.calls).toEqual([['a'], ['c'], ['b'], ['d']]);
  });

  it('runs out-of-phase commands in parallel to phase commands when they exist', async () => {
    const scripts = ['a', { commands: ['b', 'd'], phase: 0 }, 'd'];
    const system = createStubSystem();

    await expect(applyScriptsToSystem(scripts, system)).resolves.toEqual([
      { status: scriptStatus.success },
      { status: scriptStatus.success },
      { status: scriptStatus.success },
    ]);

    expect(system.runner.mock.calls).toEqual([['a'], ['d'], ['b'], ['d']]);
  });

  test('mixed phase commands', async () => {
    const scripts = [
      { commands: ['a', 'b'], phase: 2 },
      { commands: ['c', 'd', 'e'], phase: 1 },
      { commands: ['f', 'g'], phase: 1 },
      { commands: ['h'], phase: 0 },
    ];
    const system = createStubSystem();

    await expect(applyScriptsToSystem(scripts, system)).resolves.toEqual([
      { status: scriptStatus.success },
      { status: scriptStatus.success },
      { status: scriptStatus.success },
      { status: scriptStatus.success },
    ]);

    expect(system.runner.mock.calls).toEqual([
      ['h'],
      ['c'],
      ['f'],
      ['d'],
      ['g'],
      ['e'],
      ['a'],
      ['b'],
    ]);
  });
});
