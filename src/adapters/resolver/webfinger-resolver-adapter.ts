/**
 * WebFinger resolver adapter — implements ResolverPort.
 *
 * Resolves identities via:
 * 1. .well-known/webfinger (RFC 7033)
 * 2. .well-known/identity.json (Strand Social convention)
 *
 * In a browser extension context, this uses fetch() to discover
 * remote identities and their repositories.
 */

import type { ResolverPort } from '../../application/ports/resolver.js';
import type { ResolvedIdentity } from '../../domain/index.js';
import { DiscoveryMethod } from '../../domain/index.js';

/**
 * WebFinger JSON Resource Descriptor (JRD).
 * See RFC 7033: https://tools.ietf.org/html/rfc7033
 */
interface WebFingerJRD {
  subject?: string;
  aliases?: string[];
  links?: Array<{
    rel?: string;
    type?: string;
    href?: string;
    titles?: Record<string, string>;
    properties?: Record<string, string>;
  }>;
  properties?: Record<string, string>;
}

/**
 * Strand Social identity.json format.
 * Placed at .well-known/identity.json on the actor's domain.
 */
interface StrandIdentityDocument {
  id: string;
  publicKey: {
    id: string;
    owner: string;
    publicKeyBase64: string;
    algorithm: string;
  };
  repository: string;
  preferredUsername: string;
  name?: string;
  summary?: string;
}

export class WebFingerResolverAdapter implements ResolverPort {
  /**
   * Resolve an identity to find their repository and public key.
   *
   * Accepts:
   * - WebFinger handles: @username@domain or acct:username@domain
   * - URLs: https://domain/.well-known/identity.json
   * - DIDs: did:key:z...
   *
   * Tries WebFinger first, then falls back to .well-known/identity.json.
   */
  async resolve(identifier: string): Promise<ResolvedIdentity | null> {
    // Normalize the identifier
    const normalized = this.normalizeIdentifier(identifier);
    if (!normalized) return null;

    // Try WebFinger resolution
    const webfingerResult = await this.resolveViaWebFinger(normalized);
    if (webfingerResult) return webfingerResult;

    // Try .well-known/identity.json
    const identityResult = await this.resolveViaIdentityJson(normalized);
    if (identityResult) return identityResult;

    return null;
  }

  /**
   * Check if the resolver is available (has network access).
   */
  async isAvailable(): Promise<boolean> {
    if (typeof navigator !== 'undefined' && 'onLine' in navigator && !navigator.onLine) {
      return false;
    }
    return true;
  }

  /**
   * Normalize an identifier to extract username and domain.
   */
  private normalizeIdentifier(identifier: string): { username: string; domain: string } | null {
    // Handle acct: URI
    if (identifier.startsWith('acct:')) {
      const parts = identifier.slice(5).split('@');
      if (parts.length === 2) {
        return { username: parts[0], domain: parts[1] };
      }
    }

    // Handle @username@domain format
    if (identifier.startsWith('@')) {
      const parts = identifier.slice(1).split('@');
      if (parts.length === 2) {
        return { username: parts[0], domain: parts[1] };
      }
    }

    // Handle username@domain format
    if (identifier.includes('@')) {
      const parts = identifier.split('@');
      if (parts.length === 2) {
        return { username: parts[0], domain: parts[1] };
      }
    }

    // Handle bare domain (try .well-known/identity.json)
    if (identifier.match(/^https?:\/\//)) {
      try {
        const url = new URL(identifier);
        return { username: '', domain: url.hostname };
      } catch {
        return null;
      }
    }

    // Handle bare domain without protocol
    if (identifier.includes('.')) {
      return { username: '', domain: identifier };
    }

    return null;
  }

  /**
   * Resolve via WebFinger (RFC 7033).
   */
  private async resolveViaWebFinger(
    normalized: { username: string; domain: string },
  ): Promise<ResolvedIdentity | null> {
    if (!normalized.username) return null;

    const url = `https://${normalized.domain}/.well-known/webfinger?resource=acct:${normalized.username}@${normalized.domain}`;

    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/jrd+json' },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) return null;

      const jrd = await response.json() as WebFingerJRD;

      // Look for Strand Social repository link
      const repoLink = jrd.links?.find(
        (link) => link.rel === 'https://strand.social/repository',
      );
      if (!repoLink?.href) return null;

      // Look for public key link
      const keyLink = jrd.links?.find(
        (link) => link.rel === 'https://strand.social/public-key',
      );

      // Extract DID from aliases — required field
      const did = jrd.aliases?.find((a) => a.startsWith('did:key:'));
      if (!did) return null;

      return {
        did,
        repositoryUrl: repoLink.href,
        publicKeyUrl: keyLink?.href ?? `https://${normalized.domain}/.well-known/identity.json`,
        method: DiscoveryMethod.WebFinger,
        verifiedAt: new Date().toISOString(),
      };
    } catch {
      return null;
    }
  }

  /**
   * Resolve via .well-known/identity.json (Strand Social convention).
   */
  private async resolveViaIdentityJson(
    normalized: { username: string; domain: string },
  ): Promise<ResolvedIdentity | null> {
    const url = `https://${normalized.domain}/.well-known/identity.json`;

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) return null;

      const identity = await response.json() as StrandIdentityDocument;

      // Validate required fields
      if (!identity.id || !identity.repository) return null;

      // Validate publicKey block if present
      const pubKey = identity.publicKey;
      if (pubKey) {
        if (!pubKey.id || !pubKey.publicKeyBase64 || !pubKey.algorithm) return null;
      }

      // Use the publicKey.id URL if available, otherwise derive from the identity document
      const publicKeyUrl = pubKey?.id
        ?? `https://${normalized.domain}/.well-known/identity.json#key-1`;

      return {
        did: identity.id,
        repositoryUrl: identity.repository,
        publicKeyUrl,
        method: DiscoveryMethod.WellKnown,
        verifiedAt: new Date().toISOString(),
      };
    } catch {
      return null;
    }
  }
}