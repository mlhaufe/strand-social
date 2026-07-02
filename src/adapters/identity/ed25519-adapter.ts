/**
 * Ed25519 identity adapter — implements identity operations using @noble/ed25519.
 *
 * Provides keypair generation, signing, and verification for Ed25519 keys.
 * Also creates Actor and Identity domain objects from keypairs.
 *
 * Uses the async API from @noble/ed25519 v3 which leverages WebCrypto for SHA-512,
 * making it compatible with browser environments without needing to polyfill.
 */

import * as ed25519 from '@noble/ed25519';
import type {
  KeyPair,
  Actor,
  Identity,
  Did,
  SignedObject,
} from '../../domain/index.js';
import {
  createDidFromPublicKey,
  publicKeyToMultibase,
} from '../../domain/index.js';
import { bytesToBase64, base64ToBytes } from '../utils/base64.js';

// Re-export for backward compatibility — canonical implementation is in domain layer
export { publicKeyToMultibase };

export class Ed25519IdentityAdapter {
  /**
   * Generate a new Ed25519 keypair.
   * Uses the async API which leverages WebCrypto for SHA-512.
   */
  async generateKeyPair(): Promise<KeyPair> {
    const { secretKey, publicKey } = await ed25519.keygenAsync();
    // Store the 32-byte secret key as the "private key" for our domain
    // @noble/ed25519 v3 uses 32-byte secret keys (RFC 8032 seed format)
    return {
      publicKey,
      privateKey: secretKey,
    };
  }

  /**
   * Sign data with an Ed25519 private key.
   * @param privateKey - The 32-byte secret key (RFC 8032 seed)
   * @param data - The data to sign
   * @returns The 64-byte signature
   */
  async sign(privateKey: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
    return ed25519.signAsync(data, privateKey);
  }

  /**
   * Verify an Ed25519 signature.
   * @param publicKey - The 32-byte public key
   * @param signature - The 64-byte signature
   * @param data - The data that was signed
   * @returns true if the signature is valid
   */
  async verify(publicKey: Uint8Array, signature: Uint8Array, data: Uint8Array): Promise<boolean> {
    return ed25519.verifyAsync(signature, data, publicKey);
  }

  /**
   * Create a full Actor domain object from a keypair.
   */
  createActor(
    keypair: KeyPair,
    options: {
      name: string;
      preferredUsername: string;
      summary?: string;
      domain?: string;
    },
  ): Actor {
    const did = createDidFromPublicKey(keypair.publicKey);

    return {
      id: did,
      name: options.name,
      preferredUsername: options.preferredUsername,
      summary: options.summary,
      url: options.domain ? `https://${options.domain}/` : undefined,
      publicKey: {
        id: `${did}#key-1`,
        owner: did,
        publicKeyMultibase: publicKeyToMultibase(keypair.publicKey),
        publicKeyBase64: bytesToBase64(keypair.publicKey),
        algorithm: 'Ed25519',
      },
      created: new Date().toISOString(),
    };
  }

  /**
   * Create a full Identity (Actor + keypair) from a generated keypair.
   */
  createIdentity(
    keypair: KeyPair,
    options: {
      name: string;
      preferredUsername: string;
      summary?: string;
      domain?: string;
    },
  ): Identity {
    const actor = this.createActor(keypair, options);
    return { actor, keypair };
  }

  /**
   * Sign any object, producing a SignedObject.
   * The object is canonicalized (JSON.stringify) before signing.
   */
  async signObject(privateKey: Uint8Array, object: unknown, signerDid: Did): Promise<SignedObject> {
    const canonicalized = JSON.stringify(object);
    const data = new TextEncoder().encode(canonicalized);
    const signature = await this.sign(privateKey, data);

    return {
      object,
      signedAt: new Date().toISOString(),
      signer: signerDid,
      signature: bytesToBase64(signature),
    };
  }

  /**
   * Verify a SignedObject's signature.
   * Returns true if the signature is valid for the given public key.
   */
  async verifySignedObject(signed: SignedObject, publicKey: Uint8Array): Promise<boolean> {
    const canonicalized = JSON.stringify(signed.object);
    const data = new TextEncoder().encode(canonicalized);
    const signature = base64ToBytes(signed.signature);
    return this.verify(publicKey, signature, data);
  }

  /**
   * Export a keypair to a serializable format for storage.
   */
  exportKeyPair(keypair: KeyPair): { publicKeyBase64: string; privateKeyBase64: string } {
    return {
      publicKeyBase64: bytesToBase64(keypair.publicKey),
      privateKeyBase64: bytesToBase64(keypair.privateKey),
    };
  }

  /**
   * Import a keypair from a serialized format.
   */
  importKeyPair(data: { publicKeyBase64: string; privateKeyBase64: string }): KeyPair {
    return {
      publicKey: base64ToBytes(data.publicKeyBase64),
      privateKey: base64ToBytes(data.privateKeyBase64),
    };
  }
}