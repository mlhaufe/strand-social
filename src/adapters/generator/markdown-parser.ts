/**
 * Markdown parsing utility — uses gray-matter for frontmatter extraction.
 *
 * This module provides a shared parser that both the generator and
 * use cases can use to parse Markdown files with YAML frontmatter.
 */

import matter from 'gray-matter';
import type { Content, Frontmatter } from '../../domain/index.js';
import { createContent, ContentType, Visibility } from '../../domain/index.js';

const VALID_CONTENT_TYPES = new Set<string>(Object.values(ContentType));
const VALID_VISIBILITIES = new Set<string>(Object.values(Visibility));

/**
 * Parse a Markdown file with YAML frontmatter into a Content entity.
 * Returns null if parsing fails or frontmatter is invalid.
 */
export function parseMarkdownFile(path: string, raw: string): Content | null {
  try {
    const parsed = matter(raw);
    const data = parsed.data as Record<string, unknown>;
    const body = parsed.content.trim();

    const frontmatter: Frontmatter = {
      title: asString(data.title) ?? 'Untitled',
      published: asString(data.published) ?? new Date().toISOString(),
      modified: asString(data.modified),
      type: asContentType(data.type),
      tags: asStringArray(data.tags),
      visibility: asVisibility(data.visibility),
      summary: asString(data.summary),
      slug: asString(data.slug),
      lang: asString(data.lang),
    };

    return createContent({ path, frontmatter, body });
  } catch {
    return null;
  }
}

// ─── Type Helpers ────────────────────────────────────────────────────────────

function asString(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return undefined;
}

function asContentType(value: unknown): ContentType {
  const str = asString(value);
  if (str && VALID_CONTENT_TYPES.has(str)) return str as ContentType;
  return ContentType.Note;
}

function asVisibility(value: unknown): Visibility {
  const str = asString(value);
  if (str && VALID_VISIBILITIES.has(str)) return str as Visibility;
  return Visibility.Public;
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') return [value];
  return [];
}