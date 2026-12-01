// Static site builder for the Tregoning Maintenance public site.
//
// Pulls published blog posts and posted microblog updates from the Neon
// Postgres database and renders them as plain static HTML into /dist, which
// GitHub Pages then serves. Run by .github/workflows/build.yml on a schedule
// and on every push to main, so new posts appear without a manual deploy.
//
// Requires env var DATABASE_URL (the Neon connection string). Set it as a
// GitHub Actions secret in the repo settings - never commit it.

import { Client } from 'pg';
import { mkdir, writeFile, cp, rm } from 'node:fs/promises';
import path from 'node:path';

const SITE_NAME = 'Tregoning Maintenance';
const SITE_DESCRIPTION = 'Dubai property maintenance, repairs and annual maintenance contracts.';
const OUT_DIR = path.resolve('dist');

function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function bodyToHtml(body) {
  // Plain-text body -> paragraphs, same convention as the CRM's own renderer.
  return String(body ?? '')
    .split(/\n{2,}/)
    .map((para) => `<p>${escHtml(para).replace(/\n/g, '<br>')}</p>`)
    .join('\n');
}

function pageShell({ title, description, bodyHtml, canonicalPath }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)}</title>
<meta name="description" content="${escHtml(description)}">
<link rel="canonical" href="https://htregoning.github.io/tregoning-crm-web${canonicalPath}">
<style>
  :root { color-scheme: light; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background: #0f1115;
    color: #f5f5f5;
    line-height: 1.6;
  }
  header, main, footer { max-width: 720px; margin: 0 auto; padding: 24px; box-sizing: border-box; }
  a { color: #8ab4ff; }
  h1 { font-size: clamp(26px, 4.5vw, 36px); letter-spacing: -0.02em; margin: 0 0 8px; }
  h1 a { color: inherit; text-decoration: none; }
  .tagline { color: #9aa3b2; margin: 0 0 28px; }
  .post-list { list-style: none; padding: 0; margin: 0; }
  .post-list li { padding: 18px 0; border-bottom: 1px solid #22262f; }
  .post-list a.title { font-size: 19px; font-weight: 600; text-decoration: none; color: #f5f5f5; }
  .post-list .meta { color: #7d8594; font-size: 13px; margin-top: 4px; }
  .post-body p { margin: 0 0 1em; }
  .micro-list { list-style: none; padding: 0; margin: 0; }
  .micro-list li { padding: 14px 0; border-bottom: 1px solid #22262f; font-size: 15px; }
  .micro-list .meta { color: #7d8594; font-size: 12px; margin-top: 4px; }
  nav a { margin-right: 16px; color: #9aa3b2; text-decoration: none; font-size: 14px; }
  nav a:hover { color: #f5f5f5; }
  footer { color: #5c6373; font-size: 12px; border-top: 1px solid #22262f; margin-top: 40px; }
</style>
</head>
<body>
<header>
  <h1><a href="/">${escHtml(SITE_NAME)}</a></h1>
  <p class="tagline">${escHtml(SITE_DESCRIPTION)}</p>
  <nav>
    <a href="/">Home</a>
    <a href="/blog/">Blog</a>
    <a href="/updates/">Updates</a>
  </nav>
</header>
<main>
${bodyHtml}
</main>
<footer>&copy; ${new Date().getFullYear()} ${escHtml(SITE_NAME)} &middot; built ${new Date().toISOString().slice(0, 10)}</footer>
</body>
</html>
`;
}

async function fetchData() {
  if (!process.env.DATABASE_URL) {
    console.warn('DATABASE_URL not set - building with no posts (placeholder mode).');
    return { posts: [], micro: [] };
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const posts = (await client.query(
      `select slug, title, meta_description, tags, body, author, cover_image_url, published_at
         from blog_posts where status = 'published' order by published_at desc`
    )).rows;
    const micro = (await client.query(
      `select text, link_url, author, posted_at
         from micro_posts where status = 'posted' order by posted_at desc limit 50`
    )).rows;
    return { posts, micro };
  } finally {
    await client.end();
  }
}

function renderHome(posts, micro) {
  const recentPosts = posts.slice(0, 5).map((p) => `
    <li>
      <a class="title" href="/blog/${encodeURIComponent(p.slug)}/">${escHtml(p.title)}</a>
      <div class="meta">${p.published_at ? new Date(p.published_at).toLocaleDateString('en-GB') : ''}</div>
    </li>`).join('\n');
  const recentMicro = micro.slice(0, 5).map((m) => `
    <li>${escHtml(m.text)}${m.link_url ? ` &mdash; <a href="${escHtml(m.link_url)}">link</a>` : ''}
      <div class="meta">${m.posted_at ? new Date(m.posted_at).toLocaleDateString('en-GB') : ''}</div>
    </li>`).join('\n');

  return pageShell({
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    canonicalPath: '/',
    bodyHtml: `
      <h2>Latest from the blog</h2>
      <ul class="post-list">${recentPosts || '<li>No posts published yet.</li>'}</ul>
      <p><a href="/blog/">All blog posts &rarr;</a></p>
      <h2>Recent updates</h2>
      <ul class="micro-list">${recentMicro || '<li>No updates yet.</li>'}</ul>
      <p><a href="/updates/">All updates &rarr;</a></p>
    `
  });
}

function renderBlogIndex(posts) {
  const items = posts.map((p) => `
    <li>
      <a class="title" href="/blog/${encodeURIComponent(p.slug)}/">${escHtml(p.title)}</a>
      <div class="meta">${p.published_at ? new Date(p.published_at).toLocaleDateString('en-GB') : ''}</div>
      <p>${escHtml(p.meta_description || '')}</p>
    </li>`).join('\n');
  return pageShell({
    title: `Blog — ${SITE_NAME}`,
    description: SITE_DESCRIPTION,
    canonicalPath: '/blog/',
    bodyHtml: `<h2>Blog</h2><ul class="post-list">${items || '<li>No posts published yet.</li>'}</ul>`
  });
}

function renderBlogPost(p) {
  const tagsHtml = (p.tags || []).length
    ? `<p class="meta">Tags: ${p.tags.map(escHtml).join(', ')}</p>` : '';
  return pageShell({
    title: `${p.title} — ${SITE_NAME}`,
    description: p.meta_description || SITE_DESCRIPTION,
    canonicalPath: `/blog/${encodeURIComponent(p.slug)}/`,
    bodyHtml: `
      <article class="post-body">
        <h2>${escHtml(p.title)}</h2>
        <p class="meta">${p.published_at ? new Date(p.published_at).toLocaleDateString('en-GB') : ''}${p.author ? ' &middot; ' + escHtml(p.author) : ''}</p>
        ${bodyToHtml(p.body)}
        ${tagsHtml}
      </article>
      <p><a href="/blog/">&larr; Back to blog</a></p>
    `
  });
}

function renderUpdatesIndex(micro) {
  const items = micro.map((m) => `
    <li>${escHtml(m.text)}${m.link_url ? ` &mdash; <a href="${escHtml(m.link_url)}">link</a>` : ''}
      <div class="meta">${m.posted_at ? new Date(m.posted_at).toLocaleDateString('en-GB') : ''}${m.author ? ' &middot; ' + escHtml(m.author) : ''}</div>
    </li>`).join('\n');
  return pageShell({
    title: `Updates — ${SITE_NAME}`,
    description: SITE_DESCRIPTION,
    canonicalPath: '/updates/',
    bodyHtml: `<h2>Updates</h2><ul class="micro-list">${items || '<li>No updates yet.</li>'}</ul>`
  });
}

async function writePage(relPath, html) {
  const full = path.join(OUT_DIR, relPath, 'index.html');
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, html, 'utf8');
}

async function main() {
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const { posts, micro } = await fetchData();

  await writePage('', renderHome(posts, micro));
  await writePage('blog', renderBlogIndex(posts));
  await writePage('updates', renderUpdatesIndex(micro));
  for (const p of posts) {
    await writePage(`blog/${p.slug}`, renderBlogPost(p));
  }

  // .nojekyll so GitHub Pages serves files/folders starting with _ verbatim.
  await writeFile(path.join(OUT_DIR, '.nojekyll'), '');

  console.log(`Built ${posts.length} blog post(s), ${micro.length} update(s) into ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
