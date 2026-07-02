/**
 * Content domain entities — pure business logic, no external dependencies.
 *
 * This module defines the core content types for Strand Social:
 * - Posts (blog entries, notes, articles)
 * - Pages (static content like "About", "Contact")
 * - Media (images, audio, video attachments)
 *
 * All types are framework-agnostic and serializable.
 */

// ─── Frontmatter ────────────────────────────────────────────────────────────

/**
 * Frontmatter schema for Markdown content files.
 * This is the canonical schema that all content files must conform to.
 */
export interface Frontmatter {
  /** Human-readable title */
  title: string;
  /** ISO 8601 date string — when the content was published */
  published: string;
  /** ISO 8601 date string — when the content was last modified */
  modified?: string;
  /** Content type determines which directory and processing rules apply */
  type: ContentType;
  /** Freeform tags for categorization and search */
  tags: string[];
  /** Whether this content is publicly visible */
  visibility: Visibility;
  /** Short description for feeds and SEO */
  summary?: string;
  /** URL slug (derived from filename if not specified) */
  slug?: string;
  /** Language code (e.g., "en", "de") */
  lang?: string;
}

// ─── Enums ───────────────────────────────────────────────────────────────────

export enum ContentType {
  Note = 'note',
  Article = 'article',
  Page = 'page',
  Media = 'media',
  Draft = 'draft',
}

export enum Visibility {
  Public = 'public',
  Unlisted = 'unlisted',
  Private = 'private',
}

// ─── Content Entity ─────────────────────────────────────────────────────────

/**
 * The core Content entity. Represents any piece of content in the repository.
 *
 * Content is stored as Markdown files with YAML frontmatter.
 * The `path` is relative to the repository root.
 */
export interface Content {
  /** Unique identifier — derived from the content path */
  id: ContentId;
  /** Relative path within the repository (e.g., "content/2025/hello.md") */
  path: string;
  /** Parsed frontmatter metadata */
  frontmatter: Frontmatter;
  /** Raw Markdown body (without frontmatter) */
  body: string;
}

/**
 * Branded type for Content identifiers.
 * Prevents accidental use of raw strings where a ContentId is expected.
 */
export type ContentId = string & { readonly __brand: 'ContentId' };

// ─── Value Objects ──────────────────────────────────────────────────────────

/**
 * A content collection — represents a feed or grouping of content items.
 * Maps to ActivityStreams OrderedCollection.
 */
export interface ContentCollection {
  /** Collection identifier */
  id: string;
  /** Human-readable name */
  name: string;
  /** Items in chronological order (newest first) */
  items: Content[];
  /** Total number of items (may differ from items.length if paginated) */
  totalItems: number;
}

// ─── Factory Functions ──────────────────────────────────────────────────────

/**
 * Create a ContentId from a content path.
 * Normalizes the path to create a stable, unique identifier.
 */
export function createContentId(path: string): ContentId {
  // Remove extension and normalize slashes
  const normalized = path.replace(/\.md$/, '').replace(/\\/g, '/');
  return normalized as ContentId;
}

/**
 * Create a new Content entity with defaults.
 */
export function createContent(params: {
  path: string;
  frontmatter: Frontmatter;
  body: string;
}): Content {
  return {
    id: createContentId(params.path),
    path: params.path,
    frontmatter: params.frontmatter,
    body: params.body,
  };
}

/**
 * Determine if content is publicly visible.
 */
export function isPublic(content: Content): boolean {
  return content.frontmatter.visibility === Visibility.Public;
}

/**
 * Determine if content is a draft.
 */
export function isDraft(content: Content): boolean {
  return content.frontmatter.type === ContentType.Draft;
}

/**
 * Sort content by publication date (newest first).
 */
export function sortByPublished(a: Content, b: Content): number {
  return new Date(b.frontmatter.published).getTime() - new Date(a.frontmatter.published).getTime();
}

/**
 * Filter content by tag.
 */
export function filterByTag(contents: Content[], tag: string): Content[] {
  return contents.filter((c) => c.frontmatter.tags.includes(tag));
}

/**
 * Filter content by type.
 */
export function filterByType(contents: Content[], type: ContentType): Content[] {
  return contents.filter((c) => c.frontmatter.type === type);
}