import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GitHubPagesPublisherAdapter } from '../../src/adapters/publisher/github-pages-publisher-adapter.js';
import { FeedFormat, PublisherType } from '../../src/domain/index.js';
import type { PublicationConfig } from '../../src/domain/index.js';

describe('GitHubPagesPublisherAdapter', () => {
  let adapter: GitHubPagesPublisherAdapter;
  let mockFetch: ReturnType<typeof vi.fn>;

  const config: PublicationConfig = {
    name: 'Test GitHub Pages',
    type: PublisherType.GitHubPages,
    baseUrl: 'https://testuser.github.io/test-repo',
    formats: [FeedFormat.HTML, FeedFormat.RSS],
    options: {
      token: 'ghp_testtoken123',
      owner: 'testuser',
      repo: 'test-repo',
      branch: 'gh-pages',
      commitMessage: 'Test publish',
    },
  };

  beforeEach(() => {
    adapter = new GitHubPagesPublisherAdapter();
    mockFetch = vi.fn();
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getBaseUrl', () => {
    it('should return GitHub Pages URL from config options', () => {
      const url = adapter.getBaseUrl(config);
      expect(url).toBe('https://testuser.github.io/test-repo');
    });

    it('should fall back to config.baseUrl when options are missing', () => {
      const minimalConfig: PublicationConfig = {
        name: 'Minimal',
        type: PublisherType.GitHubPages,
        baseUrl: 'https://example.com',
        formats: [],
        options: {},
      };
      const url = adapter.getBaseUrl(minimalConfig);
      expect(url).toBe('https://example.com');
    });
  });

  describe('isAvailable', () => {
    it('should return false when fetch fails', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));
      const available = await adapter.isAvailable();
      expect(available).toBe(false);
    });
  });

  describe('publish', () => {
    it('should throw if required options are missing', async () => {
      const badConfig: PublicationConfig = {
        name: 'Bad',
        type: PublisherType.GitHubPages,
        baseUrl: 'https://example.com',
        formats: [],
        options: {},
      };
      const content = new Map([['index.html', '<html></html>']]);

      await expect(adapter.publish(content, badConfig)).rejects.toThrow(
        'GitHub Pages publisher requires token, owner, and repo',
      );
    });

    it('should publish files and return publication refs', async () => {
      const content = new Map([
        ['index.html', '<html><body>Hello</body></html>'],
        ['feed.xml', '<?xml version="1.0"?><rss></rss>'],
      ]);

      // Mock: check if file exists (404 = doesn't exist)
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });
      // Mock: create index.html
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          content: { sha: 'abc123', html_url: 'https://github.com/testuser/test-repo/blob/gh-pages/index.html' },
          commit: { sha: 'def456' },
        }),
      });
      // Mock: check if feed.xml exists (404)
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });
      // Mock: create feed.xml
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          content: { sha: 'ghi789', html_url: 'https://github.com/testuser/test-repo/blob/gh-pages/feed.xml' },
          commit: { sha: 'jkl012' },
        }),
      });

      const refs = await adapter.publish(content, config);

      expect(refs.length).toBeGreaterThan(0);
      // Should include refs for HTML and RSS
      const htmlRef = refs.find((r) => r.format === FeedFormat.HTML);
      expect(htmlRef).toBeDefined();
      expect(htmlRef!.url).toContain('index.html');

      const rssRef = refs.find((r) => r.format === FeedFormat.RSS);
      expect(rssRef).toBeDefined();
      expect(rssRef!.url).toContain('feed.xml');
    });

    it('should update existing files', async () => {
      const content = new Map([['index.html', '<html>Updated</html>']]);

      // Mock: file exists (200 + SHA)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ sha: 'existing-sha' }),
      });
      // Mock: update file
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          content: { sha: 'new-sha', html_url: 'https://github.com/testuser/test-repo/blob/gh-pages/index.html' },
          commit: { sha: 'commit-sha' },
        }),
      });

      const refs = await adapter.publish(content, config);
      expect(refs.length).toBeGreaterThan(0);

      // Verify PUT was called with SHA for update
      const putCall = mockFetch.mock.calls.find((call: unknown[]) => {
        const opts = call[1] as RequestInit;
        return opts?.method === 'PUT';
      });
      expect(putCall).toBeDefined();
      const body = JSON.parse((putCall![1] as RequestInit).body as string) as Record<string, unknown>;
      expect(body.sha).toBe('existing-sha');
    });

    it('should throw on publish failure', async () => {
      const content = new Map([['index.html', '<html></html>']]);

      // Mock: check if file exists (404)
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });
      // Mock: create file fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 422,
        json: async () => ({ message: 'Invalid request' }),
      });

      await expect(adapter.publish(content, config)).rejects.toThrow('Failed to publish');
    });
  });
});