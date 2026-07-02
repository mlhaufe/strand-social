import { describe, it, expect } from 'vitest';
import {
  REPO_DIRS,
  createRepository,
  getRepoSection,
  isFederatedPath,
  isLocalPath,
  contentPathFromSlug,
  draftPathFromSlug,
} from '../../src/domain/repository.js';

describe('Repository Domain', () => {
  // ─── createRepository ────────────────────────────────────────────────────

  describe('createRepository', () => {
    it('should create a repository with defaults', () => {
      const repo = createRepository('/path/to/repo');
      expect(repo.rootPath).toBe('/path/to/repo');
      expect(repo.branch).toBe('main');
      expect(repo.headCommit).toBeNull();
      expect(repo.remotes).toEqual([]);
    });
  });

  // ─── getRepoSection ─────────────────────────────────────────────────────

  describe('getRepoSection', () => {
    it('should return "social" for social/ paths', () => {
      expect(getRepoSection('social/notes/123.md')).toBe(REPO_DIRS.social);
    });

    it('should return "content" for content/ paths', () => {
      expect(getRepoSection('content/2025/hello.md')).toBe(REPO_DIRS.content);
    });

    it('should return "local" for local/ paths', () => {
      expect(getRepoSection('local/drafts/test.md')).toBe(REPO_DIRS.local);
    });

    it('should return "sync" for sync/ paths', () => {
      expect(getRepoSection('sync/metadata.json')).toBe(REPO_DIRS.sync);
    });

    it('should return null for unknown paths', () => {
      expect(getRepoSection('README.md')).toBeNull();
      expect(getRepoSection('package.json')).toBeNull();
    });

    it('should handle Windows-style backslashes', () => {
      expect(getRepoSection('content\\2025\\hello.md')).toBe(REPO_DIRS.content);
    });
  });

  // ─── isFederatedPath ────────────────────────────────────────────────────

  describe('isFederatedPath', () => {
    it('should return true for social/ paths', () => {
      expect(isFederatedPath('social/notes/123.md')).toBe(true);
    });

    it('should return true for content/ paths', () => {
      expect(isFederatedPath('content/2025/hello.md')).toBe(true);
    });

    it('should return false for local/ paths', () => {
      expect(isFederatedPath('local/drafts/test.md')).toBe(false);
    });

    it('should return false for sync/ paths', () => {
      expect(isFederatedPath('sync/metadata.json')).toBe(false);
    });

    it('should return false for root-level files', () => {
      expect(isFederatedPath('README.md')).toBe(false);
    });
  });

  // ─── isLocalPath ────────────────────────────────────────────────────────

  describe('isLocalPath', () => {
    it('should return true for local/ paths', () => {
      expect(isLocalPath('local/drafts/test.md')).toBe(true);
    });

    it('should return false for content/ paths', () => {
      expect(isLocalPath('content/2025/hello.md')).toBe(false);
    });
  });

  // ─── contentPathFromSlug ────────────────────────────────────────────────

  describe('contentPathFromSlug', () => {
    it('should generate a content path with year', () => {
      const path = contentPathFromSlug('hello-world', '2025-06-15T10:00:00Z');
      expect(path).toBe('content/2025/hello-world.md');
    });

    it('should use the year from the date', () => {
      const path = contentPathFromSlug('test', '2024-12-01T00:00:00Z');
      expect(path).toBe('content/2024/test.md');
    });
  });

  // ─── draftPathFromSlug ──────────────────────────────────────────────────

  describe('draftPathFromSlug', () => {
    it('should generate a draft path', () => {
      const path = draftPathFromSlug('my-draft');
      expect(path).toBe('local/drafts/my-draft.md');
    });
  });
});