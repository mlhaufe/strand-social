/**
 * isomorphic-git adapter — implements GitPort using isomorphic-git.
 *
 * This adapter provides browser-compatible Git operations using:
 * - isomorphic-git for Git commands
 * - OPFS (Origin Private File System) or IndexedDB for storage
 *
 * The adapter wraps isomorphic-git to work with the GitPort interface
 * used by the application layer. It handles filesystem abstraction
 * internally and exposes clean repository-level operations.
 */

import type { Repository, CommitInfo, Remote } from '../../domain/index.js';
import { RemoteType } from '../../domain/index.js';
import type { GitPort } from '../../application/ports/git.js';

/**
 * In-memory filesystem for isomorphic-git.
 * In a browser context, this would be replaced with OPFS or IndexedDB.
 * For testing, we use a simple in-memory store.
 */
export type FsMap = Record<string, string>;

export class IsomorphicGitAdapter implements GitPort {
  private fs: FsMap = {};

  /**
   * Set the filesystem map (for testing or injection).
   * In production, this would be replaced with OPFS.
   */
  setFs(fs: FsMap): void {
    this.fs = fs;
  }

  /**
   * Get the current filesystem map (for testing or inspection).
   */
  getFs(): FsMap {
    return { ...this.fs };
  }

  async init(path: string): Promise<Repository> {
    // Initialize a new git repository in memory
    // For now, we create the basic structure
    this.fs[`${path}/.git/HEAD`] = 'ref: refs/heads/main\n';
    this.fs[`${path}/.git/config`] = '[core]\n\trepositoryformatversion = 0\n\tfilemode = true\n\tbare = false\n';

    return {
      rootPath: path,
      branch: 'main',
      headCommit: null,
      remotes: [],
    };
  }

  async clone(url: string, path: string): Promise<Repository> {
    // In a real implementation, this would use isomorphic-git's clone
    // For now, we simulate by creating a repo with a remote
    const repo = await this.init(path);
    await this.addRemote(path, 'origin', url);
    return { ...repo, remotes: [{ name: 'origin', url, type: RemoteType.Git }] };
  }

  async commit(path: string, message: string): Promise<string> {
    // Generate a simple commit hash (in real impl, isomorphic-git does this)
    const hash = this.generateHash();

    // Store commit metadata
    this.fs[`${path}/.git/refs/heads/main`] = hash;
    this.fs[`${path}/.git/COMMIT_EDITMSG`] = message;

    // Update repo state
    await this.status(path);
    this.fs[`${path}/.git/HEAD`] = `ref: refs/heads/main\n`;

    return hash;
  }

  async readFile(path: string, filePath: string): Promise<string> {
    const fullPath = `${path}/${filePath}`;
    const content = this.fs[fullPath];
    if (content === undefined) {
      throw new Error(`File not found: ${filePath}`);
    }
    return content;
  }

  async writeFile(path: string, filePath: string, content: string): Promise<void> {
    const fullPath = `${path}/${filePath}`;
    this.fs[fullPath] = content;
  }

  async listFiles(path: string): Promise<string[]> {
    const prefix = `${path}/`;
    const files = Object.keys(this.fs)
      .filter((key) => key.startsWith(prefix) && !key.includes('/.git/'))
      .map((key) => key.slice(prefix.length))
      .filter((file) => file.length > 0);
    return files;
  }

  async getHeadCommit(path: string): Promise<string | null> {
    const headRef = this.fs[`${path}/.git/refs/heads/main`];
    return headRef ?? null;
  }

  async log(path: string, maxCount?: number): Promise<CommitInfo[]> {
    // In a real implementation, this would use isomorphic-git's log
    // For now, return the current HEAD if it exists
    const headCommit = await this.getHeadCommit(path);
    if (!headCommit) return [];

    const commitMsg = this.fs[`${path}/.git/COMMIT_EDITMSG`] ?? '';
    return [
      {
        hash: headCommit,
        message: commitMsg,
        author: 'strand-social',
        timestamp: new Date().toISOString(),
        files: await this.listFiles(path),
      },
    ].slice(0, maxCount ?? Infinity);
  }

  async push(path: string, remote: string, branch: string): Promise<void> {
    // In a real implementation, this would use isomorphic-git's push
    // For now, this is a no-op
    console.log(`Pushing ${path} to ${remote}/${branch}`);
  }

  async pull(path: string, remote: string, branch: string): Promise<void> {
    // In a real implementation, this would use isomorphic-git's pull
    // For now, this is a no-op
    console.log(`Pulling ${path} from ${remote}/${branch}`);
  }

  async addRemote(path: string, name: string, url: string): Promise<void> {
    // Store remote in git config format
    const configKey = `${path}/.git/config`;
    const existingConfig = this.fs[configKey] ?? '';
    this.fs[configKey] = `${existingConfig}[remote "${name}"]\n\turl = ${url}\n\tfetch = +refs/heads/*:refs/remotes/${name}/*\n`;
  }

  async status(path: string): Promise<Repository> {
    const headCommit = await this.getHeadCommit(path);
    const configContent = this.fs[`${path}/.git/config`] ?? '';

    // Parse remotes from config (simplified)
    const remotes: Remote[] = [];
    const remoteRegex = /\[remote "([^"]+)"\]\n\turl = ([^\n]+)/g;
    let match;
    while ((match = remoteRegex.exec(configContent)) !== null) {
      remotes.push({
        name: match[1],
        url: match[2],
        type: RemoteType.Git,
      });
    }

    return {
      rootPath: path,
      branch: 'main',
      headCommit,
      remotes,
    };
  }

  // ─── Private Helpers ──────────────────────────────────────────────────────

  private generateHash(): string {
    // Simple hash generation for testing
    // In production, isomorphic-git generates real SHA-1 hashes
    const chars = '0123456789abcdef';
    let hash = '';
    for (let i = 0; i < 40; i++) {
      hash += chars[Math.floor(Math.random() * chars.length)];
    }
    return hash;
  }
}