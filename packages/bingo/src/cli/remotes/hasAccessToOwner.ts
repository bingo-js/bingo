import { type GitHubFetcher, GitHubRequestError } from 'bingo-systems';

// Only a definitive 404 proves a lack of access. Other failures, such as a token
// without the read:org scope, defer to repository creation to report the reason.
export const hasAccessToOwner = async (
  ghFetcher: GitHubFetcher,
  owner: string,
): Promise<boolean> => {
  try {
    const { data: user } = await ghFetcher.request('GET /user');
    if (user.login.toLowerCase() === owner.toLowerCase()) {
      return true;
    }
  } catch {
    return true;
  }

  try {
    const { data: membership } = await ghFetcher.request('GET /user/memberships/orgs/{org}', {
      org: owner,
    });

    return membership.state === 'active';
  } catch (error) {
    return !(error instanceof GitHubRequestError && error.status === 404);
  }
};
