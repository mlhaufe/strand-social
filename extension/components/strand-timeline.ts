/**
 * <strand-timeline> — Timeline/feed view.
 *
 * Displays posts from the local Git repository.
 * Reads content via the application layer and renders a chronological feed.
 */

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .timeline { display: flex; flex-direction: column; gap: 12px; }
    .post {
      background: #16213e;
      border: 1px solid #0f3460;
      border-radius: 8px;
      padding: 12px;
    }
    .post-title {
      font-size: 16px;
      font-weight: 600;
      color: #e0e0e0;
      margin-bottom: 4px;
    }
    .post-meta {
      font-size: 12px;
      color: #a0a0a0;
      margin-bottom: 8px;
    }
    .post-body {
      font-size: 14px;
      color: #c0c0c0;
      line-height: 1.5;
    }
    .post-tags {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
      margin-top: 8px;
    }
    .tag {
      background: #0f3460;
      color: #e94560;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 11px;
    }
    .empty {
      text-align: center;
      color: #a0a0a0;
      padding: 40px 0;
    }
    .loading {
      text-align: center;
      color: #a0a0a0;
      padding: 20px 0;
    }
  </style>
  <div class="timeline">
    <div class="loading" id="loading">Loading posts...</div>
    <div id="posts"></div>
    <div class="empty" id="empty" style="display:none;">
      <p>No posts yet.</p>
      <p>Write your first post in the editor!</p>
    </div>
  </div>
`;

export class StrandTimelineElement extends HTMLElement {
  private _posts: HTMLDivElement;
  private _loading: HTMLDivElement;
  private _empty: HTMLDivElement;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.appendChild(template.content.cloneNode(true));

    this._posts = shadow.getElementById('posts') as HTMLDivElement;
    this._loading = shadow.getElementById('loading') as HTMLDivElement;
    this._empty = shadow.getElementById('empty') as HTMLDivElement;
  }

  connectedCallback(): void {
    this._loadPosts();
    this.addEventListener('strand:visible', () => this._loadPosts());
  }

  private async _loadPosts(): Promise<void> {
    this._loading.style.display = 'block';
    this._posts.innerHTML = '';
    this._empty.style.display = 'none';

    try {
      this.dispatchEvent(
        new CustomEvent('strand:load-posts', {
          bubbles: true,
          composed: true,
        }),
      );
      // The application layer will call renderPosts() with the data
    } catch {
      this._loading.textContent = 'Error loading posts.';
    }
  }

  /**
   * Render an array of posts in the timeline.
   * Called by the application layer after loading posts.
   */
  renderPosts(posts: Array<{
    title: string;
    body: string;
    published: string;
    tags: string[];
    visibility: string;
  }>): void {
    this._loading.style.display = 'none';

    if (posts.length === 0) {
      this._empty.style.display = 'block';
      return;
    }

    this._posts.innerHTML = posts
      .map(
        (post) => `
        <div class="post">
          <div class="post-title">${this._escapeHtml(post.title)}</div>
          <div class="post-meta">${this._formatDate(post.published)} · ${this._escapeHtml(post.visibility)}</div>
          <div class="post-body">${this._escapeHtml(post.body.slice(0, 200))}${post.body.length > 200 ? '...' : ''}</div>
          <div class="post-tags">
            ${post.tags.map((t) => `<span class="tag">${this._escapeHtml(t)}</span>`).join('')}
          </div>
        </div>
      `,
      )
      .join('');
  }

  private _escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private _formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return iso;
    }
  }
}

customElements.define('strand-timeline', StrandTimelineElement);