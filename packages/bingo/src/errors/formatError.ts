import { fileURLToPath } from 'node:url';
import { styleText } from 'node:util';

import { describeNonError } from './describeNonError.ts';
import { isError } from './isError.ts';

export interface FormatErrorSettings {
  /**
   * Package whose stack frames are shown even inside node_modules: the running template.
   */
  from?: string | undefined;

  /**
   * Where the result will be written, for detecting color support.
   */
  stream?: NodeJS.WritableStream;
}

interface FormatContext {
  debug: boolean;
  from: string | undefined;
  hiddenFrames: number;
  remainingErrors: number;
  seen: Set<unknown>;
  stream: NodeJS.WritableStream;
}

interface Issue {
  errors?: Issue[][];
  message: string;
  path: PropertyKey[];
}

const maxErrors = 10;
const maxFrames = 3;

/**
 * Creates a concise description of an error, its causes, and its most relevant stack frames.
 * Only known-safe properties are included, as others may contain secrets.
 * For example, GitHub request errors include the request's authorization header.
 */
export const formatError = (
  error: unknown,
  { from, stream = process.stdout }: FormatErrorSettings = {},
): string => {
  const context: FormatContext = {
    debug: /(?:^|[\s,])(?:\*|bingo)(?:$|[\s,:*])/.test(process.env.DEBUG ?? ''),
    from,
    hiddenFrames: 0,
    remainingErrors: maxErrors,
    seen: new Set(),
    stream,
  };

  try {
    const lines = formatLines(error, context);

    if (context.hiddenFrames) {
      lines.push(dim('(set DEBUG=bingo to show full stack traces)', context));
    }

    return lines.join('\n');
  } catch {
    // Displaying a failure should never cause another one, such as from a throwing getter.
    return describeNonError(error);
  }
};

const dim = (text: string, { stream }: FormatContext) => styleText('dim', text, { stream });

const formatLines = (error: unknown, context: FormatContext): string[] => {
  context.remainingErrors -= 1;

  if (!isError(error)) {
    return describeNonError(error).split('\n');
  }

  if (context.seen.has(error)) {
    return [`${getHeading(error)} (already shown)`];
  }

  context.seen.add(error);

  const { cause } = error;
  const hasCause = cause !== undefined && cause !== null;
  const showCause = hasCause && context.remainingErrors > 0;

  // Errors re-created with only the same message have nothing to add to their cause.
  if (
    showCause &&
    isError(cause) &&
    cause.message === error.message &&
    !('errors' in error) &&
    !getCode(error)
  ) {
    return formatLines(cause, context);
  }

  const lines = [
    ...getDescription(error, showCause ? cause : undefined),
    ...getFrames(error, context).map((frame) => dim(`    ${frame}`, context)),
  ];

  if ('errors' in error && Array.isArray(error.errors)) {
    for (const [index, inner] of error.errors.entries()) {
      if (context.remainingErrors <= 0) {
        lines.push(`  (${(error.errors.length - index).toString()} more not shown)`);
        break;
      }

      const [first, ...rest] = formatLines(inner, context);
      lines.push(`  - ${first}`, ...rest.map((line) => `    ${line}`));
    }
  }

  if (hasCause && context.remainingErrors > 0) {
    const [first, ...rest] = formatLines(cause, context);
    lines.push(`Caused by: ${first}`, ...rest);
  } else if (hasCause) {
    lines.push('(further causes not shown)');
  }

  return lines;
};

const getDescription = (error: Error, cause: unknown): string[] => {
  if (error.name === 'ZodError' && 'issues' in error && (error.issues as Issue[]).length) {
    return [`${error.name}:`, ...getIssueLines(error.issues as Issue[])];
  }

  const causeMessage = isError(cause) ? cause.message : cause;
  const suffix = causeMessage && typeof causeMessage === 'string' ? `: ${causeMessage}` : undefined;
  const message =
    suffix && error.message.endsWith(suffix)
      ? error.message.slice(0, -suffix.length)
      : error.message;

  const code = getCode(error);

  return `${getHeading({ message, name: error.name })}${
    code && !message.includes(code) ? ` (${code})` : ''
  }`.split('\n');
};

const getHeading = ({ message, name }: Pick<Error, 'message' | 'name'>) =>
  message ? `${name}: ${message}` : name;

const getCode = (error: Error): string | undefined => {
  if ('code' in error && typeof error.code === 'string') {
    return error.code;
  }

  return 'status' in error && typeof error.status === 'number'
    ? error.status.toString()
    : undefined;
};

const getIssueLines = (issues: Issue[], parentPath: PropertyKey[] = []): string[] => [
  ...new Set(
    issues.flatMap((issue) => {
      const path = [...parentPath, ...issue.path];
      const nested = issue.errors?.flatMap((unionIssues) => getIssueLines(unionIssues, path));

      return nested?.length
        ? nested
        : [`  ${path.length ? `${path.map(String).join('.')}: ` : ''}${issue.message}`];
    }),
  ),
];

const getFrames = ({ message, stack }: Error, context: FormatContext): string[] => {
  if (typeof stack !== 'string') {
    return [];
  }

  // Messages may themselves contain stack traces, such as from the stderr of a failed script.
  const messageStart = message ? stack.indexOf(message) : -1;
  const frames = stack
    .slice(messageStart === -1 ? 0 : messageStart + message.length)
    .split('\n')
    .filter((line) => /^\s+at /.test(line))
    .map((line) => line.trim());

  if (context.debug) {
    return frames;
  }

  const shown = frames
    .map((frame) => getRelevantFrame(frame, context.from))
    .filter((frame) => frame !== undefined)
    .slice(0, maxFrames);

  context.hiddenFrames += frames.length - shown.length;

  return shown;
};

const getRelevantFrame = (frame: string, from: string | undefined): string | undefined => {
  const location = /(?:^at (?:async )?|\()((?:[^()]|\([^()]*\))+:\d+:\d+)\)?$/.exec(frame)?.[1];
  if (!location || location.startsWith('node:')) {
    return undefined;
  }

  const file = location.startsWith('file:') ? fileURLToPathSafe(location) : location;
  const installed = /^.*[\\/]node_modules[\\/](((?:@[^\\/]+[\\/])?[^\\/]+)[\\/].*)$/.exec(file);
  const isRelevant = !installed || installed[2].replace('\\', '/') === from;

  return isRelevant ? frame.replace(location, () => installed?.[1] ?? file) : undefined;
};

const fileURLToPathSafe = (url: string) => {
  try {
    return fileURLToPath(url);
  } catch {
    return url;
  }
};
