/**
 * Create identity use case — generates a new Ed25519 keypair and
 * creates an Actor/Identity from it.
 *
 * This is the primary entry point for onboarding a new user:
 * 1. Generate a keypair
 * 2. Create an Actor with the public key
 * 3. Return the full Identity (actor + keypair)
 */

import type { Identity, Actor } from '../../domain/index.js';
import type { KeyPair } from '../../domain/index.js';

/**
 * Port for identity operations (key generation, signing, verification).
 * Implemented by Ed25519IdentityAdapter.
 */
export interface IdentityPort {
  generateKeyPair(): Promise<KeyPair>;
  createActor(
    keypair: KeyPair,
    options: {
      name: string;
      preferredUsername: string;
      summary?: string;
      domain?: string;
    },
  ): Actor;
  createIdentity(
    keypair: KeyPair,
    options: {
      name: string;
      preferredUsername: string;
      summary?: string;
      domain?: string;
    },
  ): Identity;
  sign(privateKey: Uint8Array, data: Uint8Array): Promise<Uint8Array>;
  verify(publicKey: Uint8Array, signature: Uint8Array, data: Uint8Array): Promise<boolean>;
  exportKeyPair(keypair: KeyPair): { publicKeyBase64: string; privateKeyBase64: string };
  importKeyPair(data: { publicKeyBase64: string; privateKeyBase64: string }): KeyPair;
}

/**
 * Create a new identity with a generated Ed25519 keypair.
 */
export async function createIdentity(
  identityPort: IdentityPort,
  options: {
    name: string;
    preferredUsername: string;
    summary?: string;
    domain?: string;
  },
): Promise<Identity> {
  const keypair = await identityPort.generateKeyPair();
  return identityPort.createIdentity(keypair, options);
}