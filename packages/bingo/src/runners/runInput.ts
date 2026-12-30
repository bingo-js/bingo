import type { BingoSystem } from 'bingo-systems';

import { createDirectoryFileSystem } from '../contexts/createDirectoryFileSystem.ts';
import { createSystemContext } from '../contexts/createSystemContext.ts';
import type {
  Input,
  InputContextWithoutProps,
  InputContextWithProps,
  InputWithoutProps,
  ProvidedInputProps,
} from '../types/inputs.ts';
import type { AnyShape, InferredObject } from '../types/shapes.ts';

export interface RunInputSettings<Props extends object = object> extends Partial<BingoSystem> {
  props: Props;
  auth?: string;
  directory?: string;
  offline?: boolean;
}

/**
 * Runs the produce() of an Input whose result type depends on its props.
 * @param input Input whose result type depends on its props.
 * @param settings Settings including values corresponding to the Input's props.
 */
export function runInput<
  const Props extends object,
  Result,
  Context extends InputContextWithoutProps = InputContextWithProps<Props>,
>(
  input: (context: Context) => Result,
  settings: RunInputSettings<ProvidedInputProps<Props, Context>>,
): Result;

/**
 * Runs the produce() of an Input with props schema.
 * @param input Input that defines a props schema.
 * @param settings Settings including values corresponding to the Input's props schema.
 */
export function runInput<Result, PropsShape extends AnyShape>(
  input: Input<Result, PropsShape>,
  settings: RunInputSettings<InferredObject<PropsShape>>,
): Result;

/**
 * Runs the produce() of an Input without a props schema.
 * @param input Input that does not define a props schema.
 * @param settings Any settings to run the Input with.
 */
export function runInput<Result>(
  input: InputWithoutProps<Result>,
  settings?: Omit<RunInputSettings, 'props'>,
): Result;
export function runInput(
  input: (
    context: InputContextWithoutProps & {
      props: InferredObject<AnyShape> | undefined;
    },
  ) => unknown,
  settings: Partial<RunInputSettings<InferredObject<AnyShape>>> = {},
): unknown {
  const system = createSystemContext({
    directory: settings.directory ?? '.',
    ...settings,
  });

  return input({
    offline: settings.offline,
    props: settings.props,
    ...system,
    fs: createDirectoryFileSystem(system.fs, system.directory),
  });
}
