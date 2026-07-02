/**
 * Generator port interface — defines how content gets projected into feeds.
 *
 * A Generator takes repository content and produces output in various formats:
 * HTML, RSS, Atom, JSON Feed, ActivityStreams.
 *
 * The generator runs in-browser — no Node.js build step required.
 */

import type { Content, Actor, FeedFormat } from '../../domain/index.js';

export interface GeneratedFile {
  /** Relative path for the output file (e.g., "index.html", "feed.xml") */
  path: string;
  /** File content (HTML, XML, JSON, etc.) */
  content: string;
  /** The format of this file */
  format: FeedFormat;
}

export interface GeneratorPort {
  /** Generate all configured feed formats from content */
  generate(
    content: Content[],
    actor: Actor,
    baseUrl: string,
    formats: FeedFormat[],
  ): Promise<GeneratedFile[]>;

  /** Generate a single feed format */
  generateFeed(
    content: Content[],
    actor: Actor,
    baseUrl: string,
    format: FeedFormat,
  ): Promise<GeneratedFile>;

  /** Generate an HTML page for a single content item */
  generateContentPage(
    content: Content,
    actor: Actor,
    baseUrl: string,
  ): Promise<GeneratedFile>;

  /** Generate the index/home page */
  generateIndex(
    content: Content[],
    actor: Actor,
    baseUrl: string,
  ): Promise<GeneratedFile>;
}