/**
 * Static site generator adapter — implements GeneratorPort.
 *
 * Generates HTML, RSS, Atom, JSON Feed, and ActivityStreams projections
 * from repository content using markdown-it and custom feed generators.
 *
 * All generation happens in-browser — no Node.js build step required.
 */

import MarkdownIt from 'markdown-it';
import type { GeneratorPort, GeneratedFile } from '../../application/ports/generator.js';
import type { Content, Actor } from '../../domain/index.js';
import { FeedFormat } from '../../domain/index.js';

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
});

/** Ensure a base URL ends with exactly one trailing slash. */
function ensureTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '') + '/';
}

export class StaticGeneratorAdapter implements GeneratorPort {
  async generate(
    content: Content[],
    actor: Actor,
    baseUrl: string,
    formats: FeedFormat[],
  ): Promise<GeneratedFile[]> {
    const base = ensureTrailingSlash(baseUrl);
    const files: GeneratedFile[] = [];

    for (const format of formats) {
      if (format === FeedFormat.HTML) {
        // Generate index page
        files.push(await this.generateIndex(content, actor, base));
        // Generate individual content pages
        for (const item of content) {
          files.push(await this.generateContentPage(item, actor, base));
        }
      } else {
        files.push(await this.generateFeed(content, actor, base, format));
      }
    }

    return files;
  }

  async generateFeed(
    content: Content[],
    actor: Actor,
    baseUrl: string,
    format: FeedFormat,
  ): Promise<GeneratedFile> {
    const base = ensureTrailingSlash(baseUrl);
    switch (format) {
      case FeedFormat.RSS:
        return this.generateRss(content, actor, base);
      case FeedFormat.Atom:
        return this.generateAtom(content, actor, base);
      case FeedFormat.JSONFeed:
        return this.generateJsonFeed(content, actor, base);
      case FeedFormat.ActivityStreams:
        return this.generateActivityStreams(content, actor, base);
      default:
        throw new Error(`Unsupported feed format: ${format}`);
    }
  }

  async generateContentPage(
    content: Content,
    actor: Actor,
    baseUrl: string,
  ): Promise<GeneratedFile> {
    const base = ensureTrailingSlash(baseUrl);
    const htmlBody = sanitizeHtml(md.render(content.body));
    const slug = content.frontmatter.slug ?? content.id.split('/').pop() ?? 'untitled';
    const path = `${slug}/index.html`;

    const html = `<!DOCTYPE html>
<html lang="${content.frontmatter.lang ?? 'en'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(content.frontmatter.title)} — ${escapeHtml(actor.name)}</title>
  <link rel="alternate" type="application/rss+xml" title="RSS Feed" href="${base}feed.xml">
  <link rel="alternate" type="application/atom+xml" title="Atom Feed" href="${base}atom.xml">
  <link rel="alternate" type="application/json" title="JSON Feed" href="${base}feed.json">
  <meta name="description" content="${escapeHtml(content.frontmatter.summary ?? '')}">
  <meta property="og:title" content="${escapeHtml(content.frontmatter.title)}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${base}${slug}/">
  <meta property="og:site_name" content="${escapeHtml(actor.name)}">
  <style>body{font-family:system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#333}article{margin-bottom:2rem}time{color:#666;font-size:0.9rem}.tags{display:flex;gap:0.5rem;flex-wrap:wrap}.tag{background:#eee;padding:0.2rem 0.6rem;border-radius:1rem;font-size:0.8rem}a{color:#0066cc}nav{margin-bottom:2rem;border-bottom:1px solid #eee;padding-bottom:1rem}</style>
</head>
<body>
  <nav>
    <a href="${base}">${escapeHtml(actor.name)}</a>
  </nav>
  <article>
    <h1>${escapeHtml(content.frontmatter.title)}</h1>
    <time datetime="${content.frontmatter.published}">${formatDate(content.frontmatter.published)}</time>
    ${content.frontmatter.tags.length > 0 ? `<div class="tags">${content.frontmatter.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
    <hr>
    ${htmlBody}
  </article>
</body>
</html>`;

    return { path, content: html, format: FeedFormat.HTML };
  }

  async generateIndex(
    content: Content[],
    actor: Actor,
    baseUrl: string,
  ): Promise<GeneratedFile> {
    const base = ensureTrailingSlash(baseUrl);
    const posts = [...content]
      .sort((a, b) => new Date(b.frontmatter.published).getTime() - new Date(a.frontmatter.published).getTime());

    const postList = posts
      .map((post) => {
        const slug = post.frontmatter.slug ?? post.id.split('/').pop() ?? 'untitled';
        return `<li><a href="${slug}/">${escapeHtml(post.frontmatter.title)}</a> <time>${formatDate(post.frontmatter.published)}</time></li>`;
      })
      .join('\n');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(actor.name)}</title>
  <link rel="alternate" type="application/rss+xml" title="RSS Feed" href="${base}feed.xml">
  <link rel="alternate" type="application/atom+xml" title="Atom Feed" href="${base}atom.xml">
  <link rel="alternate" type="application/json" title="JSON Feed" href="${base}feed.json">
  <style>body{font-family:system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#333}ul{list-style:none;padding:0}li{margin-bottom:0.5rem}time{color:#666;font-size:0.9rem}a{color:#0066cc}nav{margin-bottom:2rem;border-bottom:1px solid #eee;padding-bottom:1rem}</style>
</head>
<body>
  <nav>
    <h1>${escapeHtml(actor.name)}</h1>
    ${actor.summary ? `<p>${escapeHtml(actor.summary)}</p>` : ''}
  </nav>
  <ul>
${postList}
  </ul>
</body>
</html>`;

    return { path: 'index.html', content: html, format: FeedFormat.HTML };
  }

  // ─── RSS 2.0 ──────────────────────────────────────────────────────────────

  private generateRss(content: Content[], actor: Actor, base: string): GeneratedFile {
    const items = content
      .map((post) => {
        const slug = post.frontmatter.slug ?? post.id.split('/').pop() ?? 'untitled';
        const link = `${base}${slug}/`;
        const description = post.frontmatter.summary ?? '';
        const htmlBody = sanitizeHtml(md.render(post.body));
        return `    <item>
      <title>${escapeXml(post.frontmatter.title)}</title>
      <link>${link}</link>
      <guid>${link}</guid>
      <pubDate>${new Date(post.frontmatter.published).toUTCString()}</pubDate>
      <description>${escapeXml(description)}</description>
      <content:encoded><![CDATA[${htmlBody}]]></content:encoded>
${post.frontmatter.tags.map((t) => `      <category>${escapeXml(t)}</category>`).join('\n')}
    </item>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(actor.name)}</title>
    <link>${base}</link>
    <description>${escapeXml(actor.summary ?? '')}</description>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <generator>Strand Social</generator>
${items}
  </channel>
</rss>`;

    return { path: 'feed.xml', content: xml, format: FeedFormat.RSS };
  }

  // ─── Atom ──────────────────────────────────────────────────────────────────

  private generateAtom(content: Content[], actor: Actor, base: string): GeneratedFile {
    const entries = content
      .map((post) => {
        const slug = post.frontmatter.slug ?? post.id.split('/').pop() ?? 'untitled';
        const link = `${base}${slug}/`;
        const htmlBody = sanitizeHtml(md.render(post.body));
        return `  <entry>
    <title>${escapeXml(post.frontmatter.title)}</title>
    <link href="${link}" rel="alternate" type="text/html"/>
    <id>${link}</id>
    <updated>${post.frontmatter.modified ?? post.frontmatter.published}</updated>
    <published>${post.frontmatter.published}</published>
    <author><name>${escapeXml(actor.name)}</name></author>
    <summary>${escapeXml(post.frontmatter.summary ?? '')}</summary>
    <content type="html">${escapeXml(htmlBody)}</content>
${post.frontmatter.tags.map((t) => `    <category term="${escapeXml(t)}"/>`).join('\n')}
  </entry>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(actor.name)}</title>
  <link href="${base}" rel="alternate" type="text/html"/>
  <link href="${base}atom.xml" rel="self" type="application/atom+xml"/>
  <id>${base}</id>
  <updated>${new Date().toISOString()}</updated>
  <generator uri="https://strand.social/">Strand Social</generator>
${entries}
</feed>`;

    return { path: 'atom.xml', content: xml, format: FeedFormat.Atom };
  }

  // ─── JSON Feed ─────────────────────────────────────────────────────────────

  private generateJsonFeed(content: Content[], actor: Actor, base: string): GeneratedFile {
    const items = content.map((post) => {
      const slug = post.frontmatter.slug ?? post.id.split('/').pop() ?? 'untitled';
      const link = `${base}${slug}/`;
      const htmlBody = sanitizeHtml(md.render(post.body));
      return {
        id: link,
        url: link,
        title: post.frontmatter.title,
        content_html: htmlBody,
        summary: post.frontmatter.summary ?? undefined,
        date_published: post.frontmatter.published,
        date_modified: post.frontmatter.modified ?? undefined,
        tags: post.frontmatter.tags.length > 0 ? post.frontmatter.tags : undefined,
      };
    });

    const feed = {
      version: 'https://jsonfeed.org/version/1.1',
      title: actor.name,
      home_page_url: base,
      feed_url: `${base}feed.json`,
      description: actor.summary ?? undefined,
      authors: [{ name: actor.name }],
      items,
    };

    return {
      path: 'feed.json',
      content: JSON.stringify(feed, null, 2),
      format: FeedFormat.JSONFeed,
    };
  }

  // ─── ActivityStreams ───────────────────────────────────────────────────────

  private generateActivityStreams(content: Content[], actor: Actor, base: string): GeneratedFile {
    const items = content.map((post) => {
      const slug = post.frontmatter.slug ?? post.id.split('/').pop() ?? 'untitled';
      const link = `${base}${slug}/`;
      const asType = post.frontmatter.type === 'article' ? 'Article' : 'Note';

      return {
        id: link,
        type: asType,
        name: post.frontmatter.title,
        content: sanitizeHtml(md.render(post.body)),
        published: post.frontmatter.published,
        attributedTo: actor.id,
        url: link,
        tag: post.frontmatter.tags.map((t) => ({
          type: 'Hashtag',
          name: `#${t}`,
          href: `${base}tags/${encodeURIComponent(t)}/`,
        })),
      };
    });

    const collection = {
      '@context': 'https://www.w3.org/ns/activitystreams',
      type: 'OrderedCollection',
      id: `${base}outbox.json`,
      totalItems: items.length,
      orderedItems: items,
    };

    return {
      path: 'outbox.json',
      content: JSON.stringify(collection, null, 2),
      format: FeedFormat.ActivityStreams,
    };
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Strip dangerous HTML elements and attributes from rendered markdown output.
 * Defense-in-depth: even with `html: false`, this ensures no
 * `<script>`, `<iframe>`, event-handler attributes, or `javascript:` URIs
 * survive into generated pages and feeds.
 */
function sanitizeHtml(html: string): string {
  // Remove dangerous tags entirely (including content)
  let safe = html.replace(
    /<\s*\/?\s*(script|iframe|object|embed|form|input|textarea|select|button|applet|base|link|meta)\b[^>]*>/gi,
    '',
  );
  // Remove event-handler attributes (onclick, onload, onerror, etc.)
  safe = safe.replace(/\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  // Remove javascript:/data: URIs in href/src attributes
  safe = safe.replace(
    /(<a\s[^>]*?)href\s*=\s*("javascript:[^"]*"|'javascript:[^']*'|javascript:[^\s>]+)/gi,
    '$1href="#"',
  );
  safe = safe.replace(
    /(<\w+\s[^>]*?)src\s*=\s*("javascript:[^"]*"|'javascript:[^']*'|javascript:[^\s>]+)/gi,
    '$1src=""',
  );
  safe = safe.replace(
    /(<a\s[^>]*?)href\s*=\s*("data:[^"]*"|'data:[^']*'|data:[^\s>]+)/gi,
    '$1href="#"',
  );
  safe = safe.replace(
    /(<\w+\s[^>]*?)src\s*=\s*("data:[^"]*"|'data:[^']*'|data:[^\s>]+)/gi,
    '$1src=""',
  );
  return safe;
}

function formatDate(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return isoDate;
  }
}