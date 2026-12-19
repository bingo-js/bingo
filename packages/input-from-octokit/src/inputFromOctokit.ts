import type { Endpoints, RequestParameters } from '@octokit/types';
import { createInput, type InputContextWithProps } from 'bingo';
import type { GitHubEndpoint } from 'bingo-requests';
import { z } from 'zod';

/**
 * Props for {@link inputFromOctokit}.
 * @template Endpoint GitHub API endpoint, such as `GET /repos/{owner}/{repo}/labels`.
 */
export interface InputFromOctokitProps<Endpoint extends GitHubEndpoint> {
  /**
   * Octokit endpoint to send to.
   */
  endpoint: Endpoint;

  /**
   * Parameter data to attach to the request.
   */
  options?: RequestParameters & WithReadonlyArrays<Endpoints[Endpoint]['parameters']>;
}

type WithReadonlyArrays<T> = T extends readonly (infer Item)[]
  ? readonly WithReadonlyArrays<Item>[]
  : T extends object
    ? { [Key in keyof T]: WithReadonlyArrays<T[Key]> }
    : T;

const inputFromOctokitProps: {
  endpoint: z.ZodString;
  options: z.ZodOptional<
    z.ZodType<{
      headers?: Record<string, number | string | undefined>;
      request?: Record<string, unknown>;
    }>
  >;
} = {
  endpoint: z.string(),
  options: z
    .looseObject({
      headers: z.record(z.string(), z.union([z.number(), z.string(), z.undefined()])).optional(),
      request: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
};

/**
 * Input that sends a GitHub API request with Octokit.
 */
export interface InputFromOctokit {
  <Endpoint extends GitHubEndpoint>(
    context: InputContextWithProps<InputFromOctokitProps<Endpoint>>,
  ): Promise<Endpoints[Endpoint]['response']['data'] | undefined>;
  props: typeof inputFromOctokitProps;
}

export const inputFromOctokit = createInput({
  props: inputFromOctokitProps,
  produce: async ({ props, fetchers, offline }): Promise<unknown> => {
    if (offline || !fetchers.octokit) {
      return undefined;
    }

    try {
      const response = await fetchers.octokit.request(props.endpoint, {
        ...props.options,
        headers: {
          'X-GitHub-Api-Version': '2022-11-28',
          ...props.options?.headers,
        },
        request: {
          retries: 0,
          ...props.options?.request,
        },
      });

      return response.data;
    } catch {
      return undefined;
    }
  },
}) as InputFromOctokit;
