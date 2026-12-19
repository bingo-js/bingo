import { type AnyShape, createInput, type InputWithProps } from 'bingo';
import { z } from 'zod';

import { fetchInit } from './fetchInit.ts';

export interface InputFromFetchPropsShape extends AnyShape {
  init: z.ZodOptional<z.ZodType<RequestInit>>;
  resource: z.ZodString;
}

export interface InputFromFetchProps {
  init?: RequestInit | undefined;
  resource: string;
}

export const inputFromFetch: InputWithProps<
  Promise<Response | Error | undefined>,
  InputFromFetchPropsShape
> = createInput({
  props: {
    init: fetchInit.optional(),
    resource: z.string(),
  },
  produce: async ({ props, fetchers, offline }) => {
    if (offline) {
      return undefined;
    }

    try {
      return await fetchers.fetch(props.resource, props.init);
    } catch (error) {
      return error as Error;
    }
  },
});
