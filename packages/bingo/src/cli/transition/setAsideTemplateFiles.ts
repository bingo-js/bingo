import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import path from 'node:path';

import * as prompts from '@clack/prompts';

import { toError } from '../../errors/toError.ts';
import { tryCatchSafeSync } from '../../utils/tryCatch.ts';
import type { ClackDisplay } from '../display/createClackDisplay.ts';

export interface SetAsideFiles {
  discard: () => Promise<void>;

  /**
   * Puts the files and tags back, unless they've already been discarded or restored.
   */
  restore: () => void;
}

/**
 * Clears a directory's files and its repository's tags by moving them into its Git directory.
 * They're put back if the process exits before they're discarded.
 */
export const setAsideTemplateFiles = async (
  directory: string,
  display: Pick<ClackDisplay, 'logError'>,
): Promise<SetAsideFiles> => {
  const cwd = path.resolve(directory);
  const children = await fs.promises.readdir(cwd);
  const [workingChild] = path
    .relative(fs.realpathSync.native(cwd), fs.realpathSync.native(process.cwd()))
    .split(path.sep);
  const gitDirectory = runGit(cwd, ['rev-parse', '--absolute-git-dir']).trimEnd();
  const tags = listTags(cwd);

  const asidePath = fs.mkdtempSync(path.join(gitDirectory, 'bingo-cleared-'));
  const filesPath = path.join(asidePath, 'files');
  let settled = false;

  const settle = () => {
    settled = true;
    process.off('exit', restore);
  };

  const restore = () => {
    if (settled) {
      return;
    }
    settle();

    const failures: string[] = [];
    const attempt = (name: string, task: () => void) => {
      try {
        task();
      } catch (error) {
        failures.push(`- ${name}: ${toError(error).message}`);
      }
    };

    for (const child of fs.readdirSync(filesPath)) {
      attempt(child, () => {
        const target = path.join(cwd, child);
        if (fs.lstatSync(target, { throwIfNoEntry: false })) {
          throw new Error('something else is there now');
        }
        move(path.join(filesPath, child), target);
      });
    }

    attempt('Git tags', () => {
      const existing = new Set(listTags(cwd));
      const missing = tags.filter((tag) => !existing.has(tag));
      updateTags(cwd, 'create', missing);
    });

    if (failures.length) {
      display.logError(
        new Error(
          [`Some cleared files could not be restored. They are in ${asidePath}:`, ...failures].join(
            '\n',
          ),
        ),
      );
      return;
    }

    tryCatchSafeSync(() => {
      fs.rmSync(asidePath, { recursive: true });
    });
    prompts.log.step('Restored cleared files');
  };

  fs.mkdirSync(filesPath);
  // If the process is killed, the tags can be recovered with git update-ref --stdin.
  fs.writeFileSync(path.join(asidePath, 'tags'), formatTagUpdates('create', tags));

  try {
    // Nothing here can be asynchronous, or the process could exit with it half done.
    for (const child of children) {
      if (child !== '.git') {
        const [from, to] = [path.join(cwd, child), path.join(filesPath, child)];

        // Renaming the current working directory would also move what relative paths refer to.
        if (child === workingChild) {
          copyAndDelete(from, to);
        } else {
          move(from, to);
        }
      }
    }
  } catch (error) {
    restore();
    throw error;
  }

  tryCatchSafeSync(() => {
    updateTags(cwd, 'delete', tags);
  });

  process.on('exit', restore);

  return {
    discard: async () => {
      settle();

      try {
        await fs.promises.rm(asidePath, { force: true, recursive: true });
      } catch (error) {
        prompts.log.warn(`Could not delete ${asidePath}: ${toError(error).message}`);
      }
    },
    restore,
  };
};

const listTags = (cwd: string) =>
  runGit(cwd, ['for-each-ref', '--format=%(refname) %(objectname)', 'refs/tags'])
    .split('\n')
    .filter(Boolean);

const formatTagUpdates = (command: 'create' | 'delete', tags: string[]) =>
  tags.map((tag) => `${command} ${tag}\n`).join('');

const updateTags = (cwd: string, command: 'create' | 'delete', tags: string[]) => {
  if (tags.length) {
    runGit(cwd, ['update-ref', '--no-deref', '--stdin'], formatTagUpdates(command, tags));
  }
};

const move = (from: string, to: string) => {
  try {
    fs.renameSync(from, to);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EXDEV') {
      throw error;
    }
    copyAndDelete(from, to);
  }
};

const copyOptions = { preserveTimestamps: true, recursive: true, verbatimSymlinks: true };

const copyAndDelete = (from: string, to: string) => {
  try {
    // cpSync can't copy a symlink whose target doesn't exist, such as if it's already been moved.
    if (fs.lstatSync(from).isSymbolicLink()) {
      fs.symlinkSync(fs.readlinkSync(from), to);
    } else {
      fs.cpSync(from, to, copyOptions);
    }
  } catch (error) {
    fs.rmSync(to, { force: true, recursive: true });
    throw error;
  }

  try {
    fs.rmSync(from, { recursive: true });
  } catch (error) {
    // Some of it might have been deleted, so put back only what's missing.
    fs.cpSync(to, from, { ...copyOptions, force: false });
    fs.rmSync(to, { force: true, recursive: true });
    throw error;
  }
};

/**
 * Runs synchronously because process exit listeners can't wait for anything asynchronous.
 */
const runGit = (cwd: string, args: string[], input?: string) => {
  const { error, status, stderr, stdout } = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    input,
    maxBuffer: Infinity,
  });

  if (error) {
    throw error;
  }
  if (status !== 0) {
    throw new Error(stderr.trim());
  }

  return stdout;
};
