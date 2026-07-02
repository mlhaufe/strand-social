/**
 * Storage port interface — defines what the application needs from a storage backend.
 *
 * Implementations: OPFS (Origin Private File System), IndexedDB, or in-memory for testing.
 */

export interface StoragePort {
  /** Read a file from storage */
  read(key: string): Promise<string | null>;

  /** Write a file to storage */
  write(key: string, content: string): Promise<void>;

  /** Delete a file from storage */
  delete(key: string): Promise<void>;

  /** List all keys in storage */
  list(prefix?: string): Promise<string[]>;

  /** Check if a key exists */
  exists(key: string): Promise<boolean>;

  /** Clear all data in storage */
  clear(): Promise<void>;
}