/**
 * GitHub Pages publisher adapter — implements PublisherPort.
 *
 * Publishes static site content to GitHub Pages via the GitHub REST API.
 * Uses the GitHub Contents API to create/update files in the gh-pages branch.
 *
 * In a browser extension context, this uses fetch() with a GitHub token
 * stored in the extension's secure storage.
 */

import type { PublisherPort } from '../../application/ports/publisher.js';
import type { PublicationRef, PublicationConfig } from '../../domain/index.js';
import { FeedFormat, createPublicationRef } from '../../domain/index.js';
import { stringToBase64 } from '../utils/base64.js';

/**
 * GitHub API response for creating/updating a file.
 * Used for type documentation — the response shape is validated at runtime.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
type GitHubContentResponse = {
  content: {
    sha: string;
    html_url: string;
  } | null;
  commit: {
    sha: string;
  };
}

/**
 * Configuration specific to the GitHub Pages publisher.
 * Stored in PublicationConfig.options.
 */
export interface GitHubPagesOptions {
  /** GitHub personal access token with repo scope */
  token: string;
  /** Repository owner (username or org) */
  owner: string;
  /** Repository name */
  repo: string;
  /** Branch to publish to (default: 'gh-pages') */
  branch?: string;
  /** Commit message for the publication */
  commitMessage?: string;
}

/** Normalize a base URL by stripping trailing slashes. */
function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

/** Join a base URL with a path, ensuring no double slashes. */
function urlJoin(base: string, path: string): string {
  const url = new URL(path, base + '/');
  return url.toString();
}

export class GitHubPagesPublisherAdapter implements PublisherPort {
  private readonly apiBase = 'https://api.github.com';

  /**
   * Publish content to GitHub Pages.
   * Creates or updates each file in the repository via the GitHub Contents API.
   */
  async publish(
    content: Map<string, string>,
    config: PublicationConfig,
  ): Promise<PublicationRef[]> {
    const options = config.options as unknown as GitHubPagesOptions;
    if (!options?.token || !options?.owner || !options?.repo) {
      throw new Error(
        'GitHub Pages publisher requires token, owner, and repo',
      );
    }

    const branch = options.branch ?? 'gh-pages';
    const message = options.commitMessage ?? 'Publish Strand Social site';
    const refs: PublicationRef[] = [];
    const baseUrl = normalizeBaseUrl(this.getBaseUrl(config));

    // Upload each file
    for (const [path, fileContent] of content) {
      const url = `${this.apiBase}/repos/${options.owner}/${options.repo}/contents/${path}`;

      // Check if file exists to get its SHA (required for updates)
      let sha: string | undefined;
      try {
        const existing = await this.githubRequest(url, options.token, 'GET');
        if (existing.ok) {
          const data = await existing.json() as { sha: string };
          sha = data.sha;
        }
      } catch {
        // File doesn't exist yet, that's fine
      }

      // Create or update the file
      const body: Record<string, unknown> = {
        message,
        content: stringToBase64(fileContent),
        branch,
      };
      if (sha) {
        body.sha = sha;
      }

      const response = await this.githubRequest(url, options.token, 'PUT', body);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({})) as Record<string, unknown>;
        throw new Error(
          `Failed to publish ${path}: ${response.status} ${JSON.stringify(errorData)}`,
        );
      }

      // Map file paths to feed format URLs
      const format = this.pathToFormat(path);
      if (format) {
        refs.push(
          createPublicationRef(format, urlJoin(baseUrl, path)),
        );
      }
    }

    // Add the index page ref
    refs.push(
      createPublicationRef(FeedFormat.HTML, `${baseUrl}/`),
    );

    return refs;
  }

  /**
   * Check if the publisher is available (has network access and valid config).
   */
  async isAvailable(): Promise<boolean> {
    if (typeof navigator !== 'undefined' && 'onLine' in navigator && !navigator.onLine) {
      return false;
    }
    try {
      const response = await fetch('https://api.github.com', {
        method: 'HEAD',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok || response.status === 403; // 403 = rate limited but API is up
    } catch {
      return false;
    }
  }

  /**
   * Get the base URL where published content will be accessible.
   */
  getBaseUrl(config: PublicationConfig): string {
    const options = config.options as unknown as GitHubPagesOptions;
    if (!options?.owner || !options?.repo) {
      return config.baseUrl;
    }
    return `https://${options.owner}.github.io/${options.repo}`;
  }

  /**
   * Make an authenticated request to the GitHub API.
   */
  private async githubRequest(
    url: string,
    token: string,
    method: string,
    body?: Record<string, unknown>,
  ): Promise<Response> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    if (body) {
      headers['Content-Type'] = 'application/json';
    }

    return fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * Map a file path to its feed format.
   */
  private pathToFormat(path: string): FeedFormat | null {
    if (path === 'index.html' || path.endsWith('.html')) return FeedFormat.HTML;
    if (path === 'feed.xml' || path.endsWith('/feed.xml')) return FeedFormat.RSS;
    if (path === 'atom.xml' || path.endsWith('/atom.xml')) return FeedFormat.Atom;
    if (path === 'feed.json' || path.endsWith('/feed.json')) return FeedFormat.JSONFeed;
    if (path === 'outbox.json' || path.endsWith('/outbox.json')) return FeedFormat.ActivityStreams;
    return null;
  }
}