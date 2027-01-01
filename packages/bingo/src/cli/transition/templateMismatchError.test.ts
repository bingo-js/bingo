import { describe, expect, it, vi } from 'vitest';

import { createTemplate } from '../../creators/createTemplate.ts';
import { templateMismatchError } from './templateMismatchError.ts';

const templateAnonymousA = createTemplate({
  produce: vi.fn(),
});

const templateAnonymousB = createTemplate({
  produce: vi.fn(),
});

const templateNamedA = createTemplate({
  about: { name: 'A' },
  produce: vi.fn(),
});

const templateNamedB = createTemplate({
  about: { name: 'B' },
  produce: vi.fn(),
});

describe(templateMismatchError, () => {
  it('returns a fully named error when both templates have names', () => {
    const actual = templateMismatchError(templateNamedA, templateNamedB);

    expect(actual).toEqual(
      new Error(`Config file template A is not the same as running template B.`),
    );
  });

  it('returns a fully anonymous error when both templates are anonymous', () => {
    const actual = templateMismatchError(templateAnonymousA, templateAnonymousB);

    expect(actual).toEqual(
      new Error(
        `Config file and running template are mismatched and do not have identifying names.`,
      ),
    );
  });

  it('returns a mixed error when the config template is anonymous and the running template is named', () => {
    const actual = templateMismatchError(templateAnonymousA, templateNamedB);

    expect(actual).toEqual(
      new Error(`Config file template (anonymous) is not the same as running template B.`),
    );
  });

  it('returns a mixed error when the config template is named and the running template is anonymous', () => {
    const actual = templateMismatchError(templateNamedA, templateAnonymousB);

    expect(actual).toEqual(
      new Error(`Config file template A is not the same as running template (anonymous).`),
    );
  });

  it('returns a general error when both templates have the same name and packages are not provided', () => {
    const actual = templateMismatchError(templateNamedA, { ...templateNamedA });

    expect(actual).toEqual(
      new Error(
        `Config file and running template have the same name, A, but are not the same object. Are there multiple template versions?`,
      ),
    );
  });

  it('returns an error with both versions when the installed version is known', () => {
    const actual = templateMismatchError(
      templateNamedA,
      { ...templateNamedA },
      {
        configFile: 'create-a.config.js',
        installedVersion: '1.0.0',
        running: { name: 'create-a', version: '2.0.0' },
      },
    );

    expect(actual.message).toBe(
      [
        'Config file create-a.config.js uses create-a@1.0.0, but the running version is 2.0.0.',
        'Either:',
        '- Run the installed version, such as with: npx create-a',
        '- Install create-a@2.0.0 in the repository, then re-run',
      ].join('\n'),
    );
  });

  it('returns an error saying the version is undetermined when the installed version is unknown', () => {
    const actual = templateMismatchError(
      templateNamedA,
      { ...templateNamedA },
      {
        configFile: 'create-a.config.js',
        installedVersion: undefined,
        running: { name: 'create-a', version: '2.0.0' },
      },
    );

    expect(actual.message).toContain(
      `Config file create-a.config.js uses a separate copy of create-a, and it couldn't be determined whether it's the same version as the running one, 2.0.0.`,
    );
  });
});
