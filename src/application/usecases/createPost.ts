/**
 * CreatePost use case — creates a new Markdown content file with frontmatter.
 *
 * This is the primary content creation flow:
 * 1. Validate the content (title, type, etc.)
 * 2. Generate a file path from the slug and date
 * 3. Serialize frontmatter + body into Markdown
 * 4. Write the file to the repository via GitPort
 * 5. Commit the change
 */

import yaml from 'js-yaml';
import {
  ContentType,
  Visibility,
  type Content,
  type Frontmatter,
  createContent,
  contentPathFromSlug,
  draftPathFromSlug,
} from '../../domain/index.js';
import type { GitPort } from '../ports/index.js';

export interface CreatePostInput {
  title: string;
  body: string;
  type?: ContentType;
  tags?: string[];
  visibility?: Visibility;
  slug?: string;
  /** ISO 8601 date string — defaults to now */
  published?: string;
  summary?: string;
  lang?: string;
}

export interface CreatePostOutput {
  content: Content;
  path: string;
  commitHash: string;
}

export async function createPost(
  git: GitPort,
  repoPath: string,
  input: CreatePostInput,
): Promise<CreatePostOutput> {
  const published = input.published ?? new Date().toISOString();
  const type = input.type ?? ContentType.Note;
  const visibility = input.visibility ?? Visibility.Public;
  const tags = input.tags ?? [];

  // Generate slug from title if not provided
  const slug = input.slug ?? slugify(input.title);

  // Determine path based on content type
  const isDraft = type === ContentType.Draft;
  const path = isDraft
    ? draftPathFromSlug(slug)
    : contentPathFromSlug(slug, published);

  // Build frontmatter
  const frontmatter: Frontmatter = {
    title: input.title,
    published,
    type,
    tags,
    visibility,
    summary: input.summary,
    slug,
    lang: input.lang,
  };

  // Serialize to Markdown with frontmatter
  const markdown = serializeMarkdown(frontmatter, input.body);

  // Write file to repository
  await git.writeFile(repoPath, path, markdown);

  // Commit the change
  const commitHash = await git.commit(repoPath, `Create ${type}: ${input.title}`);

  // Create the domain entity
  const content = createContent({ path, frontmatter, body: input.body });

  return { content, path, commitHash };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Convert a title to a URL-safe slug.
 */
function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

/**
 * Serialize frontmatter + body into a Markdown string.
 * Uses js-yaml for proper YAML serialization (escaping quotes,
 * newlines, and special characters in string/array values).
 */
function serializeMarkdown(frontmatter: Frontmatter, body: string): string {
  // Filter out undefined/null values before serialization
  const fm: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(frontmatter)) {
    if (v !== undefined && v !== null) {
      fm[k] = v;
    }
  }

  const yamlStr = yaml.dump(fm, {
    lineWidth: -1, // Don't wrap lines
    noRefs: true,   // Don't output YAML references
    forceQuotes: false, // Only quote when necessary
  }).trimEnd();

  return `---\n${yamlStr}\n---\n\n${body}\n`;
}