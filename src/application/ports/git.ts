/**
 * Git port interface — defines what the application needs from a Git implementation.
 *
 * This is the contract that any Git adapter must fulfill.
 * The application layer depends on this interface, not on isomorphic-git directly.
 * This allows swapping implementations (e.g., for testing or different backends).
 */

import type { Repository, CommitInfo } from '../../domain/index.js';

export interface GitPort {
  /** Initialize a new Git repository at the given path */
  init(path: string): Promise<Repository>;

  /** Clone a remote repository */
  clone(url: string, path: string): Promise<Repository>;

  /** Stage and commit all changes with a message */
  commit(path: string, message: string): Promise<string>;

  /** Read a file from the repository */
  readFile(path: string, filePath: string): Promise<string>;

  /** Write a file to the repository (stages but does not commit) */
  writeFile(path: string, filePath: string, content: string): Promise<void>;

  /** List all files in the repository */
  listFiles(path: string): Promise<string[]>;

  /** Get the current HEAD commit hash */
  getHeadCommit(path: string): Promise<string | null>;

  /** Get commit history (newest first) */
  log(path: string, maxCount?: number): Promise<CommitInfo[]>;

  /** Push to a remote */
  push(path: string, remote: string, branch: string): Promise<void>;

  /** Pull from a remote */
  pull(path: string, remote: string, branch: string): Promise<void>;

  /** Add a remote */
  addRemote(path: string, name: string, url: string): Promise<void>;

  /** Get repository status */
  status(path: string): Promise<Repository>;
}