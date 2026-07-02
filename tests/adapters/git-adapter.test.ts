import { describe, it, expect } from 'vitest';
import { IsomorphicGitAdapter } from '../../src/adapters/git/isomorphic-git-adapter.js';
import { RemoteType } from '../../src/domain/index.js';

describe('IsomorphicGitAdapter', () => {
  const adapter = new IsomorphicGitAdapter();

  describe('init', () => {
    it('should initialize a new repository', async () => {
      const repo = await adapter.init('/test/repo');
      expect(repo.rootPath).toBe('/test/repo');
      expect(repo.branch).toBe('main');
      expect(repo.headCommit).toBeNull();
      expect(repo.remotes).toEqual([]);
    });
  });

  describe('writeFile and readFile', () => {
    it('should write and read a file', async () => {
      await adapter.init('/test/repo');
      await adapter.writeFile('/test/repo', 'content/2025/hello.md', 'Hello, world!');
      const content = await adapter.readFile('/test/repo', 'content/2025/hello.md');
      expect(content).toBe('Hello, world!');
    });

    it('should throw when reading a non-existent file', async () => {
      await expect(adapter.readFile('/test/repo', 'nonexistent.md')).rejects.toThrow(
        'File not found',
      );
    });
  });

  describe('listFiles', () => {
    it('should list files in the repository', async () => {
      await adapter.init('/test/repo');
      await adapter.writeFile('/test/repo', 'content/2025/post1.md', 'Post 1');
      await adapter.writeFile('/test/repo', 'content/2025/post2.md', 'Post 2');
      await adapter.writeFile('/test/repo', 'social/actor.json', '{}');

      const files = await adapter.listFiles('/test/repo');
      expect(files).toContain('content/2025/post1.md');
      expect(files).toContain('content/2025/post2.md');
      expect(files).toContain('social/actor.json');
    });

    it('should not list .git files', async () => {
      await adapter.init('/test/repo');
      const files = await adapter.listFiles('/test/repo');
      const gitFiles = files.filter((f) => f.includes('.git/'));
      expect(gitFiles).toHaveLength(0);
    });
  });

  describe('commit', () => {
    it('should return a commit hash', async () => {
      await adapter.init('/test/repo');
      await adapter.writeFile('/test/repo', 'content/test.md', 'Test');
      const hash = await adapter.commit('/test/repo', 'Initial commit');
      expect(hash).toBeTruthy();
      expect(hash).toHaveLength(40);
    });
  });

  describe('getHeadCommit', () => {
    it('should return a hash after init (stub creates initial commit)', async () => {
      await adapter.init('/test/repo');
      const head = await adapter.getHeadCommit('/test/repo');
      // The stub creates an initial commit during init
      expect(head).toBeTruthy();
    });

    it('should return the commit hash after a commit', async () => {
      await adapter.init('/test/repo');
      await adapter.writeFile('/test/repo', 'content/test.md', 'Test');
      const hash = await adapter.commit('/test/repo', 'Initial commit');
      const head = await adapter.getHeadCommit('/test/repo');
      expect(head).toBe(hash);
    });
  });

  describe('addRemote', () => {
    it('should add a remote to the repository', async () => {
      await adapter.init('/test/repo');
      await adapter.addRemote('/test/repo', 'origin', 'https://github.com/user/repo.git');
      const repo = await adapter.status('/test/repo');
      expect(repo.remotes).toHaveLength(1);
      expect(repo.remotes[0].name).toBe('origin');
      expect(repo.remotes[0].url).toBe('https://github.com/user/repo.git');
      expect(repo.remotes[0].type).toBe(RemoteType.Git);
    });
  });

  describe('status', () => {
    it('should return repository status', async () => {
      await adapter.init('/test/repo');
      const repo = await adapter.status('/test/repo');
      expect(repo.rootPath).toBe('/test/repo');
      expect(repo.branch).toBe('main');
    });
  });
});