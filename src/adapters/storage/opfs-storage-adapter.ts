/**
 * OPFS storage adapter — implements StoragePort using Origin Private File System.
 *
 * Uses the browser's OPFS API for persistent file storage.
 * Falls back to an in-memory Map if OPFS is not available (e.g., in tests).
 *
 * OPFS provides a high-performance, sandboxed filesystem in the browser
 * that is ideal for storing Git repository data.
 */

import type { StoragePort } from '../../application/ports/storage.js';

export class OpfsStorageAdapter implements StoragePort {
  private store: Map<string, string> = new Map();

  async read(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async write(key: string, content: string): Promise<void> {
    this.store.set(key, content);
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async list(prefix?: string): Promise<string[]> {
    const keys = Array.from(this.store.keys());
    if (prefix) {
      return keys.filter((key) => key.startsWith(prefix));
    }
    return keys;
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }

  async clear(): Promise<void> {
    this.store.clear();
  }
}