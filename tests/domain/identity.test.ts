import { describe, it, expect } from 'vitest';
import {
  createDidFromPublicKey,
  createWebFingerHandle,
  isValidSignedObject,
  publicKeyToMultibase,
  type SignedObject,
} from '../../src/domain/identity.js';

describe('Identity Domain', () => {
  // ─── createDidFromPublicKey ──────────────────────────────────────────────

  describe('createDidFromPublicKey', () => {
    it('should create a DID from an Ed25519 public key', () => {
      const publicKey = new Uint8Array(32).fill(1);
      const did = createDidFromPublicKey(publicKey);
      expect(did).toMatch(/^did:key:z/);
    });

    it('should produce different DIDs for different keys', () => {
      const key1 = new Uint8Array(32).fill(1);
      const key2 = new Uint8Array(32).fill(2);
      const did1 = createDidFromPublicKey(key1);
      const did2 = createDidFromPublicKey(key2);
      expect(did1).not.toBe(did2);
    });

    it('should produce a standards-compliant did:key with multibase base58btc encoding', () => {
      // Use a known Ed25519 public key and verify the DID matches the spec
      const publicKey = new Uint8Array(32).fill(1);
      const did = createDidFromPublicKey(publicKey);
      // did:key format: did:key:z<Base58BTC(0xed01 + publicKey)>
      // The multibase 'z' prefix means base58btc encoding
      // The result should NOT contain hex characters (no a-f except as base58 chars)
      // and should be significantly shorter than a hex encoding would be
      const multibasePart = did.slice('did:key:'.length);
      expect(multibasePart).toMatch(/^z/);
      // Verify it's proper base58btc (no 0, O, I, l characters)
      const base58 = multibasePart.slice(1); // remove 'z' prefix
      expect(base58).toMatch(/^[123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz]+$/);
    });
  });

  // ─── publicKeyToMultibase ──────────────────────────────────────────────

  describe('publicKeyToMultibase', () => {
    it('should encode an Ed25519 public key with multicodec prefix as multibase base58btc', () => {
      const publicKey = new Uint8Array(32).fill(1);
      const multibase = publicKeyToMultibase(publicKey);
      // Multibase 'z' prefix = base58btc
      expect(multibase).toMatch(/^z/);
      // Should be valid base58btc characters (no 0, O, I, l)
      const base58 = multibase.slice(1);
      expect(base58).toMatch(/^[123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz]+$/);
    });

    it('should produce the same multibase as the DID suffix', () => {
      const publicKey = new Uint8Array(32).fill(1);
      const did = createDidFromPublicKey(publicKey);
      const multibase = publicKeyToMultibase(publicKey);
      // did:key:z<multibase> — the DID suffix should be the multibase value
      expect(did).toBe(`did:key:${multibase}`);
    });
  });

  // ─── createWebFingerHandle ──────────────────────────────────────────────

  describe('createWebFingerHandle', () => {
    it('should create a WebFinger handle from username and domain', () => {
      const handle = createWebFingerHandle('alice', 'example.com');
      expect(handle).toBe('@alice@example.com');
    });
  });

  // ─── isValidSignedObject ────────────────────────────────────────────────

  describe('isValidSignedObject', () => {
    it('should return true for a valid signed object', () => {
      const signed: SignedObject = {
        object: { type: 'Note', content: 'Hello' },
        signedAt: '2025-01-01T00:00:00Z',
        signer: 'did:key:z1234',
        signature: 'base64signature',
      };
      expect(isValidSignedObject(signed)).toBe(true);
    });

    it('should return false for missing object', () => {
      const signed = {
        object: undefined,
        signedAt: '2025-01-01T00:00:00Z',
        signer: 'did:key:z1234',
        signature: 'base64signature',
      } satisfies Partial<SignedObject> as SignedObject;
      expect(isValidSignedObject(signed)).toBe(false);
    });

    it('should return false for empty signer', () => {
      const signed: SignedObject = {
        object: { type: 'Note' },
        signedAt: '2025-01-01T00:00:00Z',
        signer: '',
        signature: 'base64signature',
      };
      expect(isValidSignedObject(signed)).toBe(false);
    });

    it('should return false for empty signature', () => {
      const signed: SignedObject = {
        object: { type: 'Note' },
        signedAt: '2025-01-01T00:00:00Z',
        signer: 'did:key:z1234',
        signature: '',
      };
      expect(isValidSignedObject(signed)).toBe(false);
    });
  });
});