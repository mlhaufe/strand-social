import { describe, it, expect } from 'vitest';
import { StaticGeneratorAdapter } from '../../src/adapters/generator/static-generator-adapter.js';
import { FeedFormat, ContentType, Visibility } from '../../src/domain/index.js';
import type { Content, Actor, PublicKeyMultibase } from '../../src/domain/index.js';
import { createContent } from '../../src/domain/index.js';

describe('StaticGeneratorAdapter', () => {
  const generator = new StaticGeneratorAdapter();

  const actor: Actor = {
    id: 'did:key:z6MkhaXgBZDvotDkL5257h8g9test',
    name: 'Alice',
    preferredUsername: 'alice',
    summary: 'A test actor',
    publicKey: {
      id: 'did:key:z6MkhaXgBZDvotDkL5257h8g9test#key-1',
      owner: 'did:key:z6MkhaXgBZDvotDkL5257h8g9test',
      publicKeyMultibase: 'z6MkhaXgBZDvotDkL5257h8g9test' as PublicKeyMultibase,
      publicKeyBase64: 'base64encodedkey',
      algorithm: 'Ed25519',
    },
    created: '2025-01-01T00:00:00Z',
  };

  const testContent: Content = createContent({
    path: 'content/2025/hello-world.md',
    frontmatter: {
      title: 'Hello World',
      published: '2025-06-15T10:00:00Z',
      type: ContentType.Note,
      tags: ['greeting', 'test'],
      visibility: Visibility.Public,
      summary: 'A test post',
      slug: 'hello-world',
    },
    body: 'This is my first post on Strand Social!',
  });

  const testContent2: Content = createContent({
    path: 'content/2025/second-post.md',
    frontmatter: {
      title: 'Second Post',
      published: '2025-06-20T10:00:00Z',
      type: ContentType.Article,
      tags: ['update'],
      visibility: Visibility.Public,
      slug: 'second-post',
    },
    body: 'Here is my second post with **bold text**.',
  });

  const baseUrl = 'https://alice.example.com/';

  describe('generate', () => {
    it('should generate all requested formats', async () => {
      const files = await generator.generate(
        [testContent],
        actor,
        baseUrl,
        [FeedFormat.HTML, FeedFormat.RSS, FeedFormat.Atom, FeedFormat.JSONFeed, FeedFormat.ActivityStreams],
      );

      expect(files.length).toBeGreaterThanOrEqual(5);
      const paths = files.map((f) => f.path);
      expect(paths).toContain('index.html');
      expect(paths).toContain('feed.xml');
      expect(paths).toContain('atom.xml');
      expect(paths).toContain('feed.json');
      expect(paths).toContain('outbox.json');
    });

    it('should generate individual content pages', async () => {
      const files = await generator.generate(
        [testContent],
        actor,
        baseUrl,
        [FeedFormat.HTML],
      );

      const htmlFiles = files.filter((f) => f.format === FeedFormat.HTML);
      expect(htmlFiles.length).toBeGreaterThanOrEqual(2); // index + content page
    });
  });

  describe('generateFeed (RSS)', () => {
    it('should generate valid RSS 2.0 XML', async () => {
      const file = await generator.generateFeed(
        [testContent],
        actor,
        baseUrl,
        FeedFormat.RSS,
      );

      expect(file.path).toBe('feed.xml');
      expect(file.format).toBe(FeedFormat.RSS);
      expect(file.content).toContain('<?xml version="1.0"');
      expect(file.content).toContain('<rss version="2.0"');
      expect(file.content).toContain('<title>Alice</title>');
      expect(file.content).toContain('<title>Hello World</title>');
      expect(file.content).toContain('<category>greeting</category>');
    });
  });

  describe('generateFeed (Atom)', () => {
    it('should generate valid Atom XML', async () => {
      const file = await generator.generateFeed(
        [testContent],
        actor,
        baseUrl,
        FeedFormat.Atom,
      );

      expect(file.path).toBe('atom.xml');
      expect(file.format).toBe(FeedFormat.Atom);
      expect(file.content).toContain('<?xml version="1.0"');
      expect(file.content).toContain('<feed xmlns="http://www.w3.org/2005/Atom"');
      expect(file.content).toContain('<title>Alice</title>');
      expect(file.content).toContain('<entry>');
    });
  });

  describe('generateFeed (JSON Feed)', () => {
    it('should generate valid JSON Feed', async () => {
      const file = await generator.generateFeed(
        [testContent],
        actor,
        baseUrl,
        FeedFormat.JSONFeed,
      );

      expect(file.path).toBe('feed.json');
      expect(file.format).toBe(FeedFormat.JSONFeed);

      const feed = JSON.parse(file.content);
      expect(feed.version).toBe('https://jsonfeed.org/version/1.1');
      expect(feed.title).toBe('Alice');
      expect(feed.items).toHaveLength(1);
      expect(feed.items[0].title).toBe('Hello World');
    });
  });

  describe('generateFeed (ActivityStreams)', () => {
    it('should generate valid ActivityStreams OrderedCollection', async () => {
      const file = await generator.generateFeed(
        [testContent],
        actor,
        baseUrl,
        FeedFormat.ActivityStreams,
      );

      expect(file.path).toBe('outbox.json');
      expect(file.format).toBe(FeedFormat.ActivityStreams);

      const collection = JSON.parse(file.content);
      expect(collection['@context']).toBe('https://www.w3.org/ns/activitystreams');
      expect(collection.type).toBe('OrderedCollection');
      expect(collection.totalItems).toBe(1);
      expect(collection.orderedItems[0].type).toBe('Note');
      expect(collection.orderedItems[0].name).toBe('Hello World');
    });

    it('should use Article type for articles', async () => {
      const file = await generator.generateFeed(
        [testContent2],
        actor,
        baseUrl,
        FeedFormat.ActivityStreams,
      );

      const collection = JSON.parse(file.content);
      expect(collection.orderedItems[0].type).toBe('Article');
    });
  });

  describe('generateContentPage', () => {
    it('should generate an HTML page for a content item', async () => {
      const file = await generator.generateContentPage(testContent, actor, baseUrl);

      expect(file.format).toBe(FeedFormat.HTML);
      expect(file.content).toContain('<!DOCTYPE html>');
      expect(file.content).toContain('Hello World');
      expect(file.content).toContain('This is my first post on Strand Social!');
      expect(file.content).toContain('greeting');
      expect(file.content).toContain('test');
    });
  });

  describe('generateIndex', () => {
    it('should generate an HTML index page', async () => {
      const file = await generator.generateIndex(
        [testContent, testContent2],
        actor,
        baseUrl,
      );

      expect(file.path).toBe('index.html');
      expect(file.format).toBe(FeedFormat.HTML);
      expect(file.content).toContain('<!DOCTYPE html>');
      expect(file.content).toContain('Alice');
      expect(file.content).toContain('Hello World');
      expect(file.content).toContain('Second Post');
    });

    it('should sort content newest first', async () => {
      const file = await generator.generateIndex(
        [testContent, testContent2],
        actor,
        baseUrl,
      );

      // Second post (June 20) should appear before first post (June 15)
      const secondIndex = file.content.indexOf('Second Post');
      const firstIndex = file.content.indexOf('Hello World');
      expect(secondIndex).toBeLessThan(firstIndex);
    });

    it('should produce correct URLs regardless of trailing slash in baseUrl', async () => {
      const file = await generator.generateContentPage(testContent, actor, 'https://bob.example.com');

      // No double slashes — should be https://bob.example.com/feed.xml not https://bob.example.com//feed.xml
      expect(file.content).toContain('href="https://bob.example.com/feed.xml"');
      expect(file.content).toContain('href="https://bob.example.com/atom.xml"');
      expect(file.content).toContain('href="https://bob.example.com/feed.json"');
      // Content URL should not have double slashes
      expect(file.content).toContain('https://bob.example.com/hello-world/');
    });
  });
});