/**
 * Publisher port interface — defines how content gets published.
 *
 * A Publisher takes generated content and pushes it to a remote destination.
 * Implementations: GitHub Pages, IPFS, cloud storage, generic Git remote.
 */

import type { PublicationRef, PublicationConfig } from '../../domain/index.js';

export interface PublisherPort {
  /** Publish content to the configured destination */
  publish(
    content: Map<string, string>,
    config: PublicationConfig,
  ): Promise<PublicationRef[]>;

  /** Check if the publisher is available and configured */
  isAvailable(): Promise<boolean>;

  /** Get the base URL where published content will be accessible */
  getBaseUrl(config: PublicationConfig): string;
}