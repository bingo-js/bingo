import { type AnyShape, createInput, type InputWithProps, type SystemRunnerResult } from 'bingo';
import { z } from 'zod';

export interface InputFromScriptPropsShape extends AnyShape {
  command: z.ZodString;
}

export interface InputFromScriptProps {
  command: string;
}

export const inputFromScript: InputWithProps<
  Promise<SystemRunnerResult>,
  InputFromScriptPropsShape
> = createInput({
  props: {
    command: z.string(),
  },
  async produce({ props, runner }) {
    return await runner(props.command);
  },
});
