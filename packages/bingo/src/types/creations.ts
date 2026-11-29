import type { CreatedDirectory } from 'bingo-fs';
import type { CreatedRequest } from 'bingo-requests';

/**
 * A script to run to set up part of a repository's tooling.
 * Can be a rich object with multiple commands, or a single command string.
 */
export type CreatedScript = CreatedScriptWithOptions | string;

interface CreatedScriptBase {
  /**
   * Shell scripts to run within the phase, in order.
   */
  commands: string[];

  /**
   * What order, relative to any other command groups, to run in.
   */
  phase?: number;
}

/**
 * Commands to run to set up part of a repository's tooling, optionally with failure feedback.
 */
export type CreatedScriptWithOptions =
  | (CreatedScriptBase & {
      /**
       * Whether to skip logging errors if the script fails.
       */
      silent?: boolean;

      /**
       * A suggestion to include if any command in the script fails.
       */
      onFailSuggestion?: never;
    })
  | (CreatedScriptBase & {
      /**
       * Whether to skip logging errors if the script fails.
       */
      silent?: never;

      /**
       * A suggestion to include if any command in the script fails.
       */
      onFailSuggestion: string;
    });

/**
 * In-memory representation of a repository.
 * Creations are returned by template `produce()` functions to describe how to create a repository.
 * @see https://www.create.bingo/build/concepts/creations
 */
export interface Creation {
  /**
   * Files to write to disk.
   */
  files: CreatedDirectory;

  /**
   * Network requests to send to initialize repository API settings.
   */
  requests: CreatedRequest[];

  /**
   * Scripts to run after writing files to disk.
   */
  scripts: CreatedScript[];

  /**
   * Suggestions to hint in the CLI after running.
   */
  suggestions: string[];
}
