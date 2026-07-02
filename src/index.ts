/**
 * Strand Social — Local-first personal publishing platform.
 *
 * Main entry point. Exports domain entities, application use cases, and port interfaces.
 * Adapters and UI are loaded separately by the extension or application shell.
 */

// Domain — pure business logic, no dependencies
export * from './domain/index.js';

// Application — use cases and port interfaces
export * from './application/index.js';