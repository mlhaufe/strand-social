import { describe, it, expect } from 'vitest';
import {
  FeedFormat,
  PublisherType,
  ALL_FEED_FORMATS,
  defaultPublicationConfig,
  createPublicationRef,
  createPublicationSnapshot,
} from '../../src/domain/publication.js';

describe('Publication Domain', () => {
  // ─── ALL_FEED_FORMATS ────────────────────────────────────────────────────

  describe('ALL_FEED_FORMATS', () => {
    it('should include all feed formats', () => {
      expect(ALL_FEED_FORMATS).toContain(FeedFormat.HTML);
      expect(ALL_FEED_FORMATS).toContain(FeedFormat.RSS);
      expect(ALL_FEED_FORMATS).toContain(FeedFormat.Atom);
      expect(ALL_FEED_FORMATS).toContain(FeedFormat.JSONFeed);
      expect(ALL_FEED_FORMATS).toContain(FeedFormat.ActivityStreams);
      expect(ALL_FEED_FORMATS).toHaveLength(5);
    });
  });

  // ─── defaultPublicationConfig ───────────────────────────────────────────

  describe('defaultPublicationConfig', () => {
    it('should create a GitHub Pages config with all formats', () => {
      const config = defaultPublicationConfig('https://example.github.io/repo/');
      expect(config.name).toBe('GitHub Pages');
      expect(config.type).toBe(PublisherType.GitHubPages);
      expect(config.baseUrl).toBe('https://example.github.io/repo/');
      expect(config.formats).toEqual(ALL_FEED_FORMATS);
    });
  });

  // ─── createPublicationRef ───────────────────────────────────────────────

  describe('createPublicationRef', () => {
    it('should create a publication ref with the given format and URL', () => {
      const ref = createPublicationRef(
        FeedFormat.RSS,
        'https://example.com/feed.xml',
      );
      expect(ref.format).toBe(FeedFormat.RSS);
      expect(ref.url).toBe('https://example.com/feed.xml');
      expect(ref.publishedAt).toBeTruthy();
      expect(ref.hash).toBeUndefined();
    });

    it('should include an optional hash', () => {
      const ref = createPublicationRef(
        FeedFormat.HTML,
        'https://example.com/',
        'sha256-abc123',
      );
      expect(ref.hash).toBe('sha256-abc123');
    });
  });

  // ─── createPublicationSnapshot ─────────────────────────────────────────

  describe('createPublicationSnapshot', () => {
    it('should create a snapshot with refs and base URL', () => {
      const refs = [
        createPublicationRef(FeedFormat.RSS, 'https://example.com/feed.xml'),
        createPublicationRef(FeedFormat.Atom, 'https://example.com/atom.xml'),
      ];
      const snapshot = createPublicationSnapshot(
        'abc123',
        refs,
        'https://example.com/',
      );

      expect(snapshot.commitHash).toBe('abc123');
      expect(snapshot.timestamp).toBeTruthy();
      expect(snapshot.refs).toHaveLength(2);
      expect(snapshot.baseUrl).toBe('https://example.com/');
    });
  });
});