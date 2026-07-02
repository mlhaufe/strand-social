/**
 * Application layer barrel export.
 *
 * The application layer contains use cases and port interfaces.
 * Use cases orchestrate domain logic by combining domain entities with port interfaces.
 * Port interfaces define what the application needs from the outside world.
 */

export type {
  GitPort,
  StoragePort,
  PublisherPort,
  ResolverPort,
  GeneratorPort,
  GeneratedFile,
} from './ports/index.js';

export { createPost } from './usecases/createPost.js';
export type { CreatePostInput, CreatePostOutput } from './usecases/createPost.js';

export { publishSite } from './usecases/publishSite.js';
export type { PublishSiteInput, PublishSiteOutput } from './usecases/publishSite.js';

export { generateFeeds } from './usecases/generateFeeds.js';
export type { GenerateFeedsInput, GenerateFeedsOutput } from './usecases/generateFeeds.js';

export { resolveIdentity } from './usecases/resolveIdentity.js';
export type { ResolveIdentityInput, ResolveIdentityOutput } from './usecases/resolveIdentity.js';

export { createIdentity } from './usecases/createIdentity.js';
export type { IdentityPort } from './usecases/createIdentity.js';