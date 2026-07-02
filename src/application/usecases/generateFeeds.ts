/**
 * GenerateFeeds use case — generates feed formats from repository content.
 *
 * This is a read-only operation that produces feed output without publishing.
 * Useful for preview, testing, and local development.
 */

import {
  type Content,
  type Actor,
  type FeedFormat,
  isPublic,
  isDraft,
  sortByPublished,
} from '../../domain/index.js';
import type { GitPort, GeneratorPort, GeneratedFile } from '../ports/index.js';
import { parseMarkdownFile } from '../../adapters/generator/markdown-parser.js';

export interface GenerateFeedsInput {
  repoPath: string;
  actor: Actor;
  baseUrl: string;
  formats: FeedFormat[];
}

export interface GenerateFeedsOutput {
  files: GeneratedFile[];
}

export async function generateFeeds(
  git: GitPort,
  generator: GeneratorPort,
  input: GenerateFeedsInput,
): Promise<GenerateFeedsOutput> {
  // Read all content files from the repository
  const contentFiles = await git.listFiles(input.repoPath);
  const contentPaths = contentFiles.filter(
    (f) => f.startsWith('content/') && f.endsWith('.md'),
  );

  // Parse each Markdown file into a Content entity
  const allContent: Content[] = [];
  for (const path of contentPaths) {
    const raw = await git.readFile(input.repoPath, path);
    // Reuse the parser from publishSite
    const content = parseContentFile(path, raw);
    if (content) allContent.push(content);
  }

  // Filter to public, non-draft content
  const publishedContent = allContent
    .filter((c) => isPublic(c) && !isDraft(c))
    .sort(sortByPublished);

  // Generate all requested formats
  const files = await generator.generate(
    publishedContent,
    input.actor,
    input.baseUrl,
    input.formats,
  );

  return { files };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseContentFile(path: string, raw: string): Content | null {
  return parseMarkdownFile(path, raw);
}