/**
 * Application ports barrel export.
 *
 * These are the interfaces that adapters must implement.
 * The application layer depends on these ports, not on concrete implementations.
 */

export type { GitPort } from './git.js';
export type { StoragePort } from './storage.js';
export type { PublisherPort } from './publisher.js';
export type { ResolverPort } from './resolver.js';
export type { GeneratorPort, GeneratedFile } from './generator.js';