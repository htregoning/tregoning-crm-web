// Static site builder for Tregoning Maintenance.
// Marketing pages come from scripts/content.mjs; blog + updates come from Neon.
// All links are relative, so the site works on any address (preview or custom domain).
// Env: DATABASE_URL (optional, Neon), SITE_URL (canonical origin+path, default the live domain),
//      ENQUIRY_URL (form endpoint).
import pg from 'pg';
import { mkdir, writeFile, cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { COMPANY as C, SERVICES, PAGES } from './content.mjs';

const OUT = path.resolve('dist');
const SITE_URL = (process.env.SITE_URL || C.site).replace(/\/$/, '');
const ENQUIRY_URL = process.env.ENQUIRY_URL || 'https://crm.tregoningmaintenance.com/api/enquiry';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateGB = (d) => (d ? new Date(d).toLocaleDateString('en-GB') : '');
const paras = (b) => String(b ?? '').split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n');
const WA = `https://wa.me/${C.whatsapp}`;

const NAV = [['services/', 'Services'], ['annual-maintenance-contracts/', 'Contracts'], ['moving-in-services/', 'Moving in'], ['blog/', 'Blog'], ['contact/', 'Contact']];

function shell({ depth, path: p, title, description, body, jsonld, noindex }) {
  const r = '../'.repeat(depth);
  const full = title.includes('Tregoning') ? title : `${title} | ${C.brand}`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE_URL}/${p}">${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE_URL}/${p}">
<link rel="icon" href="${r}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${r}assets/site.css">${jsonld ? `\n<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="site"><div class="bar">
  <a class="logo" href="${r || './'}" aria-label="${esc(C.brand)} home"><b>TREGONING</b><span>MAINTENANCE</span></a>
  <button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav class="main" id="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${r}${h}"${p === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <div class="actions"><a class="btn wa" href="${WA}">WhatsApp</a><a class="btn ghost" href="tel:${C.phoneIntl}">${C.phone}</a></div>
</div></header>
<main id="main">
${body}
</main>
<footer class="site"><div class="wrap">
 <div class="fg">
  <div><h4>${esc(C.brand)}</h4><p>Property maintenance, repairs and renovation for homes and offices across Dubai.</p></div>
  <div><h4>Services</h4><ul>${SERVICES.map((s) => `<li><a href="${r}${s.slug}/">${esc(s.name)}</a></li>`).join('')}</ul></div>
  <div><h4>Contact</h4><ul><li><a href="tel:${C.phoneIntl}">${C.phone}</a></li><li><a href="${WA}">WhatsApp us</a></li><li><a href="mailto:${C.email}">${C.email}</a></li><li>${C.address.map(esc).join('<br>')}</li><li><a href="${C.facebook}">Facebook</a> &middot; <a href="${C.instagram}">Instagram</a></li></ul></div>
 </div>
 <div class="legal">&copy; ${new Date().getFullYear()} ${esc(C.legal)}, trading as ${esc(C.brand)}. <a href="${r}privacy/">Privacy</a> &middot; <a href="${r}updates/">Updates</a> &middot; <a href="${C.googleReview}">Leave us a review</a></div>
</div></footer>
<a class="sticky-wa" href="${WA}" aria-label="Chat on WhatsApp">WhatsApp us</a>
<script src="${r}assets/site.js"></script>
</body></html>`;
}

const form = (kind, extra = '') => `<form class="f" data-enquiry="${esc(ENQUIRY_URL)}" data-kind="${kind}" novalidate>
 <label>Your name<input name="name" required autocomplete="name"></label>
 <label>Mobile or WhatsApp number<input name="phone" type="tel" required autocomplete="tel"></label>
 <label>Email (optional)<input name="email" type="email" autocomplete="email"></label>
 ${extra}
 <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
 <label class="check"><input type="checkbox" name="offers_ok"> <span>I am happy to receive occasional offers and reminders from ${esc(C.brand)} on WhatsApp. I can opt out at any time.</span></label>
 <button class="btn" type="submit">${kind === 'offers' ? 'Register for offers' : 'Send enquiry'}</button>
 <div class="msg" role="status" aria-live="polite"></div></form>`;

const MSG = `<label>Address or area<input name="area" autocomplete="street-address"></label>
 <label>What do you need done?<textarea name="message" rows="5" required></textarea></label>`;

function contentPage(slug, pg, depth = 1) {
  const secs = pg.sections.map((s) => `<section class="block${s.alt ? ' alt' : ''}"><div class="wrap prose"><h2>${esc(s.h)}</h2>${(s.p || []).map((t) => `<p>${esc(t)}</p>`).join('')}${s.list ? `<ul>${s.list.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${s.link ? `<p><a href="../${s.link[0]}/">${esc(s.link[1])} &rarr;</a></p>` : ''}</div></section>`).join('\n');
  return shell({ depth, path: `${slug}/`, title: pg.title, description: pg.description,
    body: `<div class="page-head"><div class="wrap"><h1>${esc(pg.h1)}</h1><p class="lead">${esc(pg.lead)}</p><div class="cta"><a class="btn" href="../contact/">Get a free quote</a><a class="btn wa" href="${WA}">WhatsApp us</a></div></div></div>\n${secs}`,
    jsonld: { '@context': 'https://schema.org', '@type': 'Service', name: pg.h1, provider: { '@type': 'HomeAndConstructionBusiness', name: C.brand }, areaServed: 'Dubai' } });
}

function home() {
  const cards = SERVICES.map((s) => `<div class="card"><h3>${esc(s.name)}</h3><p>${esc(s.short)}</p><a class="more" href="${s.slug}/">Learn more &rarr;</a></div>`).join('');
  return shell({ depth: 0, path: '', title: 'Tregoning Maintenance | Property maintenance in Dubai', description: 'Reliable property maintenance, repairs, painting and renovation for homes and offices across Dubai. Annual maintenance contracts available.',
    body: `<section class="hero"><div class="wrap"><h1>Property maintenance you can rely on, across Dubai</h1><p class="lead">From a dripping tap to a full renovation, our trained team looks after your home or office, with clear quotes and work done properly.</p><div class="cta"><a class="btn" href="contact/">Get a free quote</a><a class="btn wa" href="${WA}">WhatsApp us</a><a class="btn ghost" href="tel:${C.phoneIntl}">Call ${C.phone}</a></div></div></section>
<section class="block"><div class="wrap"><h2>What we do</h2><div class="grid">${cards}</div></div></section>
<section class="block alt"><div class="wrap cols"><div class="prose"><h2>About us</h2><p>Tregoning Maintenance is a Dubai maintenance and renovation company run by ${esc(C.legal)}. We combine in-house tradespeople, clear communication and a proper process, so you always know what is happening with your job.</p><p><a href="services/">See all our services &rarr;</a></p></div>
<div><h2>Register for offers</h2><p>Join our list for seasonal offers and maintenance reminders.</p>${form('offers')}</div></div></section>`,
    jsonld: { '@context': 'https://schema.org', '@type': 'HomeAndConstructionBusiness', name: C.brand, legalName: C.legal, url: SITE_URL, telephone: C.phoneIntl, email: C.email, areaServed: 'Dubai',
      address: { '@type': 'PostalAddress', streetAddress: 'Office 7, Smartplace Business Center, The Iridium Building, Umm Suqeim Road', addressLocality: 'Al Barsha, Dubai', addressCountry: 'AE' }, sameAs: [C.facebook, C.instagram] } });
}

const contact = () => shell({ depth: 1, path: 'contact/', title: 'Get a free quote', description: 'Tell us what you need done and we will come back with a clear quote. Dubai property maintenance, painting and renovation.',
  body: `<div class="page-head"><div class="wrap"><h1>Get a free quote</h1><p class="lead">Tell us what you need and we will come back to you shortly.</p></div></div>
<section class="block"><div class="wrap cols"><div>${form('enquiry', MSG)}</div><div class="prose"><h2>Prefer to talk?</h2><p><a class="btn wa" href="${WA}">WhatsApp ${C.phone}</a></p><p>Call <a href="tel:${C.phoneIntl}">${C.phone}</a><br>Email <a href="mailto:${C.email}">${C.email}</a></p><h3>Visit us</h3><p>${C.address.map(esc).join('<br>')}</p></div></div></section>`,
  jsonld: null });

const privacy = () => shell({ depth: 1, path: 'privacy/', title: 'Privacy', description: 'How Tregoning Maintenance handles your personal information.',
  body: `<div class="page-head"><div class="wrap"><h1>Privacy</h1></div></div><section class="block"><div class="wrap prose">
<p>${esc(C.legal)}, trading as ${esc(C.brand)}, collects the details you give us on this website (name, phone number, email, address and message) so we can reply to your enquiry and carry out your job.</p>
<p>We keep these details in our own secure business system. We do not sell them. We only use your number for offers and reminders if you tick the box to say you are happy to receive them, and you can ask us to stop at any time.</p>
<p>To see, correct or delete your details, email <a href="mailto:${C.email}">${C.email}</a>.</p></div></section>` });

function blogIndex(posts) {
  const items = posts.map((p) => `<li><a class="title" href="${encodeURIComponent(p.slug)}/">${esc(p.title)}</a><div class="meta">${dateGB(p.published_at)}</div><p>${esc(p.meta_description || '')}</p></li>`).join('');
  return shell({ depth: 1, path: 'blog/', title: 'Blog', description: 'Maintenance tips and news for Dubai homes and offices.',
    body: `<div class="page-head"><div class="wrap"><h1>Blog</h1></div></div><section class="block"><div class="wrap prose"><ul class="post-list">${items || '<li>New articles are coming soon.</li>'}</ul></div></section>` });
}
const blogPost = (p) => shell({ depth: 2, path: `blog/${encodeURIComponent(p.slug)}/`, title: p.title, description: p.meta_description || C.brand,
  body: `<div class="page-head"><div class="wrap"><h1>${esc(p.title)}</h1><p class="meta">${dateGB(p.published_at)}${p.author ? ' &middot; ' + esc(p.author) : ''}</p></div></div><section class="block"><div class="wrap prose">${paras(p.body)}<p><a href="../">&larr; All articles</a></p></div></section>`,
  jsonld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, datePublished: p.published_at, author: { '@type': 'Organization', name: C.brand } } });
function updates(micro) {
  const items = micro.map((m) => `<li>${esc(m.text)}${m.link_url ? ` &mdash; <a href="${esc(m.link_url)}">link</a>` : ''}<div class="meta">${dateGB(m.posted_at)}</div></li>`).join('');
  return shell({ depth: 1, path: 'updates/', title: 'Updates', description: 'Latest news and updates from Tregoning Maintenance.',
    body: `<div class="page-head"><div class="wrap"><h1>Updates</h1></div></div><section class="block"><div class="wrap prose"><ul class="post-list">${items || '<li>No updates yet.</li>'}</ul></div></section>` });
}

async function fetchData() {
  if (!process.env.DATABASE_URL) { console.warn('DATABASE_URL not set - building without blog posts.'); return { posts: [], micro: [] }; }
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const posts = (await client.query(`select slug,title,meta_description,tags,body,author,published_at from blog_posts where status='published' order by published_at desc`)).rows;
    const micro = (await client.query(`select text,link_url,author,posted_at from micro_posts where status='posted' order by posted_at desc limit 50`)).rows;
    return { posts, micro };
  } finally { await client.end(); }
}
const put = async (rel, html) => { const f = path.join(OUT, rel, 'index.html'); await mkdir(path.dirname(f), { recursive: true }); await writeFile(f, html); };

async function main() {
  await rm(OUT, { recursive: true, force: true }); await mkdir(OUT, { recursive: true });
  const { posts, micro } = await fetchData();
  const urls = [''];
  await put('', home());
  for (const [slug, pg] of Object.entries(PAGES)) { await put(slug, contentPage(slug, pg)); urls.push(`${slug}/`); }
  await put('contact', contact()); await put('privacy', privacy()); await put('blog', blogIndex(posts)); await put('updates', updates(micro));
  urls.push('contact/', 'privacy/', 'blog/', 'updates/');
  for (const p of posts) { await put(`blog/${p.slug}`, blogPost(p)); urls.push(`blog/${encodeURIComponent(p.slug)}/`); }
  // Old Wix addresses -> new pages (static redirects, keeps search ranking and bookmarks).
  const redirects = { 'our-services': 'services', amc: 'annual-maintenance-contracts', 'about-5': 'handyman', 'about-4': 'painting', 'about-2': 'home-improvement', 'about-1': 'moving-in-services', 's-projects-side-by-side': 'interior-decoration', 'get-a-quote': 'contact', 'amc-1': 'annual-maintenance-contracts', 'projects-7': 'services', 'single-project': '' };
  for (const [from, to] of Object.entries(redirects)) {
    const t = `${SITE_URL}/${to ? to + '/' : ''}`;
    await put(from, `<!doctype html><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${t}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${t}"><a href="${t}">This page has moved</a>`);
  }
  await cp('assets', path.join(OUT, 'assets'), { recursive: true });
  await writeFile(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE_URL}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  await writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  await writeFile(path.join(OUT, '.nojekyll'), '');
  console.log(`Built ${urls.length} pages (${posts.length} posts, ${micro.length} updates)`);
}
main().catch((e) => { console.error(e); process.exit(1); });
