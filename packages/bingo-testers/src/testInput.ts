import type {
  AnyShape,
  InferredObject,
  Input,
  InputContextWithoutProps,
  InputContextWithProps,
  InputProducerWithProps,
  ProvidedInputProps,
  TakeInput,
} from 'bingo';

import { createMockSystems } from './createMockSystems.ts';
import type { MockSystemOptions } from './types.ts';

export interface InputContextSettingsWithProps<
  Props extends object,
> extends InputContextSettingsWithoutProps {
  props: Props;
}

export interface InputContextSettingsWithoutProps extends MockSystemOptions {
  take?: TakeInput;
}

/**
 * Runs the produce() of an Input whose result type depends on its props with mock systems.
 * @param input Input whose result type depends on its props.
 * @param settings Settings including values corresponding to the Input's props.
 */
export function testInput<
  const Props extends object,
  Result,
  Context extends InputContextWithoutProps = InputContextWithProps<Props>,
>(
  input: (context: Context) => Result,
  settings: InputContextSettingsWithProps<ProvidedInputProps<Props, Context>>,
): Result;

/**
 * Runs the produce() of an Input with mock systems.
 * @param input Input that may define a props schema.
 * @param settings Settings including any values corresponding to the Input's props schema.
 */
export function testInput<Result, PropsShape extends AnyShape>(
  input: Input<Result, PropsShape>,
  settings?: Partial<InputContextSettingsWithProps<InferredObject<PropsShape>>>,
): Result;
export function testInput(
  input: InputProducerWithProps<unknown, AnyShape>,
  settings: Partial<InputContextSettingsWithProps<InferredObject<AnyShape>>> = {},
): unknown {
  const { system, take } = createMockSystems(settings);

  return input({
    ...(settings as InputContextSettingsWithProps<InferredObject<AnyShape>>),
    ...system,
    take,
  });
}
