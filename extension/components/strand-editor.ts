/**
 * <strand-editor> — Markdown editor with live preview.
 *
 * Features:
 * - Title input
 * - Markdown textarea with live preview
 * - Tag input
 * - Visibility selector (public/unlisted/draft)
 * - Save button (writes to local Git repo)
 */

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .editor { display: flex; flex-direction: column; gap: 10px; }
    .title-input {
      width: 100%;
      padding: 8px 12px;
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 6px;
      color: #e0e0e0;
      font-size: 16px;
      font-weight: 600;
    }
    .title-input:focus { outline: none; border-color: #e94560; }
    .editor-body {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .markdown-input {
      width: 100%;
      min-height: 200px;
      padding: 8px 12px;
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 6px;
      color: #e0e0e0;
      font-family: 'Fira Code', monospace;
      font-size: 13px;
      resize: vertical;
    }
    .markdown-input:focus { outline: none; border-color: #e94560; }
    .preview {
      min-height: 200px;
      padding: 8px 12px;
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 6px;
      color: #e0e0e0;
      font-size: 14px;
      overflow-y: auto;
    }
    .preview h1, .preview h2, .preview h3 { margin: 8px 0 4px; }
    .preview p { margin: 4px 0; }
    .preview code { background: #0f3460; padding: 2px 4px; border-radius: 3px; }
    .preview pre { background: #0f3460; padding: 8px; border-radius: 6px; overflow-x: auto; }
    .meta-row {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .tag-input {
      flex: 1;
      padding: 6px 10px;
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 6px;
      color: #e0e0e0;
      font-size: 13px;
    }
    .tag-input:focus { outline: none; border-color: #e94560; }
    .visibility-select {
      padding: 6px 10px;
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 6px;
      color: #e0e0e0;
      font-size: 13px;
    }
    .save-btn {
      padding: 10px 20px;
      background: #e94560;
      border: none;
      border-radius: 6px;
      color: white;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    }
    .save-btn:hover { background: #c73652; }
    .save-btn:disabled { background: #555; cursor: not-allowed; }
    .status {
      font-size: 12px;
      color: #a0a0a0;
      text-align: center;
    }
    .status.error { color: #e94560; }
    .status.success { color: #4caf50; }
  </style>
  <div class="editor">
    <input type="text" class="title-input" placeholder="Post title..." id="title">
    <div class="editor-body">
      <textarea class="markdown-input" placeholder="Write your post in Markdown..." id="markdown"></textarea>
      <div class="preview" id="preview"><em>Preview will appear here...</em></div>
    </div>
    <div class="meta-row">
      <input type="text" class="tag-input" placeholder="Tags (comma-separated)" id="tags">
      <select class="visibility-select" id="visibility">
        <option value="public"><span aria-hidden="true">🌍</span> Public</option>
        <option value="unlisted"><span aria-hidden="true">🔗</span> Unlisted</option>
        <option value="draft"><span aria-hidden="true">📝</span> Draft</option>
      </select>
    </div>
    <button class="save-btn" id="save">Save Post</button>
    <div class="status" id="status"></div>
  </div>
`;

export class StrandEditorElement extends HTMLElement {
  private _title: HTMLInputElement;
  private _markdown: HTMLTextAreaElement;
  private _preview: HTMLDivElement;
  private _tags: HTMLInputElement;
  private _visibility: HTMLSelectElement;
  private _saveBtn: HTMLButtonElement;
  private _status: HTMLDivElement;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.appendChild(template.content.cloneNode(true));

    this._title = shadow.getElementById('title') as HTMLInputElement;
    this._markdown = shadow.getElementById('markdown') as HTMLTextAreaElement;
    this._preview = shadow.getElementById('preview') as HTMLDivElement;
    this._tags = shadow.getElementById('tags') as HTMLInputElement;
    this._visibility = shadow.getElementById('visibility') as HTMLSelectElement;
    this._saveBtn = shadow.getElementById('save') as HTMLButtonElement;
    this._status = shadow.getElementById('status') as HTMLDivElement;

    this._markdown.addEventListener('input', () => this._updatePreview());
    this._saveBtn.addEventListener('click', () => this._save());
  }

  private _updatePreview(): void {
    const text = this._markdown.value;
    if (!text.trim()) {
      this._preview.innerHTML = '<em>Preview will appear here...</em>';
      return;
    }
    // Escape HTML first to prevent XSS, then apply markdown formatting
    const escaped = this._escapeHtml(text);
    const html = this._simpleMarkdown(escaped);
    this._preview.innerHTML = html;
  }

  private _escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private _simpleMarkdown(md: string): string {
    return md
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')
      .replace(/^(.+)$/gm, '<p>$1</p>')
      .replace(/<p><\/p>/g, '');
  }

  private async _save(): Promise<void> {
    const title = this._title.value.trim();
    const body = this._markdown.value.trim();
    const tags = this._tags.value.split(',').map((t) => t.trim()).filter(Boolean);
    const visibility = this._visibility.value;

    if (!title || !body) {
      this._setStatus('Title and content are required.', 'error');
      return;
    }

    this._saveBtn.disabled = true;
    this._setStatus('Saving...', '');

    try {
      // Dispatch a custom event for the application layer to handle
      this.dispatchEvent(
        new CustomEvent('strand:save-post', {
          bubbles: true,
          composed: true,
          detail: { title, body, tags, visibility },
        }),
      );
      this._setStatus('Post saved!', 'success');
    } catch (err) {
      this._setStatus(`Error: ${(err as Error).message}`, 'error');
    } finally {
      this._saveBtn.disabled = false;
    }
  }

  private _setStatus(message: string, className: string): void {
    this._status.textContent = message;
    this._status.className = `status ${className}`;
  }
}

customElements.define('strand-editor', StrandEditorElement);