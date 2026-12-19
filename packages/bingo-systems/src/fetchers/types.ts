import type { Octokit } from 'octokit';

export type GitHubFetcher = Octokit;

/**
 * APIs to send network requests.
 */
export interface SystemFetchers {
  /**
   * Standard fetch function to send requests.
   * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API}
   */
  fetch: typeof fetch;

  /**
   * Octokit.js instance wrapping the same `fetch` function, if authenticated.
   * @see {@link https://octokit.github.io/rest.js}
   */
  octokit: GitHubFetcher | undefined;
}
