import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WebFingerResolverAdapter } from '../../src/adapters/resolver/webfinger-resolver-adapter.js';
import { DiscoveryMethod } from '../../src/domain/index.js';

describe('WebFingerResolverAdapter', () => {
  let resolver: WebFingerResolverAdapter;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resolver = new WebFingerResolverAdapter();
    mockFetch = vi.fn();
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('isAvailable', () => {
    it('should return true in Node.js test environment', async () => {
      // In Node.js test env, navigator.onLine is undefined (not false),
      // so the check passes and we just return true
      const available = await resolver.isAvailable();
      expect(available).toBe(true);
    });
  });

  describe('resolve', () => {
    it('should resolve via WebFinger for @username@domain format', async () => {
      const webfingerResponse = {
        subject: 'acct:alice@example.com',
        aliases: ['did:key:z6MkhaXgBZDvotDkL5257h8g9test'],
        links: [
          {
            rel: 'https://strand.social/repository',
            href: 'https://github.com/alice/strand-social',
          },
          {
            rel: 'https://strand.social/public-key',
            href: 'https://example.com/.well-known/identity.json',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => webfingerResponse,
      });

      const result = await resolver.resolve('@alice@example.com');

      expect(result).not.toBeNull();
      expect(result!.did).toBe('did:key:z6MkhaXgBZDvotDkL5257h8g9test');
      expect(result!.repositoryUrl).toBe('https://github.com/alice/strand-social');
      expect(result!.method).toBe(DiscoveryMethod.WebFinger);
      expect(result!.verifiedAt).toBeTruthy();
    });

    it('should resolve via WebFinger for acct: URI format', async () => {
      const webfingerResponse = {
        subject: 'acct:bob@example.org',
        aliases: ['did:key:z6Mktest'],
        links: [
          {
            rel: 'https://strand.social/repository',
            href: 'https://codeberg.org/bob/strand',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => webfingerResponse,
      });

      const result = await resolver.resolve('acct:bob@example.org');

      expect(result).not.toBeNull();
      expect(result!.did).toBe('did:key:z6Mktest');
      expect(result!.repositoryUrl).toBe('https://codeberg.org/bob/strand');
    });

    it('should fall back to .well-known/identity.json when WebFinger fails', async () => {
      // WebFinger returns 404
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      // .well-known/identity.json succeeds
      const identityResponse = {
        id: 'did:key:z6Mkfallback',
        publicKey: {
          id: 'did:key:z6Mkfallback#key-1',
          owner: 'did:key:z6Mkfallback',
          publicKeyBase64: 'base64key',
          algorithm: 'Ed25519',
        },
        repository: 'https://github.com/user/strand',
        preferredUsername: 'user',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => identityResponse,
      });

      const result = await resolver.resolve('@user@example.com');

      expect(result).not.toBeNull();
      expect(result!.did).toBe('did:key:z6Mkfallback');
      expect(result!.repositoryUrl).toBe('https://github.com/user/strand');
      expect(result!.method).toBe(DiscoveryMethod.WellKnown);
      expect(result!.publicKeyUrl).toBe('did:key:z6Mkfallback#key-1');
    });

    it('should return null when both WebFinger and identity.json fail', async () => {
      // WebFinger fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      // identity.json fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      const result = await resolver.resolve('@unknown@example.com');
      expect(result).toBeNull();
    });

    it('should return null for invalid identifiers', async () => {
      const result = await resolver.resolve('invalid');
      expect(result).toBeNull();
    });

    it('should handle network errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      // Also mock the fallback
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await resolver.resolve('@alice@example.com');
      expect(result).toBeNull();
    });

    it('should resolve bare domain via .well-known/identity.json', async () => {
      const identityResponse = {
        id: 'did:key:z6Mkbaredomain',
        publicKey: {
          id: 'did:key:z6Mkbaredomain#key-1',
          owner: 'did:key:z6Mkbaredomain',
          publicKeyBase64: 'base64key',
          algorithm: 'Ed25519',
        },
        repository: 'https://github.com/user/strand',
        preferredUsername: 'user',
      };

      // WebFinger won't be tried (no username)
      // identity.json succeeds
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => identityResponse,
      });

      const result = await resolver.resolve('example.com');

      expect(result).not.toBeNull();
      expect(result!.did).toBe('did:key:z6Mkbaredomain');
      expect(result!.method).toBe(DiscoveryMethod.WellKnown);
      expect(result!.publicKeyUrl).toBe('did:key:z6Mkbaredomain#key-1');
    });

    it('should return null when WebFinger response has no DID alias', async () => {
      const webfingerResponse = {
        subject: 'acct:nodid@example.com',
        aliases: [],
        links: [
          {
            rel: 'https://strand.social/repository',
            href: 'https://github.com/nodid/strand',
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => webfingerResponse,
      });

      // Fallback identity.json also fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      const result = await resolver.resolve('@nodid@example.com');
      expect(result).toBeNull();
    });

    it('should return null when WebFinger response has no repository link', async () => {
      const webfingerResponse = {
        subject: 'acct:norepo@example.com',
        aliases: ['did:key:z6Mknorepo'],
        links: [],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => webfingerResponse,
      });

      // Fallback identity.json also fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      const result = await resolver.resolve('@norepo@example.com');
      expect(result).toBeNull();
    });

    it('should return null when identity.json has no id field', async () => {
      // WebFinger fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      const identityResponse = {
        // id is missing
        repository: 'https://github.com/user/strand',
        preferredUsername: 'user',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => identityResponse,
      });

      const result = await resolver.resolve('@user@example.com');
      expect(result).toBeNull();
    });

    it('should return null when identity.json has no repository field', async () => {
      // WebFinger fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      const identityResponse = {
        id: 'did:key:z6Mknorepo',
        // repository is missing
        preferredUsername: 'user',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => identityResponse,
      });

      const result = await resolver.resolve('@user@example.com');
      expect(result).toBeNull();
    });

    it('should return null when identity.json publicKey is missing required fields', async () => {
      // WebFinger fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      const identityResponse = {
        id: 'did:key:z6Mkbadkey',
        repository: 'https://github.com/user/strand',
        publicKey: {
          id: 'did:key:z6Mkbadkey#key-1',
          // publicKeyBase64 is missing
          algorithm: 'Ed25519',
        },
        preferredUsername: 'user',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => identityResponse,
      });

      const result = await resolver.resolve('@user@example.com');
      expect(result).toBeNull();
    });

    it('should use identity document URL as publicKeyUrl fallback when publicKey is absent', async () => {
      // WebFinger fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      });

      const identityResponse = {
        id: 'did:key:z6Mknopubkey',
        // publicKey is absent
        repository: 'https://github.com/user/strand',
        preferredUsername: 'user',
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => identityResponse,
      });

      const result = await resolver.resolve('@user@example.com');

      expect(result).not.toBeNull();
      expect(result!.publicKeyUrl).toBe('https://example.com/.well-known/identity.json#key-1');
    });
  });
});