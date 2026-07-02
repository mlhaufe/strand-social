/**
 * Identity domain entities — pure business logic, no external dependencies.
 *
 * This module defines identity types for Strand Social:
 * - Actor (the person or entity publishing content)
 * - Keypair (Ed25519 public/private key pair)
 * - Identity (the combination of actor + keypair)
 *
 * Identity is based on Ed25519 keypairs, not crypto wallets.
 * Identity should outlive ecosystems.
 */

// ─── Branded Types ──────────────────────────────────────────────────────────

/**
 * A public key in multibase format.
 * Used for verification and as part of the actor's identity.
 */
export type PublicKeyMultibase = string & { readonly __brand: 'PublicKeyMultibase' };

/**
 * A DID (Decentralized Identifier) for the actor.
 * Format: did:key:z... (Ed25519 public key encoded)
 */
export type Did = string & { readonly __brand: 'Did' };

/**
 * A WebFinger-compatible handle.
 * Format: @username@domain
 */
export type WebFingerHandle = string & { readonly __brand: 'WebFingerHandle' };

// ─── Keypair ────────────────────────────────────────────────────────────────

/**
 * An Ed25519 keypair for signing and verification.
 *
 * The private key is stored separately and should never be
 * included in federated data. Only the public key is shared.
 */
export interface KeyPair {
  /** Ed25519 public key bytes (32 bytes) */
  publicKey: Uint8Array;
  /** Ed25519 secret key bytes (32 bytes — RFC 8032 seed format) */
  privateKey: Uint8Array;
}

/**
 * Public key information suitable for sharing/federation.
 * This is what goes in actor.json and .well-known/identity.json.
 */
export interface PublicKeyInfo {
  /** Key identifier URL (e.g., "did:key:z6Mk...#key-1") */
  id: string;
  /** The owner of this key (DID or URL) */
  owner: Did;
  /** The public key in multibase format (e.g., "z6Mk...") */
  publicKeyMultibase: PublicKeyMultibase;
  /** The public key bytes, base64-encoded */
  publicKeyBase64: string;
  /** Key algorithm */
  algorithm: 'Ed25519';
}

// ─── Actor ───────────────────────────────────────────────────────────────────

/**
 * An Actor represents the person or entity publishing content.
 * This maps to ActivityStreams Actor.
 */
export interface Actor {
  /** Unique identifier — DID derived from the public key */
  id: Did;
  /** Human-readable display name */
  name: string;
  /** Preferred username (e.g., "alice") */
  preferredUsername: string;
  /** Short bio/summary */
  summary?: string;
  /** URL to the actor's profile page */
  url?: string;
  /** Icon/avatar URL */
  icon?: {
    type: 'Image';
    url: string;
    mediaType: string;
  };
  /** Public key for verification */
  publicKey: PublicKeyInfo;
  /** When the actor was created */
  created: string;
}

// ─── Identity ────────────────────────────────────────────────────────────────

/**
 * The complete identity — combines an Actor with their keypair.
 * The keypair is never federated; only the Actor (with public key) is shared.
 */
export interface Identity {
  /** The actor (public identity) */
  actor: Actor;
  /** The keypair (private — never federated) */
  keypair: KeyPair;
}

// ─── Signed Object ──────────────────────────────────────────────────────────

/**
 * A signed object — any domain object that has been cryptographically signed.
 * This is the basis for verifiable content in the federation layer.
 */
export interface SignedObject {
  /** The object being signed */
  object: unknown;
  /** ISO 8601 timestamp of when the signature was created */
  signedAt: string;
  /** The DID of the signer */
  signer: Did;
  /** Ed25519 signature bytes, base64-encoded */
  signature: string;
}

// ─── Multibase / Base58BTC Encoding ───────────────────────────────────────

/**
 * Simple Base58BTC encoding (Bitcoin alphabet).
 * Used for DID:key identifiers and multibase public keys.
 */
function base58btcEncode(data: Uint8Array): string {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const bytes = Array.from(data);

  // Count leading zeros
  let leadingZeros = 0;
  for (const byte of bytes) {
    if (byte === 0) leadingZeros++;
    else break;
  }

  // Convert to big integer
  let num = 0n;
  for (const byte of bytes) {
    num = num * 256n + BigInt(byte);
  }

  // Encode to base58
  let result = '';
  while (num > 0n) {
    const remainder = num % 58n;
    num = num / 58n;
    result = alphabet[Number(remainder)] + result;
  }

  // Add leading '1' for each leading zero byte
  return '1'.repeat(leadingZeros) + result;
}

/**
 * Encode an Ed25519 public key as multibase (z + base58btc).
 * The multicodec prefix for Ed25519 is 0xed01.
 * Used for DID:key identifiers and public key representation.
 */
export function publicKeyToMultibase(publicKey: Uint8Array): PublicKeyMultibase {
  const multicodec = new Uint8Array([0xed, 0x01, ...publicKey]);
  const base58 = base58btcEncode(multicodec);
  return `z${base58}` as PublicKeyMultibase;
}

// ─── Factory Functions ──────────────────────────────────────────────────────

/**
 * Create a DID:key from an Ed25519 public key.
 *
 * Produces a standards-compliant DID:key identifier using
 * multibase base58btc encoding with the Ed25519 multicodec prefix (0xed01).
 *
 * Format: did:key:z<Base58BTC(multicodec-prefix + public-key-bytes)>
 *
 * @see https://w3c-ccg.github.io/did-method-key/
 */
export function createDidFromPublicKey(publicKey: Uint8Array): Did {
  const multibase = publicKeyToMultibase(publicKey);
  return `did:key:${multibase}` as Did;
}

/**
 * Create a WebFinger handle from a username and domain.
 */
export function createWebFingerHandle(username: string, domain: string): WebFingerHandle {
  return `@${username}@${domain}` as WebFingerHandle;
}

/**
 * Verify that a signed object's signature is valid.
 * This is a domain-level validation — the actual crypto is in the adapter.
 * Here we just check structural validity.
 */
export function isValidSignedObject(signed: SignedObject): boolean {
  return (
    typeof signed.object !== 'undefined' &&
    signed.signedAt.length > 0 &&
    signed.signer.length > 0 &&
    signed.signature.length > 0
  );
}