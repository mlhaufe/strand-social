import { describe, it, expect } from 'vitest';
import {
  ContentType,
  Visibility,
  createContentId,
  createContent,
  isPublic,
  isDraft,
  sortByPublished,
  filterByTag,
  filterByType,
  type Content,
  type Frontmatter,
} from '../../src/domain/content.js';

describe('Content Domain', () => {
  // ─── createContentId ──────────────────────────────────────────────────────

  describe('createContentId', () => {
    it('should create a ContentId from a path', () => {
      const id = createContentId('content/2025/hello.md');
      expect(id).toBe('content/2025/hello');
    });

    it('should normalize backslashes to forward slashes', () => {
      const id = createContentId('content\\2025\\hello.md');
      expect(id).toBe('content/2025/hello');
    });

    it('should remove .md extension', () => {
      const id = createContentId('content/2025/hello.md');
      expect(id).not.toContain('.md');
    });
  });

  // ─── createContent ───────────────────────────────────────────────────────

  describe('createContent', () => {
    it('should create a Content entity with the given parameters', () => {
      const frontmatter: Frontmatter = {
        title: 'Hello World',
        published: '2025-01-15T10:00:00Z',
        type: ContentType.Note,
        tags: ['greeting', 'test'],
        visibility: Visibility.Public,
      };

      const content = createContent({
        path: 'content/2025/hello.md',
        frontmatter,
        body: 'Hello, world!',
      });

      expect(content.id).toBe('content/2025/hello');
      expect(content.path).toBe('content/2025/hello.md');
      expect(content.frontmatter.title).toBe('Hello World');
      expect(content.body).toBe('Hello, world!');
    });
  });

  // ─── isPublic ───────────────────────────────────────────────────────────

  describe('isPublic', () => {
    it('should return true for public content', () => {
      const content = makeContent({ visibility: Visibility.Public });
      expect(isPublic(content)).toBe(true);
    });

    it('should return false for private content', () => {
      const content = makeContent({ visibility: Visibility.Private });
      expect(isPublic(content)).toBe(false);
    });

    it('should return false for unlisted content', () => {
      const content = makeContent({ visibility: Visibility.Unlisted });
      expect(isPublic(content)).toBe(false);
    });
  });

  // ─── isDraft ─────────────────────────────────────────────────────────────

  describe('isDraft', () => {
    it('should return true for draft content', () => {
      const content = makeContent({ type: ContentType.Draft });
      expect(isDraft(content)).toBe(true);
    });

    it('should return false for note content', () => {
      const content = makeContent({ type: ContentType.Note });
      expect(isDraft(content)).toBe(false);
    });
  });

  // ─── sortByPublished ─────────────────────────────────────────────────────

  describe('sortByPublished', () => {
    it('should sort content newest first', () => {
      const older = makeContent({ published: '2025-01-01T00:00:00Z' });
      const newer = makeContent({ published: '2025-06-15T00:00:00Z' });

      const sorted = [older, newer].sort(sortByPublished);
      expect(sorted[0].frontmatter.published).toBe('2025-06-15T00:00:00Z');
      expect(sorted[1].frontmatter.published).toBe('2025-01-01T00:00:00Z');
    });
  });

  // ─── filterByTag ─────────────────────────────────────────────────────────

  describe('filterByTag', () => {
    it('should filter content by tag', () => {
      const contents = [
        makeContent({ tags: ['typescript', 'web'] }),
        makeContent({ tags: ['rust', 'systems'] }),
        makeContent({ tags: ['typescript', 'node'] }),
      ];

      const result = filterByTag(contents, 'typescript');
      expect(result).toHaveLength(2);
    });

    it('should return empty array when no content matches', () => {
      const contents = [makeContent({ tags: ['rust'] })];
      const result = filterByTag(contents, 'typescript');
      expect(result).toHaveLength(0);
    });
  });

  // ─── filterByType ────────────────────────────────────────────────────────

  describe('filterByType', () => {
    it('should filter content by type', () => {
      const contents = [
        makeContent({ type: ContentType.Note }),
        makeContent({ type: ContentType.Article }),
        makeContent({ type: ContentType.Note }),
      ];

      const result = filterByType(contents, ContentType.Note);
      expect(result).toHaveLength(2);
    });
  });
});

// ─── Test Helpers ────────────────────────────────────────────────────────────

function makeContent(overrides: Partial<Frontmatter> = {}): Content {
  const frontmatter: Frontmatter = {
    title: overrides.title ?? 'Test Post',
    published: overrides.published ?? '2025-01-01T00:00:00Z',
    type: overrides.type ?? ContentType.Note,
    tags: overrides.tags ?? [],
    visibility: overrides.visibility ?? Visibility.Public,
    summary: overrides.summary,
    slug: overrides.slug,
    lang: overrides.lang,
  };

  return createContent({
    path: `content/2025/${frontmatter.slug ?? 'test'}.md`,
    frontmatter,
    body: 'Test content',
  });
}