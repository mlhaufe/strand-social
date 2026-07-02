/**
 * Publication domain entities — pure business logic, no external dependencies.
 *
 * This module defines types related to publishing content:
 * - PublicationRef: a reference to published content (IPFS hash, URL, etc.)
 * - PublicationSnapshot: a snapshot of the entire published site at a point in time
 * - FeedFormat: the output formats the generator can produce
 *
 * Publication and Discovery are separate concerns:
 *   Publication = "push my repository to a remote"
 *   Discovery = "find someone else's repository"
 */

// ─── Feed Formats ─────────────────────────────────────────────────────────────

/**
 * The output formats the static generator can produce.
 * Each format is a projection of the same underlying content.
 */
export enum FeedFormat {
  /** HTML pages (blog index, individual posts, profile) */
  HTML = 'html',
  /** RSS 2.0 feed */
  RSS = 'rss',
  /** Atom feed */
  Atom = 'atom',
  /** JSON Feed */
  JSONFeed = 'jsonfeed',
  /** ActivityStreams OrderedCollection */
  ActivityStreams = 'activitystreams',
}

/**
 * All supported feed formats.
 */
export const ALL_FEED_FORMATS: FeedFormat[] = [
  FeedFormat.HTML,
  FeedFormat.RSS,
  FeedFormat.Atom,
  FeedFormat.JSONFeed,
  FeedFormat.ActivityStreams,
];

// ─── Publication Ref ─────────────────────────────────────────────────────────

/**
 * A reference to published content.
 * This is the result of a successful publication — it tells you
 * where the content can now be found.
 */
export interface PublicationRef {
  /** The format that was published */
  format: FeedFormat;
  /** The URL where the published content can be accessed */
  url: string;
  /** Timestamp of when the publication occurred */
  publishedAt: string;
  /** Optional hash/checksum for verification */
  hash?: string;
}

// ─── Publication Snapshot ─────────────────────────────────────────────────────

/**
 * A snapshot of the entire published site at a point in time.
 * Maps to a Git commit — the repository state at that commit
 * produces a specific set of publications.
 */
export interface PublicationSnapshot {
  /** The Git commit hash this snapshot was built from */
  commitHash: string;
  /** Timestamp of the snapshot */
  timestamp: string;
  /** All publication refs produced from this snapshot */
  refs: PublicationRef[];
  /** The base URL where the site is hosted */
  baseUrl: string;
}

// ─── Publication Config ──────────────────────────────────────────────────────

/**
 * Configuration for a publication target.
 * Determines where and how content gets published.
 */
export interface PublicationConfig {
  /** Human-readable name for this publication target */
  name: string;
  /** The type of publisher to use */
  type: PublisherType;
  /** Base URL where the published site will be accessible */
  baseUrl: string;
  /** Which feed formats to generate */
  formats: FeedFormat[];
  /** Publisher-specific configuration */
  options: Record<string, unknown>;
}

export enum PublisherType {
  /** Push to GitHub Pages via GitHub API */
  GitHubPages = 'github-pages',
  /** Push to a generic Git remote */
  GitRemote = 'git-remote',
  /** Pin to IPFS via Pinata or similar */
  IPFS = 'ipfs',
  /** Upload to cloud storage (S3, R2, etc.) */
  CloudStorage = 'cloud-storage',
}

// ─── Discovery ────────────────────────────────────────────────────────────────

/**
 * A resolved identity — the result of discovering someone's repository.
 */
export interface ResolvedIdentity {
  /** The DID of the discovered actor */
  did: string;
  /** The URL where their repository can be found */
  repositoryUrl: string;
  /** Their public key for verification */
  publicKeyUrl: string;
  /** The method used to discover them */
  method: DiscoveryMethod;
  /** When this identity was last verified */
  verifiedAt: string;
}

export enum DiscoveryMethod {
  /** DNS /.well-known/webfinger */
  WebFinger = 'webfinger',
  /** .well-known/identity.json (Strand Social convention) */
  WellKnown = 'well-known',
  /** DID document resolution */
  DID = 'did',
  /** Git forge (GitHub, Codeberg) */
  GitForge = 'git-forge',
  /** Nostr relay */
  Nostr = 'nostr',
}

// ─── Factory Functions ──────────────────────────────────────────────────────

/**
 * Create a default publication config for GitHub Pages.
 */
export function defaultPublicationConfig(baseUrl: string): PublicationConfig {
  return {
    name: 'GitHub Pages',
    type: PublisherType.GitHubPages,
    baseUrl,
    formats: ALL_FEED_FORMATS,
    options: {},
  };
}

/**
 * Create a publication ref for a generated feed.
 */
export function createPublicationRef(
  format: FeedFormat,
  url: string,
  hash?: string,
): PublicationRef {
  return {
    format,
    url,
    publishedAt: new Date().toISOString(),
    hash,
  };
}

/**
 * Create a publication snapshot from a commit hash and refs.
 */
export function createPublicationSnapshot(
  commitHash: string,
  refs: PublicationRef[],
  baseUrl: string,
): PublicationSnapshot {
  return {
    commitHash,
    timestamp: new Date().toISOString(),
    refs,
    baseUrl,
  };
}