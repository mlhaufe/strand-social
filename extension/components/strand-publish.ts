/**
 * <strand-publish> — Publish button and status.
 *
 * Triggers the static site generator and publisher adapter.
 * Shows publication status and progress.
 */

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .publish-panel {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .publish-btn {
      padding: 14px 20px;
      background: #e94560;
      border: none;
      border-radius: 8px;
      color: white;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
      width: 100%;
    }
    .publish-btn:hover { background: #c73652; }
    .publish-btn:disabled { background: #555; cursor: not-allowed; }
    .status {
      padding: 12px;
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 8px;
      font-size: 13px;
      color: #a0a0a0;
    }
    .status.success { border-color: #4caf50; color: #4caf50; }
    .status.error { border-color: #e94560; color: #e94560; }
    .status.progress { border-color: #2196f3; color: #2196f3; }
    .format-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .format-chip {
      background: #0f3460;
      color: #e0e0e0;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 12px;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.2s;
      font-family: inherit;
      line-height: 1.4;
    }
    .format-chip.selected {
      border-color: #e94560;
      color: #e94560;
    }
    .format-chip:hover { border-color: #e94560; }
    .last-publish {
      font-size: 12px;
      color: #a0a0a0;
      text-align: center;
    }
  </style>
  <div class="publish-panel">
    <h3 style="color: #e0e0e0; margin: 0;">Publish Site</h3>
    <p style="color: #a0a0a0; font-size: 13px; margin: 0;">
      Generate static files and publish to your configured target.
    </p>
    <div class="format-list" id="formats"></div>
    <button class="publish-btn" id="publish"><span aria-hidden="true">🚀</span> Publish Now</button>
    <div class="status" id="status" style="display:none;"></div>
    <div class="last-publish" id="lastPublish"></div>
  </div>
`;

export class StrandPublishElement extends HTMLElement {
  private _formats: HTMLDivElement;
  private _publishBtn: HTMLButtonElement;
  private _status: HTMLDivElement;
  private _lastPublish: HTMLDivElement;
  private _selectedFormats: Set<string> = new Set(['html', 'rss', 'atom']);

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.appendChild(template.content.cloneNode(true));

    this._formats = shadow.getElementById('formats') as HTMLDivElement;
    this._publishBtn = shadow.getElementById('publish') as HTMLButtonElement;
    this._status = shadow.getElementById('status') as HTMLDivElement;
    this._lastPublish = shadow.getElementById('lastPublish') as HTMLDivElement;

    this._renderFormats();
    this._publishBtn.addEventListener('click', () => this._publish());
  }

  private _renderFormats(): void {
    const formats = [
      { id: 'html', label: 'HTML' },
      { id: 'rss', label: 'RSS' },
      { id: 'atom', label: 'Atom' },
      { id: 'jsonfeed', label: 'JSON Feed' },
      { id: 'activitystreams', label: 'ActivityStreams' },
    ];

    this._formats.innerHTML = formats
      .map(
        (f) =>
          `<button type="button" class="format-chip ${this._selectedFormats.has(f.id) ? 'selected' : ''}" data-format="${f.id}">${f.label}</button>`,
      )
      .join('');

    this._formats.querySelectorAll('.format-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const format = (chip as HTMLElement).dataset.format!;
        if (this._selectedFormats.has(format)) {
          this._selectedFormats.delete(format);
        } else {
          this._selectedFormats.add(format);
        }
        this._renderFormats();
      });
    });
  }

  private async _publish(): Promise<void> {
    if (this._selectedFormats.size === 0) {
      this._showStatus('Select at least one format.', 'error');
      return;
    }

    this._publishBtn.disabled = true;
    this._showStatus('Generating and publishing...', 'progress');

    try {
      this.dispatchEvent(
        new CustomEvent('strand:publish', {
          bubbles: true,
          composed: true,
          detail: { formats: Array.from(this._selectedFormats) },
        }),
      );
    } catch (err) {
      this._showStatus(`Error: ${(err as Error).message}`, 'error');
    } finally {
      this._publishBtn.disabled = false;
    }
  }

  private _showStatus(message: string, className: string): void {
    this._status.textContent = message;
    this._status.className = `status ${className}`;
    this._status.style.display = 'block';
  }

  /**
   * Show the result of a publication.
   */
  showResult(success: boolean, message: string): void {
    this._showStatus(message, success ? 'success' : 'error');
    if (success) {
      this._lastPublish.textContent = `Last published: ${new Date().toLocaleString()}`;
    }
  }
}

customElements.define('strand-publish', StrandPublishElement);