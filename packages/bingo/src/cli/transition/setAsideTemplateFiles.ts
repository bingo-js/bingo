import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import path from 'node:path';

import * as prompts from '@clack/prompts';
import type { SystemRunner } from 'bingo-systems';

import { toError } from '../../errors/toError.ts';
import { tryCatchSafeSync } from '../../utils/tryCatch.ts';
import type { ClackDisplay } from '../display/createClackDisplay.ts';
import { clearLocalGitTags } from '../repository/clearLocalGitTags.ts';

export interface SetAsideFiles {
  /**
   * Permanently deletes the files and tags.
   */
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
  runner: SystemRunner,
): Promise<SetAsideFiles> => {
  const cwd = path.resolve(directory);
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
      if (missing.length) {
        runGit(cwd, ['update-ref', '--stdin'], `${missing.join('\n')}\n`);
      }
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
  fs.writeFileSync(path.join(asidePath, 'tags'), tags.map((tag) => `${tag}\n`).join(''));

  process.on('exit', restore);

  try {
    for (const child of fs.readdirSync(cwd)) {
      if (child !== '.git') {
        move(path.join(cwd, child), path.join(filesPath, child));
      }
    }

    await clearLocalGitTags(runner);
  } catch (error) {
    restore();
    throw error;
  }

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
  runGit(cwd, ['for-each-ref', '--format=create %(refname) %(objectname)', 'refs/tags'])
    .split('\n')
    .filter(Boolean);

/**
 * Renames a file or directory, or copies then deletes it if it's moving to a different file system.
 */
const move = (from: string, to: string) => {
  try {
    fs.renameSync(from, to);
    return;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EXDEV') {
      throw error;
    }
  }

  try {
    fs.cpSync(from, to, { preserveTimestamps: true, recursive: true, verbatimSymlinks: true });
  } catch (error) {
    fs.rmSync(to, { force: true, recursive: true });
    throw error;
  }

  fs.rmSync(from, { recursive: true });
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
