import { describe, it, expect, beforeEach } from 'vitest';
import { OpfsStorageAdapter } from '../../src/adapters/storage/opfs-storage-adapter.js';

describe('OpfsStorageAdapter', () => {
  const storage = new OpfsStorageAdapter();

  beforeEach(async () => {
    await storage.clear();
  });

  describe('write and read', () => {
    it('should write and read a value', async () => {
      await storage.write('key1', 'value1');
      const result = await storage.read('key1');
      expect(result).toBe('value1');
    });

    it('should return null for non-existent keys', async () => {
      const result = await storage.read('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete a value', async () => {
      await storage.write('key1', 'value1');
      await storage.delete('key1');
      const result = await storage.read('key1');
      expect(result).toBeNull();
    });
  });

  describe('list', () => {
    it('should list all keys', async () => {
      await storage.write('content/post1.md', 'Post 1');
      await storage.write('content/post2.md', 'Post 2');
      await storage.write('social/actor.json', '{}');

      const keys = await storage.list();
      expect(keys).toHaveLength(3);
      expect(keys).toContain('content/post1.md');
    });

    it('should list keys with a prefix', async () => {
      await storage.write('content/post1.md', 'Post 1');
      await storage.write('content/post2.md', 'Post 2');
      await storage.write('social/actor.json', '{}');

      const keys = await storage.list('content/');
      expect(keys).toHaveLength(2);
      expect(keys).not.toContain('social/actor.json');
    });
  });

  describe('exists', () => {
    it('should return true for existing keys', async () => {
      await storage.write('key1', 'value1');
      expect(await storage.exists('key1')).toBe(true);
    });

    it('should return false for non-existent keys', async () => {
      expect(await storage.exists('nonexistent')).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear all data', async () => {
      await storage.write('key1', 'value1');
      await storage.write('key2', 'value2');
      await storage.clear();
      expect(await storage.list()).toHaveLength(0);
    });
  });
});