import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createTemplate } from '../../creators/createTemplate.ts';
import { promptForDirectory } from './promptForDirectory.ts';

const mockCancel = Symbol('cancel');
const mockText = vi.fn();
const mockWarn = vi.fn();

vi.mock('@clack/prompts', () => ({
  isCancel: (value: unknown) => value === mockCancel,
  get log() {
    return {
      warn: mockWarn,
    };
  },
  get text() {
    return mockText;
  },
}));

const mockMkdir = vi.fn();

vi.mock('node:fs/promises', () => ({
  get mkdir() {
    return mockMkdir;
  },
}));

const templateWithoutAbout = createTemplate({
  options: {},
  produce: vi.fn(),
});

const templateWithName = createTemplate({
  about: { name: 'Create Test Template' },
  options: {},
  produce: vi.fn(),
});

const mockValidateNewDirectory = vi.fn();

vi.mock('./validators.ts', () => ({
  get validateNewDirectory() {
    return mockValidateNewDirectory;
  },
}));

const requestedDirectory = 'my-app-requested';

describe(promptForDirectory, () => {
  beforeEach(() => {
    process.stdin.isTTY = true;
  });

  it('creates and returns the requested directory when it does not yet exist', async () => {
    mockValidateNewDirectory.mockReturnValueOnce(undefined);

    const directory = await promptForDirectory({
      requestedDirectory,
      template: templateWithoutAbout,
    });

    expect(directory).toBe(requestedDirectory);
    expect(mockMkdir).toHaveBeenCalledWith(requestedDirectory, {
      recursive: true,
    });
  });

  it('does not prompt with an initial value when the template has no name', async () => {
    const promptedDirectory = 'my-app-prompted';

    mockValidateNewDirectory.mockReturnValueOnce('Test complaint.').mockReturnValue(undefined);
    mockText.mockResolvedValueOnce(promptedDirectory);

    await promptForDirectory({
      requestedDirectory,
      template: templateWithoutAbout,
    });

    expect(mockText).toHaveBeenCalledWith({
      message: 'What will the directory and name of the repository be? (--directory)',
      validate: mockValidateNewDirectory,
    });
  });

  it('prompts with an initial value when the template has a name', async () => {
    const promptedDirectory = 'my-app-prompted';

    mockValidateNewDirectory.mockReturnValueOnce('Test complaint.').mockReturnValue(undefined);
    mockText.mockResolvedValueOnce(promptedDirectory);

    await promptForDirectory({
      requestedDirectory,
      template: templateWithName,
    });

    expect(mockText).toHaveBeenCalledWith({
      initialValue: 'my-test-template',
      message: 'What will the directory and name of the repository be? (--directory)',
      validate: mockValidateNewDirectory,
    });
  });

  it.each([
    ['create-typescript-app', 'my-typescript-app'],
    ['@angular/create', 'my-angular'],
    ['@angular/create-app', 'my-angular-app'],
    ['@scope/template', 'my-scope-template'],
  ])('prompts with an initial value for a template named %s', async (name, initialValue) => {
    mockValidateNewDirectory.mockReturnValue(undefined);
    mockText.mockResolvedValueOnce(initialValue);

    await promptForDirectory({
      template: createTemplate({
        about: { name },
        options: {},
        produce: vi.fn(),
      }),
    });

    expect(mockText).toHaveBeenCalledWith({
      initialValue,
      message: 'What will the directory and name of the repository be? (--directory)',
      validate: mockValidateNewDirectory,
    });
  });

  it('warns and returns the directory when the requested directory is invalid and the prompt succeeds', async () => {
    const promptedDirectory = 'my-app-prompted';

    mockValidateNewDirectory.mockReturnValueOnce('Test complaint.').mockReturnValue(undefined);
    mockText.mockResolvedValueOnce(promptedDirectory);

    const directory = await promptForDirectory({
      requestedDirectory,
      template: templateWithoutAbout,
    });

    expect(directory).toBe(promptedDirectory);
    expect(mockMkdir).toHaveBeenCalledWith(promptedDirectory, {
      recursive: true,
    });
    expect(mockWarn).toHaveBeenCalledWith("Can't set up in 'my-app-requested'. Test complaint.");
  });

  it('returns an error without prompting when the requested directory is invalid and there is no terminal', async () => {
    process.stdin.isTTY = false;
    mockValidateNewDirectory.mockReturnValueOnce('Test complaint.');

    const actual = await promptForDirectory({
      requestedDirectory,
      template: templateWithName,
    });

    expect(actual).toEqual(
      new Error(
        "Can't set up in 'my-app-requested'. Test complaint. Pass a different --directory.",
      ),
    );
    expect(mockMkdir).not.toHaveBeenCalled();
    expect(mockText).not.toHaveBeenCalled();
  });

  it('returns the prompted directory without warning when no directory exists and the prompt succeeds', async () => {
    const promptedDirectory = 'my-app-prompted';

    mockValidateNewDirectory.mockReturnValue(undefined);
    mockText.mockResolvedValueOnce(promptedDirectory);

    const directory = await promptForDirectory({
      template: templateWithoutAbout,
    });

    expect(directory).toBe(promptedDirectory);
    expect(mockMkdir).toHaveBeenCalledWith(promptedDirectory, {
      recursive: true,
    });
    expect(mockWarn).not.toHaveBeenCalled();
  });

  it('returns the cancellation when the requested directory exists and the prompt is cancelled', async () => {
    mockValidateNewDirectory.mockReturnValue(undefined);
    mockText.mockResolvedValueOnce(mockCancel);

    const directory = await promptForDirectory({
      template: templateWithoutAbout,
    });

    expect(directory).toBeUndefined();
    expect(mockMkdir).not.toHaveBeenCalled();
  });
});
