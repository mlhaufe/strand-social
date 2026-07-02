/**
 * Resolver port interface — defines how identities are discovered.
 *
 * A Resolver takes an identity (DID, handle, URL) and finds their repository.
 * Implementations: DNS/.well-known, DID resolution, Git forge lookup, Nostr relay.
 */

import type { ResolvedIdentity } from '../../domain/index.js';

export interface ResolverPort {
  /** Resolve an identity to find their repository and public key */
  resolve(identifier: string): Promise<ResolvedIdentity | null>;

  /** Check if the resolver is available */
  isAvailable(): Promise<boolean>;
}