/**
 * ResolveIdentity use case — discovers another user's repository and public key.
 *
 * This is the primary discovery flow:
 * 1. Take an identifier (DID, handle, URL)
 * 2. Try each resolver in order until one succeeds
 * 3. Return the resolved identity (repository URL, public key, etc.)
 */

import type { ResolvedIdentity } from '../../domain/index.js';
import type { ResolverPort } from '../ports/index.js';

export interface ResolveIdentityInput {
  /** The identifier to resolve (DID, handle, URL, etc.) */
  identifier: string;
}

export interface ResolveIdentityOutput {
  identity: ResolvedIdentity;
}

export async function resolveIdentity(
  resolvers: ResolverPort[],
  input: ResolveIdentityInput,
): Promise<ResolveIdentityOutput> {
  let lastError: Error | null = null;

  // Try each resolver in order until one succeeds
  for (const resolver of resolvers) {
    try {
      const isAvailable = await resolver.isAvailable();
      if (!isAvailable) continue;

      const identity = await resolver.resolve(input.identifier);
      if (identity) {
        return { identity };
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }

  throw new Error(
    `Could not resolve identity "${input.identifier}": ${lastError?.message ?? 'No resolver succeeded'}`,
  );
}