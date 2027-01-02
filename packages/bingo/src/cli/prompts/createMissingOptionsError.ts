/**
 * @returns An error for required options that can't be prompted for without a terminal.
 */
export const createMissingOptionsError = (names: string[]): Error => {
  const flags = names.map((name) => `--${name}`).join(', ');

  return new Error(
    `Missing required options: ${flags}. There's no terminal to prompt for them, so pass them as flags.`,
  );
};
