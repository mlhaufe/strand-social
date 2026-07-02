# Strand Social

> Local-first personal publishing platform — Git as canonical store, Markdown for content, pluggable adapters for publication and discovery.

## Architecture

Strand Social follows **Clean Architecture** with four dependency-inverted layers:

```mermaid
graph TD
    UI["🖥️ UI Layer<br/>(Web Components)"]
    APP["⚙️ Application Layer<br/>(Use Cases & Ports)"]
    ADP["🔌 Adapter Layer<br/>(Implementations)"]
    DOM["📦 Domain Layer<br/>(Entities & Logic)"]

    UI --> APP
    APP --> DOM
    ADP --> APP

    style DOM fill:#2d5a3d,stroke:#4caf50,color:#e0e0e0
    style APP fill:#1a3a5c,stroke:#42a5f5,color:#e0e0e0
    style ADP fill:#5c1a3a,stroke:#ef5350,color:#e0e0e0
    style UI fill:#4a3a1a,stroke:#ffa726,color:#e0e0e0
```

**Dependency rule:** arrows point toward dependencies. The domain layer has **zero** external dependencies. Adapters depend on application ports (interfaces), never the other way around.

### Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant E as Extension UI
    participant UC as Use Case
    participant G as GitPort
    participant P as PublisherPort

    U->>E: Write post
    E->>UC: createPost()
    UC->>G: writeFile() + commit()
    G-->>UC: commit hash
    UC-->>E: Content + path

    U->>E: Publish
    E->>UC: publishSite()
    UC->>G: readFiles()
    G-->>UC: Markdown files
    UC->>UC: generateFeeds()
    UC->>P: publish(files)
    P-->>UC: Publication refs
    UC-->>E: Published URLs
```

### Content Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft: Create post
    Draft --> Public: Change visibility
    Public --> Unlisted: Change visibility
    Unlisted --> Draft: Change visibility

    state "Git Repository" as Git {
        Draft
        Public
        Unlisted
    }

    state "Projections" as Projections {
        HTML
        RSS
        Atom
        JSONFeed
        ActivityStreams
    }

    Public --> HTML: generate
    Public --> RSS: generate
    Public --> Atom: generate
    Public --> JSONFeed: generate
    Public --> ActivityStreams: generate
```

Git is the **canonical store**. HTML, RSS, Atom, JSON Feed, and ActivityStreams are all **projections** — generated from the repository content, never the source of truth.

## Key Concepts

| Concept | Choice | Rationale |
|---------|--------|-----------|
| **Data store** | Git | Content-addressed, distributed, offline-first |
| **Content format** | Markdown + YAML frontmatter | Human-readable, version-controlled |
| **Identity** | Ed25519 keypair (DID:key) | No crypto wallet required; self-sovereign |
| **Federation** | ActivityStreams projection | Not the foundation — a derived view |
| **Publication** | Pluggable adapter interface | GitHub Pages first, more to come |
| **Discovery** | WebFinger + `.well-known/identity.json` | Standards-based, DNS-independent fallback |

## Project Structure

```
strand-social/
├── src/
│   ├── domain/                          # Pure business logic (zero dependencies)
│   │   ├── content.ts                   # Content entity, Frontmatter, ContentType, Visibility
│   │   ├── identity.ts                  # DID, Actor, KeyPair, SignedObject, publicKeyToMultibase
│   │   ├── repository.ts                # Repository, Remote, contentPathFromSlug
│   │   ├── publication.ts               # PublicationRef, PublicationConfig, DiscoveryMethod
│   │   └── index.ts                     # Barrel exports
│   ├── application/
│   │   ├── ports/                       # Interface definitions
│   │   │   ├── git.ts                   # GitPort (init, clone, commit, readFile, writeFile…)
│   │   │   ├── storage.ts              # StoragePort (key-value store)
│   │   │   ├── publisher.ts            # PublisherPort (publish files to a host)
│   │   │   ├── resolver.ts             # ResolverPort (discover remote identities)
│   │   │   ├── generator.ts            # GeneratorPort (produce HTML/feeds from content)
│   │   │   └── index.ts
│   │   ├── usecases/
│   │   │   ├── createPost.ts           # Create Markdown post with YAML frontmatter
│   │   │   ├── createIdentity.ts        # Generate Ed25519 keypair + Actor
│   │   │   ├── publishSite.ts           # Generate + publish static site
│   │   │   ├── generateFeeds.ts         # Generate feed projections
│   │   │   ├── resolveIdentity.ts       # Discover remote identity via WebFinger
│   │   │   └── index.ts
│   │   └── index.ts
│   ├── adapters/                        # Framework-specific implementations
│   │   ├── git/
│   │   │   └── isomorphic-git-adapter.ts   # In-memory Git (isomorphic-git)
│   │   ├── generator/
│   │   │   ├── static-generator-adapter.ts  # HTML + RSS + Atom + JSON Feed + ActivityStreams
│   │   │   └── markdown-parser.ts            # gray-matter + ContentType/Visibility validation
│   │   ├── storage/
│   │   │   └── opfs-storage-adapter.ts      # Map-based storage (OPFS-ready)
│   │   ├── identity/
│   │   │   └── ed25519-adapter.ts           # @noble/ed25519 keygen/sign/verify
│   │   ├── publisher/
│   │   │   └── github-pages-publisher-adapter.ts  # GitHub Contents API publisher
│   │   ├── resolver/
│   │   │   └── webfinger-resolver-adapter.ts      # WebFinger + identity.json discovery
│   │   └── utils/
│   │       └── base64.ts                     # Runtime-safe base64 (Node + browser)
│   └── index.ts                         # Public API barrel
├── extension/                            # Browser extension (Manifest V3)
│   ├── manifest.json
│   ├── popup.html                        # Tab-based popup UI
│   ├── popup.ts                          # Popup initialization
│   ├── background.ts                     # Service worker
│   ├── components/
│   │   ├── strand-editor.ts              # Markdown editor with live preview
│   │   ├── strand-timeline.ts           # Feed/timeline view
│   │   ├── strand-publish.ts            # Publish button with format selection
│   │   └── strand-settings.ts           # Identity, remote, publisher config
│   └── icons/
├── tests/                                # Vitest test suite (108 tests)
├── vite.config.ts                        # Library build config
├── vite.extension.config.ts              # Extension build config
├── tsconfig.json                         # TypeScript config with path aliases
└── package.json
```

## Adapter Architecture

Each adapter implements a port interface, making it swappable without touching business logic:

```mermaid
graph LR
    subgraph "Application Layer (Ports)"
        GP[GitPort]
        SP[StoragePort]
        PP[PublisherPort]
        RP[ResolverPort]
        GenP[GeneratorPort]
    end

    subgraph "Adapter Layer (Implementations)"
        IGA["isomorphic-git<br/>adapter"]
        OSA["OPFS<br/>storage"]
        GHP["GitHub Pages<br/>publisher"]
        WFR["WebFinger<br/>resolver"]
        SGA["Static site<br/>generator"]
    end

    IGA -.->|implements| GP
    OSA -.->|implements| SP
    GHP -.->|implements| PP
    WFR -.->|implements| RP
    SGA -.->|implements| GenP

    style GP fill:#1a3a5c,stroke:#42a5f5,color:#e0e0e0
    style SP fill:#1a3a5c,stroke:#42a5f5,color:#e0e0e0
    style PP fill:#1a3a5c,stroke:#42a5f5,color:#e0e0e0
    style RP fill:#1a3a5c,stroke:#42a5f5,color:#e0e0e0
    style GenP fill:#1a3a5c,stroke:#42a5f5,color:#e0e0e0
    style IGA fill:#5c1a3a,stroke:#ef5350,color:#e0e0e0
    style OSA fill:#5c1a3a,stroke:#ef5350,color:#e0e0e0
    style GHP fill:#5c1a3a,stroke:#ef5350,color:#e0e0e0
    style WFR fill:#5c1a3a,stroke:#ef5350,color:#e0e0e0
    style SGA fill:#5c1a3a,stroke:#ef5350,color:#e0e0e0
```

## Identity & Discovery

```mermaid
sequenceDiagram
    participant L as Local User
    participant R as Resolver
    participant WF as Remote WebFinger
    participant ID as Remote .well-known/identity.json

    L->>R: resolve("@alice@example.com")
    R->>WF: GET /.well-known/webfinger?resource=acct:alice@example.com
    alt WebFinger succeeds
        WF-->>R: JRD with DID + repository URL
        R-->>L: ResolvedIdentity (method: webfinger)
    else WebFinger fails
        WF-->>R: 404
        R->>ID: GET /.well-known/identity.json
        alt identity.json succeeds
            ID-->>R: { id, publicKey, repository }
            R-->>L: ResolvedIdentity (method: well-known)
        else identity.json fails
            ID-->>R: 404
            R-->>L: null
        end
    end
```

Identity uses **Ed25519 keypairs** (via `@noble/ed25519` v3) with **DID:key** identifiers. The DID is derived from the public key using multibase base58btc encoding with the Ed25519 multicodec prefix (`0xed01`), producing standards-compliant `did:key:z...` identifiers.

## Static Site Generation

The generator produces five projection formats from a single Markdown source:

```mermaid
graph TD
    MD["📄 Markdown +<br/>YAML Frontmatter"] --> PARSE["gray-matter<br/>parser"]
    PARSE --> HTML["🌐 HTML Pages<br/>(index + content)"]
    PARSE --> RSS["📡 RSS 2.0<br/>(feed.xml)"]
    PARSE --> ATOM["📡 Atom 1.0<br/>(atom.xml)"]
    PARSE --> JSON["📡 JSON Feed<br/>(feed.json)"]
    PARSE --> AS["📡 ActivityStreams 2.0<br/>(outbox.json)"]

    style MD fill:#4a3a1a,stroke:#ffa726,color:#e0e0e0
    style PARSE fill:#1a3a5c,stroke:#42a5f5,color:#e0e0e0
    style HTML fill:#2d5a3d,stroke:#4caf50,color:#e0e0e0
    style RSS fill:#2d5a3d,stroke:#4caf50,color:#e0e0e0
    style ATOM fill:#2d5a3d,stroke:#4caf50,color:#e0e0e0
    style JSON fill:#2d5a3d,stroke:#4caf50,color:#e0e0e0
    style AS fill:#2d5a3d,stroke:#4caf50,color:#e0e0e0
```

All user content is sanitized through `escapeHtml()`/`escapeXml()` helpers and `sanitizeHtml()` (which strips `<script>`, `<iframe>`, event handlers, and `javascript:` URIs). Markdown rendering uses `html: false` to prevent raw HTML passthrough.

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Language** | TypeScript (ES2022) | Type safety across all layers |
| **Build** | Vite | Library + extension bundling |
| **Testing** | Vitest | 108 tests across 10 test files |
| **Linting** | ESLint + typescript-eslint | Code quality |
| **Git** | isomorphic-git | Browser-compatible Git operations |
| **Markdown** | markdown-it + gray-matter | Content parsing with frontmatter |
| **YAML** | js-yaml | Safe frontmatter serialization |
| **Identity** | @noble/ed25519 v3 | Ed25519 keygen, signing, verification |
| **Encoding** | Custom base64 utils | Runtime-safe (Node + browser) |
| **Extension** | Manifest V3 + Web Components | Browser extension UI |

## Development

```bash
npm install          # Install dependencies
npm test             # Run test suite (108 tests)
npm run lint         # Lint source and tests
npm run typecheck    # TypeScript type checking
npm run build        # Build library
npm run build:extension  # Build browser extension
```
