/**
 * Domain layer barrel export.
 *
 * The domain layer contains pure business logic with NO external dependencies.
 * All types and functions here are framework-agnostic and serializable.
 */

export {
  // Content
  type Frontmatter,
  type Content,
  type ContentId,
  type ContentCollection,
  ContentType,
  Visibility,
  createContentId,
  createContent,
  isPublic,
  isDraft,
  sortByPublished,
  filterByTag,
  filterByType,
} from './content.js';

export {
  // Identity
  type KeyPair,
  type PublicKeyInfo,
  type Actor,
  type Identity,
  type SignedObject,
  type PublicKeyMultibase,
  type Did,
  type WebFingerHandle,
  createDidFromPublicKey,
  publicKeyToMultibase,
  createWebFingerHandle,
  isValidSignedObject,
} from './identity.js';

export {
  // Repository
  type Repository,
  type Remote,
  type CommitInfo,
  type RepoFile,
  REPO_DIRS,
  CONTENT_DIRS,
  SOCIAL_DIRS,
  LOCAL_DIRS,
  RemoteType,
  createRepository,
  getRepoSection,
  isFederatedPath,
  isLocalPath,
  contentPathFromSlug,
  draftPathFromSlug,
} from './repository.js';

export {
  // Publication
  type PublicationRef,
  type PublicationSnapshot,
  type PublicationConfig,
  type ResolvedIdentity,
  FeedFormat,
  PublisherType,
  DiscoveryMethod,
  ALL_FEED_FORMATS,
  defaultPublicationConfig,
  createPublicationRef,
  createPublicationSnapshot,
} from './publication.js';