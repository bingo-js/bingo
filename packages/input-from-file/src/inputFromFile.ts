import { type AnyShape, createInput, type InputWithProps } from 'bingo';
import { z } from 'zod';

export interface InputFromFilePropsShape extends AnyShape {
  filePath: z.ZodString;
}

export interface InputFromFileProps {
  filePath: string;
}

export const inputFromFile: InputWithProps<
  Promise<string | Error>,
  InputFromFilePropsShape
> = createInput({
  props: {
    filePath: z.string(),
  },
  produce: async ({ props, fs }) => {
    try {
      return await fs.readFile(props.filePath);
    } catch (error) {
      return error instanceof Error ? error : new Error(error as string);
    }
  },
});
