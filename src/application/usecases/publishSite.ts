/**
 * PublishSite use case — generates all feed formats and publishes to a remote.
 *
 * This is the primary publication flow:
 * 1. Read all content from the repository
 * 2. Parse Markdown files into Content entities
 * 3. Generate all configured feed formats (HTML, RSS, Atom, JSON Feed, ActivityStreams)
 * 4. Publish the generated files to the configured destination
 * 5. Return publication refs for each generated format
 */

import {
  type Content,
  type Actor,
  type PublicationConfig,
  type PublicationRef,
  type PublicationSnapshot,
  createPublicationSnapshot,
  isPublic,
  isDraft,
  sortByPublished,
} from '../../domain/index.js';
import type { GitPort, GeneratorPort, PublisherPort } from '../ports/index.js';
import { parseMarkdownFile } from '../../adapters/generator/markdown-parser.js';

export interface PublishSiteInput {
  repoPath: string;
  actor: Actor;
  config: PublicationConfig;
}

export interface PublishSiteOutput {
  snapshot: PublicationSnapshot;
  refs: PublicationRef[];
}

export async function publishSite(
  git: GitPort,
  generator: GeneratorPort,
  publisher: PublisherPort,
  input: PublishSiteInput,
): Promise<PublishSiteOutput> {
  // 1. Read all content files from the repository
  const contentFiles = await git.listFiles(input.repoPath);
  const contentPaths = contentFiles.filter(
    (f) => f.startsWith('content/') && f.endsWith('.md'),
  );

  // 2. Parse each Markdown file into a Content entity
  const allContent: Content[] = [];
  for (const path of contentPaths) {
    const raw = await git.readFile(input.repoPath, path);
    const content = parseMarkdownFile(path, raw);
    if (content) allContent.push(content);
  }

  // 3. Filter to public, non-draft content
  const publishedContent = allContent
    .filter((c) => isPublic(c) && !isDraft(c))
    .sort(sortByPublished);

  // 4. Generate all configured feed formats
  const generated = await generator.generate(
    publishedContent,
    input.actor,
    input.config.baseUrl,
    input.config.formats,
  );

  // 5. Convert generated files to a map for the publisher
  const contentMap = new Map<string, string>();
  for (const file of generated) {
    contentMap.set(file.path, file.content);
  }

  // 6. Publish to the configured destination
  const refs = await publisher.publish(contentMap, input.config);

  // 7. Get current commit hash for the snapshot
  const commitHash = (await git.getHeadCommit(input.repoPath)) ?? 'unknown';

  // 8. Create a publication snapshot
  const snapshot = createPublicationSnapshot(commitHash, refs, input.config.baseUrl);

  return { snapshot, refs };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

// parseMarkdownFile is imported from ../../adapters/generator/markdown-parser.js