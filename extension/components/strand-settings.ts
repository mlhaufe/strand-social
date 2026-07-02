/**
 * <strand-settings> — Configure remotes, identity, and publication targets.
 *
 * Provides forms for:
 * - Identity management (generate/import keypair)
 * - Git remote configuration
 * - Publication target configuration
 */

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .settings { display: flex; flex-direction: column; gap: 16px; }
    .section {
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 8px;
      padding: 12px;
    }
    .section h3 {
      color: #e0e0e0;
      margin: 0 0 8px;
      font-size: 14px;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-bottom: 8px;
    }
    .field label {
      font-size: 12px;
      color: #a0a0a0;
    }
    .field input, .field select {
      padding: 6px 10px;
      background: #1a1a2e;
      border: 1px solid #0f3460;
      border-radius: 6px;
      color: #e0e0e0;
      font-size: 13px;
    }
    .field input:focus, .field select:focus {
      outline: none;
      border-color: #e94560;
    }
    .btn {
      padding: 8px 16px;
      background: #0f3460;
      border: 1px solid #e94560;
      border-radius: 6px;
      color: #e94560;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn:hover { background: #e94560; color: white; }
    .btn.primary { background: #e94560; color: white; border-color: #e94560; }
    .btn.primary:hover { background: #c73652; }
    .identity-info {
      font-size: 12px;
      color: #a0a0a0;
      margin-top: 4px;
    }
    .identity-info .did {
      color: #4caf50;
      word-break: break-all;
    }
  </style>
  <div class="settings">
    <div class="section">
      <h3><span aria-hidden="true">🔑</span> Identity</h3>
      <div class="field">
        <label>Display Name</label>
        <input type="text" id="name" placeholder="Your name">
      </div>
      <div class="field">
        <label>Username</label>
        <input type="text" id="username" placeholder="username">
      </div>
      <div class="field">
        <label>Domain</label>
        <input type="text" id="domain" placeholder="example.com">
      </div>
      <button class="btn primary" id="generateIdentity">Generate New Identity</button>
      <div class="identity-info" id="identityInfo"></div>
    </div>

    <div class="section">
      <h3><span aria-hidden="true">📡</span> Git Remote</h3>
      <div class="field">
        <label>Remote URL</label>
        <input type="text" id="remoteUrl" placeholder="https://github.com/user/repo.git">
      </div>
      <div class="field">
        <label>Branch</label>
        <input type="text" id="remoteBranch" placeholder="main" value="main">
      </div>
      <button class="btn" id="saveRemote">Save Remote</button>
    </div>

    <div class="section">
      <h3><span aria-hidden="true">🚀</span> Publication Target</h3>
      <div class="field">
        <label>Publisher Type</label>
        <select id="publisherType">
          <option value="github-pages">GitHub Pages</option>
          <option value="git-remote">Git Remote</option>
          <option value="ipfs">IPFS</option>
        </select>
      </div>
      <div class="field">
        <label>Base URL</label>
        <input type="text" id="baseUrl" placeholder="https://user.github.io/repo">
      </div>
      <div class="field">
        <label>GitHub Token</label>
        <input type="password" id="githubToken" placeholder="ghp_...">
      </div>
      <div class="field">
        <label>Owner</label>
        <input type="text" id="githubOwner" placeholder="username">
      </div>
      <div class="field">
        <label>Repository</label>
        <input type="text" id="githubRepo" placeholder="repo-name">
      </div>
      <button class="btn" id="savePublisher">Save Publisher Config</button>
    </div>
  </div>
`;

export class StrandSettingsElement extends HTMLElement {
  private _name: HTMLInputElement;
  private _username: HTMLInputElement;
  private _domain: HTMLInputElement;
  private _generateIdentityBtn: HTMLButtonElement;
  private _identityInfo: HTMLDivElement;
  private _remoteUrl: HTMLInputElement;
  private _remoteBranch: HTMLInputElement;
  private _saveRemoteBtn: HTMLButtonElement;
  private _publisherType: HTMLSelectElement;
  private _baseUrl: HTMLInputElement;
  private _githubToken: HTMLInputElement;
  private _githubOwner: HTMLInputElement;
  private _githubRepo: HTMLInputElement;
  private _savePublisherBtn: HTMLButtonElement;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.appendChild(template.content.cloneNode(true));

    this._name = shadow.getElementById('name') as HTMLInputElement;
    this._username = shadow.getElementById('username') as HTMLInputElement;
    this._domain = shadow.getElementById('domain') as HTMLInputElement;
    this._generateIdentityBtn = shadow.getElementById('generateIdentity') as HTMLButtonElement;
    this._identityInfo = shadow.getElementById('identityInfo') as HTMLDivElement;
    this._remoteUrl = shadow.getElementById('remoteUrl') as HTMLInputElement;
    this._remoteBranch = shadow.getElementById('remoteBranch') as HTMLInputElement;
    this._saveRemoteBtn = shadow.getElementById('saveRemote') as HTMLButtonElement;
    this._publisherType = shadow.getElementById('publisherType') as HTMLSelectElement;
    this._baseUrl = shadow.getElementById('baseUrl') as HTMLInputElement;
    this._githubToken = shadow.getElementById('githubToken') as HTMLInputElement;
    this._githubOwner = shadow.getElementById('githubOwner') as HTMLInputElement;
    this._githubRepo = shadow.getElementById('githubRepo') as HTMLInputElement;
    this._savePublisherBtn = shadow.getElementById('savePublisher') as HTMLButtonElement;

    this._generateIdentityBtn.addEventListener('click', () => this._generateIdentity());
    this._saveRemoteBtn.addEventListener('click', () => this._saveRemote());
    this._savePublisherBtn.addEventListener('click', () => this._savePublisher());
  }

  private _generateIdentity(): void {
    this.dispatchEvent(
      new CustomEvent('strand:generate-identity', {
        bubbles: true,
        composed: true,
        detail: {
          name: this._name.value,
          username: this._username.value,
          domain: this._domain.value,
        },
      }),
    );
  }

  private _saveRemote(): void {
    this.dispatchEvent(
      new CustomEvent('strand:save-remote', {
        bubbles: true,
        composed: true,
        detail: {
          url: this._remoteUrl.value,
          branch: this._remoteBranch.value,
        },
      }),
    );
  }

  private _savePublisher(): void {
    this.dispatchEvent(
      new CustomEvent('strand:save-publisher', {
        bubbles: true,
        composed: true,
        detail: {
          type: this._publisherType.value,
          baseUrl: this._baseUrl.value,
          token: this._githubToken.value,
          owner: this._githubOwner.value,
          repo: this._githubRepo.value,
        },
      }),
    );
  }

  /**
   * Show the generated identity info.
   */
  showIdentity(did: string, publicKeyBase64: string): void {
    this._identityInfo.innerHTML = `
      <div class="did">DID: ${did}</div>
      <div>Public Key: ${publicKeyBase64.slice(0, 20)}...</div>
    `;
  }
}

customElements.define('strand-settings', StrandSettingsElement);