import { createInput, type InputWithProps } from 'bingo';
import {
  inputFromFile,
  type InputFromFileProps,
  type InputFromFilePropsShape,
} from 'input-from-file';

export type InputFromFileJsonProps = InputFromFileProps;
export type InputFromFileJsonPropsShape = InputFromFilePropsShape;

export const inputFromFileJson: InputWithProps<
  Promise<unknown>,
  InputFromFileJsonPropsShape
> = createInput({
  props: inputFromFile.props,
  produce: async ({ props, take }) => {
    const text = await take(inputFromFile, props);

    if (text instanceof Error) {
      return text;
    }

    try {
      return JSON.parse(text) as unknown;
    } catch (error) {
      return error;
    }
  },
});
