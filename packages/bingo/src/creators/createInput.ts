import { z } from 'zod';

import type {
  Input,
  InputContextWithoutProps,
  InputContextWithProps,
  InputProducerWithoutProps,
  InputProducerWithProps,
} from '../types/inputs.ts';
import type { AnyShape, InferredObject } from '../types/shapes.ts';

/**
 * Definition for creating a new Input that might have props defined.
 * @see {@link createInput}
 * @see {@link https://create.bingo/build/apis/create-input}
 */
export type InputDefinition<
  Result,
  PropsShape extends AnyShape | undefined = undefined,
> = PropsShape extends object
  ? InputDefinitionWithProps<Result, PropsShape>
  : InputDefinitionWithoutProps<Result>;

/**
 * Definition for creating a new Input that has props defined.
 * @see {@link createInput}
 * @see {@link https://create.bingo/build/apis/create-input}
 */
export interface InputDefinitionWithProps<Result, PropsShape extends AnyShape> {
  props: PropsShape;
  produce: InputProducerWithProps<Result, PropsShape>;
}

/**
 * Definition for creating a new Input that does not have props defined.
 * @see {@link createInput}
 * @see {@link https://create.bingo/build/apis/create-input}
 */
export interface InputDefinitionWithoutProps<Result> {
  produce: InputProducerWithoutProps<Result>;
}

const isDefinitionWithProps = (definition: object): definition is Record<'props', unknown> => {
  return 'props' in definition;
};

/**
 * Creates a new Input.
 * @see {@link https://create.bingo/build/apis/create-input}
 */
export function createInput<Result, PropsShape extends AnyShape | undefined = undefined>(
  inputDefinition: InputDefinition<Result, PropsShape>,
): Input<Result, PropsShape> {
  if (!isDefinitionWithProps(inputDefinition)) {
    return ((context: InputContextWithoutProps) => {
      return inputDefinition.produce(context);
    }) as Input<Result, PropsShape>;
  }

  const propsShape = z.object(inputDefinition.props);

  function input(context: InputContextWithProps<InferredObject<NonNullable<PropsShape>>>) {
    return inputDefinition.produce({
      ...context,
      props: propsShape.parse(context.props),
    });
  }

  input.props = inputDefinition.props;

  return input as Input<Result, PropsShape>;
}
