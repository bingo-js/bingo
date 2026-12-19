export interface PartialRepositoryLocator {
  owner?: string;
  repository: string;
}

export type RepositoryVisibility = 'public' | 'private' | 'internal';
