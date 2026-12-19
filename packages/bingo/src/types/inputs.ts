import type { ReadingFileSystem, SystemFetchers, SystemRunner } from 'bingo-systems';

import type { AnyShape, InferredObject } from './shapes.ts';

/**
 * An Input that might have props schema defined.
 * @template Result Return type from the Input's produce().
 * @template PropsShape Props schema, if the Input defines them.
 * @see {@link https://create.bingo/build/details/inputs}
 */
export type Input<
  Result,
  PropsShape extends AnyShape | undefined = undefined,
> = PropsShape extends AnyShape ? InputWithProps<Result, PropsShape> : InputWithoutProps<Result>;

/**
 * Shared helper functions and information passed to Inputs, including props.
 * @template Props Values as defined by the Input's props schema.
 * @see {@link https://create.bingo/build/details/contexts#input-contexts}
 */
export interface InputContextWithProps<Props extends object> extends InputContextWithoutProps {
  props: Props;
}

/**
 * Shared helper functions and information passed to Inputs.
 * @see {@link https://create.bingo/build/details/contexts#input-contexts}
 */
export interface InputContextWithoutProps {
  fetchers: SystemFetchers;

  /**
   * APIs to read from a file system.
   */
  fs: ReadingFileSystem;

  /**
   * Whether Bingo is being run in an "offline" mode.
   * @see {@link http://create.bingo/build/details/contexts#input-offline}
   */
  offline?: boolean;
  runner: SystemRunner;
  take: TakeInput;
}

/**
 * Producer function for an Input that defines a props schema.
 */
export type InputProducerWithProps<Result, PropsSchema extends AnyShape> = (
  context: InputContextWithProps<InferredObject<PropsSchema>>,
) => Result;

/**
 * Producer function for an Input that does not define a props schema.
 */
export type InputProducerWithoutProps<Result> = (context: InputContextWithoutProps) => Result;

/**
 * An Input that defines a props schema.
 * @see {@link https://create.bingo/build/details/inputs}
 */
export interface InputWithProps<Result, PropsSchema extends AnyShape> {
  (context: InputContextWithProps<InferredObject<PropsSchema>>): Result;
  props: PropsSchema;
}

/**
 * An Input that does not define a props schema.
 * @see {@link https://create.bingo/build/details/inputs}
 */
export type InputWithoutProps<Result> = (context: InputContextWithoutProps) => Result;

/**
 * Props provided to an Input, checked against the props expected by its context.
 * Resolves to never on mismatch so calls fall through to the props schema overload.
 * @template Props Values provided for the Input's props.
 * @template Context Input context expected by the Input.
 */
export type ProvidedInputProps<Props extends object, Context> =
  Context extends InputContextWithProps<infer Expected>
    ? Expected extends Props
      ? Props
      : never
    : never;

/**
 * Shared context function to run an Input.
 * @see {@link http://create.bingo/build/details/contexts#input-take}
 */
export interface TakeInput {
  /**
   * Runs the produce() of an Input whose result type depends on its props.
   * @param input Input whose result type depends on its props.
   * @param props Values corresponding to the Input's props.
   */
  <
    const Props extends object,
    Result,
    Context extends InputContextWithoutProps = InputContextWithProps<Props>,
  >(
    input: (context: Context) => Result,
    props: ProvidedInputProps<Props, Context>,
  ): Result;

  /**
   * Runs the produce() of an Input with props schema.
   * @param input Input that defines a props schema.
   * @param props Values corresponding to the Input's props schema.
   */
  <Result, PropsShape extends AnyShape>(
    input: InputWithProps<Result, PropsShape>,
    props: InferredObject<PropsShape>,
  ): Result;

  /**
   * Runs the produce() of an Input without a props schema.
   * @param input Input that does not define a props schema.
   */
  <Result>(input: InputWithoutProps<Result>): Result;
}
