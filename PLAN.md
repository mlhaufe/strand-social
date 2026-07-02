# Plan: Strand Social — Local-First Personal Publishing Platform

## TL;DR

Build a browser-based local-first personal publishing platform using Git as the canonical store, Markdown for content, a custom static generator for projections (HTML/RSS/Atom/ActivityStreams), and pluggable Publisher/Resolver adapters for publication and discovery. PGlite is deferred to a later phase as a query index.

## Architecture Overview

```
Browser Extension
      ↓
Git Repository (canonical)
      ↓
Markdown + frontmatter content
      ↓
Static Generator → HTML, RSS, Atom, JSON Feed, ActivityStreams
      ↓
Publish Adapter → push to remotes (GitHub Pages, IPFS, etc.)
      ↓
Discovery Adapter → resolve identities (DNS, DID, Git forge, etc.)
```

## Tech Stack

- **Language**: TypeScript
- **UI**: Vanilla Web Components (no framework — Nuxt/Nuxt UI rejected)
- **Git**: isomorphic-git (browser-compatible pure JS Git)
- **Package manager**: npm (single package, not monorepo)
- **Browser extension**: Manifest V3 (Chrome + Firefox)
- **Identity**: Ed25519 keypairs (via @noble/ed25519)
- **Build**: Vite (extension bundling + library builds)
- **Markdown**: markdown-it + gray-matter (frontmatter parsing)
- **Feed generation**: custom RSS 2.0 / Atom / JSON Feed / ActivityStreams generators
- **HTML templating**: lightweight (eta or nunjucks) or string-based templates

## Project Structure

**Decision: Single package with Clean Architecture layers** — not a monorepo. For a ~10-20k LOC project, a monorepo adds config overhead without meaningful benefit. Clean Architecture layers enforce separation of concerns within a single package.

```
strand-social/
├── src/
│   ├── domain/              # Entities & pure business logic (NO dependencies)
│   │   ├── content.ts       # Content entity (posts, pages, media)
│   │   ├── identity.ts      # Identity entity (keypair, actor)
│   │   ├── repository.ts    # Repository entity (Git repo structure)
│   │   └── publication.ts   # Publication entity (refs, snapshots)
│   ├── application/         # Use cases & port interfaces (depends on domain only)
│   │   ├── ports/           # Interface definitions
│   │   │   ├── git.ts       # Git operations interface
│   │   │   ├── publisher.ts # Publisher interface
│   │   │   ├── resolver.ts  # Resolver interface
│   │   │   ├── generator.ts # Generator interface
│   │   │   └── storage.ts   # Storage interface (OPFS/IndexedDB)
│   │   ├── usecases/        # Business scenarios
│   │   │   ├── createPost.ts
│   │   │   ├── publishSite.ts
│   │   │   ├── resolveIdentity.ts
│   │   │   └── generateFeeds.ts
│   │   └── index.ts
│   ├── adapters/            # Framework-specific implementations (depends on application)
│   │   ├── git/             # isomorphic-git adapter
│   │   ├── publisher/       # GitHub Pages adapter
│   │   ├── resolver/        # DNS/.well-known adapter
│   │   ├── generator/       # Static site generator (HTML, RSS, Atom, AS2)
│   │   ├── storage/         # OPFS / IndexedDB adapter
│   │   └── identity/        # Ed25519 keypair adapter (@noble/ed25519)
│   └── ui/                  # Web Components (depends on application via adapters)
│       ├── components/      # Custom elements
│       ├── editor.ts        # Markdown editor component
│       ├── timeline.ts      # Timeline/feed view component
│       └── settings.ts      # Settings page component
├── extension/               # Browser extension shell (Manifest V3)
│   ├── manifest.json
│   ├── popup.html
│   ├── background.ts
│   └── content.ts
├── tests/
│   ├── domain/              # Pure logic tests (no mocks needed)
│   ├── application/         # Use case tests (mock ports)
│   └── adapters/            # Adapter integration tests
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Clean Architecture Dependency Rule

```
domain/  →  (no dependencies — pure TypeScript)
  ↑
application/  →  domain/ only
  ↑
adapters/  →  application/ + domain/
  ↑
ui/  →  application/ (via adapters)
  ↑
extension/  →  ui/ + adapters/
```

- **domain/**: Pure entities and business rules. No imports from any other layer.
- **application/**: Use cases orchestrate domain logic. Defines port interfaces (what it needs from outside). Depends only on domain.
- **adapters/**: Implements port interfaces. Each adapter is a thin translation layer between framework/API and application.
- **ui/**: Web Components that call use cases. Depends on application layer (not adapters directly — adapters are injected).

## Phases

### Phase 1: Project Scaffold & Domain Layer

1. Initialize single npm package with TypeScript, Vite, and linting
2. Create `src/domain/` with core entities:
   - `content.ts` — Content entity (posts, pages, media), frontmatter schema
   - `identity.ts` — Identity entity (keypair, actor)
   - `repository.ts` — Repository entity (Git repo structure: `social/`, `content/`, `local/`, `sync/`)
   - `publication.ts` — Publication entity (refs, snapshots)
3. Create `src/application/ports/` with port interfaces:
   - `git.ts` — Git operations interface (init, commit, read, list)
   - `storage.ts` — Storage interface (OPFS/IndexedDB)
   - `publisher.ts` — Publisher interface
   - `resolver.ts` — Resolver interface
   - `generator.ts` — Generator interface
4. Create `src/application/usecases/` with initial use cases:
   - `createPost.ts` — Create a new Markdown post with frontmatter
   - `publishSite.ts` — Generate and publish a site
5. Unit tests for domain entities (pure logic, no mocks needed)

### Phase 2: Git Adapter & Static Generator *(depends on Phase 1)*

6. Create `src/adapters/git/` — isomorphic-git adapter implementing `GitPort`:
   - Repository initialization (OPFS or IndexedDB backend)
   - Commit, read, list operations
7. Create `src/adapters/storage/` — OPFS/IndexedDB adapter implementing `StoragePort`
8. Create `src/adapters/generator/` — Static site generator implementing `GeneratorPort`:
   - Markdown parsing via `markdown-it` + `gray-matter`
   - HTML templating (eta or nunjucks) for blog index, posts, profile
   - Custom feed generators: RSS 2.0, Atom, JSON Feed, ActivityStreams OrderedCollection
   - All generators run in-browser
9. Unit tests for each projection format (validate RSS/Atom against schemas, ActivityStreams against AS2 spec)

### Phase 3: Identity & Signing *(parallel with Phase 2)*

10. Create `src/adapters/identity/` — Ed25519 keypair adapter:
    - Keypair generation (using @noble/ed25519)
    - Sign commits/objects with private key; verify with public key
    - Store public key in `actor.json` / `.well-known/identity.json` format
11. Optional future: WebAuthn/Passkey integration for private key storage

### Phase 4: Publication & Discovery Adapters *(depends on Phase 2 + 3)*

12. Create `src/adapters/publisher/` — GitHub Pages adapter implementing `PublisherPort`:
    - Push static site to GitHub Pages via GitHub API
13. Create `src/adapters/resolver/` — DNS/.well-known adapter implementing `ResolverPort`:
    - Look up `https://domain/.well-known/identity.json`
14. Wire adapters into use cases via dependency injection

### Phase 5: Browser Extension Shell *(depends on Phase 1-4)*

15. Create `extension/` directory with Manifest V3 scaffold:
    - `manifest.json`, `popup.html`, `background.ts`, `content.ts`
16. Create `src/ui/` with vanilla Web Components:
    - `<strand-editor>` — Markdown editor with preview
    - `<strand-timeline>` — Timeline/feed view (reads from local repo)
    - `<strand-settings>` — Configure remotes, identity, publication targets
    - `<strand-publish>` — Publish button (triggers generator + publisher adapter)
17. Build pipeline: Vite bundles extension with all dependencies
18. Integration: UI components call use cases, adapters are injected

### Phase 6 (Future): PGlite Query Index

19. Add `src/adapters/query/` — PGlite adapter implementing a new `QueryPort`:
    - Index repository content into PGlite
    - Rebuild from Git history on demand; PGlite is disposable
    - Enable fast queries: full-text search, mentions, hashtags, notifications

### Phase 7 (Future): Federation & Protocol Adapters

20. `src/adapters/federation/` — ActivityPub adapter (inbox/outbox endpoints)
21. `src/adapters/relay/` — Nostr relay adapter
22. `src/adapters/publisher/` — IPFS publication adapter
23. `src/adapters/resolver/` — DID-based discovery (did:key, did:web, did:plc)

## Key Decisions

- **Git is canonical** — not PGlite, not IPFS, not a database
- **Markdown is the content format** — not JSON, not SQL
- **PGlite is deferred** — only added when query performance demands it
- **Identity is Ed25519** — not crypto wallet; identity should outlive ecosystems
- **Publisher/Resolver are interfaces** — first impl is GitHub Pages + DNS
- **ActivityPub is a projection** — not the foundation
- **No database in MVA** — the entire MVA is ~10-20k lines of code
- **Single package, not monorepo** — Clean Architecture layers enforce separation within one package; less config overhead for ~10-20k LOC
- **Clean Architecture (4-layer)** — domain → application → adapters → ui; dependency inversion enforced
- **Vanilla Web Components** — no React/Preact/Svelte, keeps extension lightweight
- **isomorphic-git** — pure JS Git, works in browser and Node.js
- **Vite** — fast builds, good extension bundling support
- **Custom generator** — Nuxt Content/Nuxt UI rejected (Node.js build-time dependency, Vue coupling)

## Scope Boundaries

- **In scope**: Browser extension, Git repo management, static generator, publish/discover adapters, identity
- **Out of scope (for now)**: PGlite, ActivityPub federation, IPFS, Nostr relays, mobile apps, multi-user server

## Verification

1. Phase 1: Domain entities are pure TypeScript with no external dependencies; all domain tests pass without mocks
2. Phase 2: Generator produces valid HTML, RSS, Atom, JSON Feed, and ActivityStreams from repo content; feeds validate
3. Phase 3: Can generate Ed25519 keypair, sign an object, verify signature; keypair persists across sessions
4. Phase 4: Can publish generated static site to GitHub Pages; can resolve an identity via `.well-known/identity.json`
5. Phase 5: Browser extension loads in Chrome/Firefox; can create a post, preview it, publish it, and view the generated site
6. Phase 6: Can index 100+ objects in PGlite and run SQL queries against them; can delete PGlite and regenerate from Git
7. Phase 7: Can federate a Note to a Mastodon instance and receive a response