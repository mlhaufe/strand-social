/**
 * Repository domain entities — pure business logic, no external dependencies.
 *
 * This module defines the Git repository structure for Strand Social.
 * The repository is the canonical data store — everything else is a projection.
 *
 * Repository structure:
 *   social/     — ActivityStreams objects (Note, Follow, Like, Actor)
 *   content/    — Blog posts, pages, media
 *   local/      — Drafts, preferences, cache (never federated)
 *   sync/       — Synchronization metadata
 */

// ─── Repository Structure ───────────────────────────────────────────────────

/**
 * The well-known directories in a Strand Social repository.
 * Each directory has a distinct purpose and federation policy.
 */
export const REPO_DIRS = {
  /** ActivityStreams objects — federated */
  social: 'social',
  /** Blog posts, pages, media — federated via RSS/Atom/ActivityPub */
  content: 'content',
  /** Local-only data — never federated */
  local: 'local',
  /** Sync metadata — internal use */
  sync: 'sync',
} as const;

export type RepoDir = (typeof REPO_DIRS)[keyof typeof REPO_DIRS];

/**
 * Content subdirectory structure.
 * Content is organized by year for scalability.
 */
export const CONTENT_DIRS = {
  /** Blog posts organized by year: content/2025/hello.md */
  posts: 'content',
  /** Static pages: content/pages/about.md */
  pages: 'content/pages',
  /** Media files: content/media/ */
  media: 'content/media',
} as const;

/**
 * Social subdirectory structure.
 * Maps to ActivityStreams object types.
 */
export const SOCIAL_DIRS = {
  /** Actor profile: social/actor.json */
  actor: 'social',
  /** Notes (short posts): social/notes/ */
  notes: 'social/notes',
  /** Follow relationships: social/follows/ */
  follows: 'social/follows',
  /** Likes/boosts: social/likes/ */
  likes: 'social/likes',
} as const;

/**
 * Local subdirectory structure.
 * Never federated — local state only.
 */
export const LOCAL_DIRS = {
  /** Draft content: local/drafts/ */
  drafts: 'local/drafts',
  /** User preferences: local/preferences.json */
  preferences: 'local',
  /** Cached data: local/cache/ */
  cache: 'local/cache',
} as const;

// ─── Repository Entity ───────────────────────────────────────────────────────

/**
 * Represents the state of a Strand Social Git repository.
 */
export interface Repository {
  /** Absolute or relative path to the repository root */
  rootPath: string;
  /** The current branch name */
  branch: string;
  /** The current HEAD commit hash */
  headCommit: string | null;
  /** List of configured remotes */
  remotes: Remote[];
}

/**
 * A Git remote — a destination for publishing.
 */
export interface Remote {
  /** Remote name (e.g., "origin", "public") */
  name: string;
  /** Remote URL (e.g., "https://github.com/user/repo.git") */
  url: string;
  /** Remote type — determines how publishing works */
  type: RemoteType;
}

export enum RemoteType {
  /** Standard Git remote (GitHub, Codeberg, etc.) */
  Git = 'git',
  /** IPFS pinning service */
  IPFS = 'ipfs',
  /** Cloud storage (S3, R2, etc.) */
  CloudStorage = 'cloud-storage',
  /** Nostr relay */
  Nostr = 'nostr',
}

// ─── Commit Info ─────────────────────────────────────────────────────────────

/**
 * Represents a Git commit in the repository.
 */
export interface CommitInfo {
  /** Commit hash (SHA-1) */
  hash: string;
  /** Commit message */
  message: string;
  /** Author name */
  author: string;
  /** ISO 8601 timestamp */
  timestamp: string;
  /** List of file paths changed in this commit */
  files: string[];
}

// ─── Repository File ─────────────────────────────────────────────────────────

/**
 * Represents a file in the repository.
 */
export interface RepoFile {
  /** Path relative to repository root */
  path: string;
  /** File content (UTF-8 string) */
  content: string;
  /** Last modified timestamp (ISO 8601) */
  modified?: string;
}

// ─── Factory Functions ──────────────────────────────────────────────────────

/**
 * Create a new Repository with sensible defaults.
 */
export function createRepository(rootPath: string): Repository {
  return {
    rootPath,
    branch: 'main',
    headCommit: null,
    remotes: [],
  };
}

/**
 * Determine which section of the repository a file belongs to.
 */
export function getRepoSection(filePath: string): RepoDir | null {
  const normalized = filePath.replace(/\\/g, '/');
  if (normalized.startsWith('social/')) return REPO_DIRS.social;
  if (normalized.startsWith('content/')) return REPO_DIRS.content;
  if (normalized.startsWith('local/')) return REPO_DIRS.local;
  if (normalized.startsWith('sync/')) return REPO_DIRS.sync;
  return null;
}

/**
 * Check if a file path is in a federated section (social or content).
 * Only federated sections should be included in RSS/Atom/ActivityPub projections.
 */
export function isFederatedPath(filePath: string): boolean {
  const section = getRepoSection(filePath);
  return section === REPO_DIRS.social || section === REPO_DIRS.content;
}

/**
 * Check if a file path is in the local section (never federated).
 */
export function isLocalPath(filePath: string): boolean {
  return getRepoSection(filePath) === REPO_DIRS.local;
}

/**
 * Generate a content file path from a slug and date.
 * Format: content/YYYY/slug.md
 */
export function contentPathFromSlug(slug: string, date: string): string {
  const year = new Date(date).getUTCFullYear();
  return `content/${year}/${slug}.md`;
}

/**
 * Generate a draft file path from a slug.
 * Format: local/drafts/slug.md
 */
export function draftPathFromSlug(slug: string): string {
  return `local/drafts/${slug}.md`;
}