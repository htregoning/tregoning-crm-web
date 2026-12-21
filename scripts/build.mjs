// Static site builder for Tregoning Maintenance.
// Marketing pages come from scripts/content.mjs; blog + updates come from Neon.
// All links are relative, so the site works on any address (preview or custom domain).
// Env: DATABASE_URL (optional, Neon), SITE_URL (canonical origin+path, default the live domain),
//      ENQUIRY_URL (form endpoint).
import pg from 'pg';
import { mkdir, writeFile, cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { COMPANY as C, SERVICES, PAGES } from './content.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { renderClone, SLUGS } from './clone.mjs';
const PROJECT_ALTS = JSON.parse(readFileSync(new URL('./project-alts.json', import.meta.url)));
const ALTS2 = JSON.parse(readFileSync(new URL('./project-alts2.json', import.meta.url)));
const BUILD = Date.now().toString(36);
const HERO = { handyman: 'handyman', painting: 'painting', 'home-improvement': 'bathrooms', 'interior-decoration': 'carpentry', 'annual-maintenance-contracts': 'kitchen-2', 'moving-in-services': 'bathroom-project', services: 'handyman' };
const TRADES = [['Plumbing','plumbing'],['Electrical','electrical'],['Carpentry','carpentry'],['Air conditioning','aircon'],['Tiling','tiling'],['Masonry','masonry'],['Painting','painting'],['Bathrooms','bathrooms']];

const OUT = path.resolve('dist');
const SITE_URL = (process.env.SITE_URL || C.site).replace(/\/$/, '');
const ENQUIRY_URL = process.env.ENQUIRY_URL || 'https://crm.tregoningmaintenance.com/api/enquiry';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateGB = (d) => (d ? new Date(d).toLocaleDateString('en-GB') : '');
const paras = (b) => String(b ?? '').split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n');
const WA = `https://wa.me/${C.whatsapp}`;

const NAV = [['', 'Home'], ['services/', 'Maintenance'], ['moving-in-services/', 'Moving services'], ['projects/', 'Projects'], ['annual-maintenance-contracts/', 'AMC'], ['blog/', 'Blog'], ['contact/', 'Contact']];

function shell({ depth, path: p, title, description, body, jsonld, noindex }) {
  const r = '../'.repeat(depth);
  const full = title.includes('Tregoning') ? title : `${title} | ${C.brand}`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE_URL}/${p}">${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE_URL}/${p}">
<link rel="icon" href="${r}assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@200;300;400&family=Raleway:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${r}assets/site.css?v=${BUILD}">${jsonld ? `\n<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="site"><div class="bar">
  <a class="logo" href="${r || './'}" aria-label="${esc(C.brand)} home"><b>TREGONING</b><span>MAINTENANCE</span></a>
  <button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav class="main" id="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${r}${h}"${p === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <div class="actions"><a href="tel:${C.phoneIntl}">&#9990;&nbsp; ${C.phone}</a><a href="mailto:${C.email}">&#9993;&nbsp; ${C.email}</a></div>
</div></header>
<main id="main">
${body}
</main>
<footer class="site"><div class="wrap">
 <div class="fg">
  <div><h4>${esc(C.brand)}</h4><p>Property maintenance, repairs and renovation for homes and offices across Dubai.</p></div>
  <div><h4>Services</h4><ul>${SERVICES.map((s) => `<li><a href="${r}${s.slug}/">${esc(s.name)}</a></li>`).join('')}</ul></div>
  <div><h4>Contact</h4><ul><li><a href="tel:${C.phoneIntl}">${C.phone}</a></li><li><a href="mailto:${C.email}">${C.email}</a></li><li>${C.address.map(esc).join('<br>')}</li><li><a href="${C.facebook}">Facebook</a> &middot; <a href="${C.instagram}">Instagram</a></li></ul></div>
 </div>
 <div class="legal">&copy; ${new Date().getFullYear()} ${esc(C.legal)}, trading as ${esc(C.brand)}. <a href="${r}privacy/">Privacy</a> &middot; <a href="${r}updates/">Updates</a> &middot; <a href="${C.googleReview}">Leave us a review</a></div>
</div></footer>
<script src="${r}assets/site.js?v=${BUILD}"></script>
</body></html>`;
}

const form = (kind, extra = '') => `<form class="f" data-enquiry="${esc(ENQUIRY_URL)}" data-kind="${kind}" novalidate>
 <label>Your name<input name="name" required autocomplete="name"></label>
 <label>Mobile number<input name="phone" type="tel" required autocomplete="tel"></label>
 <label>Email (optional)<input name="email" type="email" autocomplete="email"></label>
 ${extra}
 <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
 <label class="check"><input type="checkbox" name="offers_ok"> <span>I am happy to receive occasional offers and reminders from ${esc(C.brand)} by phone or message. I can opt out at any time.</span></label>
 <button class="btn" type="submit">${kind === 'offers' ? 'Register for offers' : 'Send enquiry'}</button>
 <div class="msg" role="status" aria-live="polite"></div></form>`;

const MSG = `<label>Address or area<input name="area" autocomplete="street-address"></label>
 <label>What do you need done?<textarea name="message" rows="5" required></textarea></label>`;

function contentPage(slug, pg, depth = 1) {
  const secs = pg.sections.map((s) => `<section class="block${s.alt ? ' alt' : ''}"><div class="wrap prose"><h2>${esc(s.h)}</h2>${(s.p || []).map((t) => `<p>${esc(t)}</p>`).join('')}${s.list ? `<ul>${s.list.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${s.link ? `<p><a href="../${s.link[0]}/">${esc(s.link[1])} &rarr;</a></p>` : ''}</div></section>`).join('\n');
  return shell({ depth, path: `${slug}/`, title: pg.title, description: pg.description,
    body: `<div class="page-head"><div class="wrap"><h1>${esc(pg.h1)}</h1><p class="lead">${esc(pg.lead)}</p><div class="cta"><a class="btn" href="../contact/">Get a free quote</a></div>${HERO[slug] ? `<img class="hero-img" src="../assets/img/${HERO[slug]}.jpg" alt="" loading="lazy">` : ''}</div></div>\n${slug === 'annual-maintenance-contracts' ? amc() : ''}${slug === 'handyman' ? trades() : ''}${secs}`,
    jsonld: { '@context': 'https://schema.org', '@type': 'Service', name: pg.h1, provider: { '@type': 'HomeAndConstructionBusiness', name: C.brand }, areaServed: 'Dubai' } });
}

const trades = () => `<section class="block alt"><div class="wrap"><h2>Our trades</h2><div class="gal">${TRADES.map(([t, f]) => `<figure><img src="../assets/img/${f}.jpg" alt="${t}" loading="lazy"><figcaption>${t}</figcaption></figure>`).join('')}</div></div></section>`;
const dl = (f, t) => `<a class="btn ghost" href="../assets/downloads/${f}" download>${t} (PDF)</a>`;
const tbl = (head, rows) => `<div class="tw"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function amc() {
  return `<section class="block"><div class="wrap"><h2>Tregoning HomeCare</h2><p class="lead2">Annual cover for your home: an initial health check, AC servicing, plumbing and electrical inspections, call-outs and materials up to AED 50 included.</p>
<div class="grid"><div class="card"><h3>Essential</h3><ul><li>Initial home health check</li><li>1 AC service a year</li><li>Plumbing and electrical inspection</li><li>Water tank cleaning (villas)</li><li>4 call-outs a year</li></ul></div><div class="card"><h3>Plus</h3><ul><li>Everything in Essential</li><li>2 AC services a year</li><li>Roof inspection</li><li>12 call-outs a year</li><li>Priority response and a dedicated contact</li></ul></div></div>
<h3 class="sp">Annual price, AED (excluding VAT)</h3>${tbl(['Home', 'Essential', 'Plus'], [['Studio', '2,550', '3,000'], ['1 bedroom apartment', '2,805', '3,300'], ['2 bedroom apartment', '3,400', '4,000'], ['3 bedroom apartment', '4,420', '5,200'], ['4 bedroom apartment', '6,375', '7,500'], ['2 bedroom villa (about 3 AC)', '3,570', '4,200'], ['3 bedroom villa (about 4 AC)', '4,675', '5,500'], ['4 bedroom villa (about 6 AC)', '5,525', '6,500'], ['5 bedroom villa (about 8 AC)', '7,015', '8,250'], ['6+ bedroom villa', 'Contact us', 'Contact us']])}
<p class="note">Standard AC servicing covers filters, coils and drain lines. Refrigerant, replacement parts and major repairs are excluded. Normal hours are Monday to Saturday, 8:30am to 5:00pm; HomeCare is not a 24-hour emergency service.</p>
<div class="cta">${dl('Tregoning-HomeCare-Brochure.pdf', 'Brochure')}${dl('Tregoning-HomeCare-Membership-Guide.pdf', 'Membership guide')}${dl('Tregoning-HomeCare-Price-List.pdf', 'Price list')}${dl('Tregoning-HomeCare-Registration-Form.pdf', 'Registration form')}</div></div></section>
<section class="block alt"><div class="wrap"><h2>Tregoning OfficeCare</h2><p class="lead2">Planned maintenance for your workplace, with an initial condition survey and asset register, preventative visits and call-outs.</p>
${tbl(['Service', 'Essential', 'Plus', 'Premium'], [['Preventative maintenance visits', '2 / year', '4 / year', '6 / year'], ['AC inspection and cleaning', '2 / year', '4 / year', '6 / year'], ['Electrical inspection', '1 / year', '2 / year', '4 / year'], ['Plumbing and pantry inspection', '1 / year', '2 / year', '4 / year'], ['Call-outs', '6 / year', '12 / year', '24 / year'], ['Labour per visit', 'Up to 1 hr', 'Up to 2 hrs', 'Up to 3 hrs'], ['Response target', 'Next working day', 'Within 4 working hrs', 'Within 2 working hrs'], ['Named contact and annual report', '-', 'Included', 'Included']])}
<h3 class="sp">Annual price, AED (excluding VAT)</h3>${tbl(['Office size', 'Essential', 'Plus', 'Premium'], [['Up to 1,000 sq ft', '4,950', '9,950', '14,950'], ['1,001 to 2,500 sq ft', '7,950', '16,950', '24,950'], ['2,501 to 5,000 sq ft', '12,950', '25,950', 'From 39,950'], ['Over 5,000 sq ft', 'Survey required', 'Survey required', 'Survey required']])}
<p class="note">Prices are subject to an initial site survey. Server rooms, retail or food preparation, 24-hour operations and specialist assets need a tailored quote. Parts and materials are charged separately after approval.</p>
<div class="cta">${dl('Tregoning-OfficeCare-Brochure.pdf', 'Brochure')}${dl('Tregoning-OfficeCare-Membership-Guide.pdf', 'Membership guide')}${dl('Tregoning-OfficeCare-Price-List.pdf', 'Price list')}${dl('Tregoning-OfficeCare-Registration-Form.pdf', 'Registration form')}</div></div></section>`;
}
const projects = () => shell({ depth: 1, path: 'projects/', title: 'Our projects', description: 'Recent outdoor, terrace, decking, painting and renovation projects completed by Tregoning Maintenance across Dubai.',
  body: `<div class="page-head"><div class="wrap"><h1>Our projects</h1><p class="lead">A selection of recent work: terraces, decking, gazebos, gates, painting and tiling across Dubai villas and apartments.</p></div></div><section class="block"><div class="wrap">${[['Terraces, decking and outdoor', 'project', PROJECT_ALTS], ['Exterior painting', 'exterior', ALTS2.exterior], ['Tiling', 'tiling-work', ALTS2.tiling], ['Kitchens', 'kitchen', ALTS2.kitchen], ['Interiors, painting and lighting', 'interior', ALTS2.interior]].map(([h, pre, al]) => `<h2 class="sp">${h}</h2><div class="gal big">${al.map((a, i) => `<figure><img src="../assets/img/${pre}-${i + 1}.jpg" alt="${esc(a)}" loading="lazy"></figure>`).join('')}</div>`).join('')}<p class="note">More on <a href="${C.instagram}">Instagram</a>.</p><div class="cta"><a class="btn" href="../contact/">Get a free quote</a></div></div></section>` });

const SVC_IMG = { handyman: 'handyman', painting: 'exterior-8', 'home-improvement': 'tiling-work-2', 'interior-decoration': 'interior-7', 'annual-maintenance-contracts': 'kitchen-2', 'moving-in-services': 'interior-2' };
function home() {
  return shell({ depth: 0, path: '', title: 'Tregoning Maintenance | Property maintenance in Dubai', description: 'Reliable property maintenance, repairs, painting and renovation for homes and offices across Dubai. Annual maintenance contracts available.',
    body: `<section class="hero3" style="background-image:url('assets/img/exterior-8.jpg')"><div class="welcome"><h1>WELCOME TO</h1><a class="logo big" href="./" aria-label="Tregoning Maintenance"><b>TREGONING</b><span>MAINTENANCE</span></a></div></section>
<section class="about"><div class="wrap narrow"><h2>ABOUT US</h2>
<p>Tregoning Maintenance is a technical services renovation, decoration and maintenance company offering both large scale projects and essential everyday maintenance to both villas and apartments across Dubai.</p>
<p>We offer a seamless and dynamic solution to the city's evolving need for property maintenance as well as its growing appetite for home renovations. Offering a full turnkey renovation, decoration and installation service our expertise include painting and electrical services, plumbing and water-heating services, handyman and carpentry services and tiling, masonry and ceiling works.</p>
<p class="c"><a class="gbtn" href="${C.googleReview}">Customer Reviews</a></p>
<h3 class="ethos">OUR ETHOS</h3>
<p class="c">Launched to service the needs of existing Tregoning Property clients, the company works in Dubai, maintaining and enhancing villas and apartments for both tenants and home owners. We promise excellent service, customer care and competitive pricing across a wide range of home maintenance and decoration requirements.</p>
<p class="c">Call <a href="tel:${C.phoneIntl}">${C.phone}</a> to discuss your project.</p></div></section>
<section class="about alt"><div class="wrap narrow"><h2>OUR SERVICES</h2><div class="gal3">${SERVICES.map((sv) => `<a href="${sv.slug}/"><img src="assets/img/${SVC_IMG[sv.slug]}.jpg" alt="" loading="lazy"><span>${esc(sv.name)}</span></a>`).join('')}</div></div></section>
<section class="about"><div class="wrap narrow"><h2>REGISTER FOR OFFERS</h2><p class="c">Join our list for seasonal offers and maintenance reminders.</p>${form('offers')}</div></section>`,
    jsonld: { '@context': 'https://schema.org', '@type': 'HomeAndConstructionBusiness', name: C.brand, legalName: C.legal, url: SITE_URL, telephone: C.phoneIntl, email: C.email, areaServed: 'Dubai',
      address: { '@type': 'PostalAddress', streetAddress: 'Office 7, Smartplace Business Center, The Iridium Building, Umm Suqeim Road', addressLocality: 'Al Barsha, Dubai', addressCountry: 'AE' }, sameAs: [C.facebook, C.instagram] } });
}

const contact = () => shell({ depth: 1, path: 'contact/', title: 'Get a free quote', description: 'Tell us what you need done and we will come back with a clear quote. Dubai property maintenance, painting and renovation.',
  body: `<div class="page-head"><div class="wrap"><h1>Get a free quote</h1><p class="lead">Tell us what you need and we will come back to you shortly.</p></div></div>
<section class="block"><div class="wrap cols"><div>${form('enquiry', MSG)}</div><div class="prose"><h2>Prefer to talk?</h2><p>Call <a href="tel:${C.phoneIntl}">${C.phone}</a><br>Email <a href="mailto:${C.email}">${C.email}</a></p><h3>Visit us</h3><p>${C.address.map(esc).join('<br>')}</p></div></div></section>`,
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
  if (!process.env.DATABASE_URL) {
    // No database secret needed: the CRM publishes the already-public posts as a feed.
    try {
      const r = await fetch(process.env.FEED_URL || 'https://crm.tregoningmaintenance.com/api/site-feed');
      if (!r.ok) throw new Error('feed status ' + r.status);
      const j = await r.json();
      return { posts: j.posts || [], micro: j.micro || [] };
    } catch (e) { console.warn('Blog feed unavailable - building without posts:', e.message); return { posts: [], micro: [] }; }
  }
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
  await put('contact', contact()); await put('projects', projects()); urls.push('projects/'); await put('privacy', privacy()); await put('blog', blogIndex(posts)); await put('updates', updates(micro));
  urls.push('contact/', 'privacy/', 'blog/', 'updates/');
  for (const p of posts) { await put(`blog/${p.slug}`, blogPost(p)); urls.push(`blog/${encodeURIComponent(p.slug)}/`); }
  // Old Wix addresses -> new pages (static redirects, keeps search ranking and bookmarks).
  const redirects = { 'our-services': 'services', amc: 'annual-maintenance-contracts', 'about-5': 'handyman', 'about-4': 'painting', 'about-2': 'home-improvement', 'about-1': 'moving-in-services', 's-projects-side-by-side': 'interior-decoration', 'get-a-quote': 'contact', 'amc-1': 'annual-maintenance-contracts', 'projects-7': 'services', 'single-project': '' };
  for (const [from, to] of Object.entries(redirects)) {
    const t = `${SITE_URL}/${to ? to + '/' : ''}`;
    await put(from, `<!doctype html><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${t}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${t}"><a href="${t}">This page has moved</a>`);
  }
  // Exact copies of the previous site's pages (override anything above at the same address).
  const wixDir = new URL('./wix/', import.meta.url);
  for (const f of readdirSync(wixDir).filter((n) => n.endsWith('.json'))) {
    const name = f.replace(/\.json$/, ''); const slug = SLUGS[name]; if (slug === undefined) continue;
    const up = slug ? '../' : '';
    const r = renderClone(new URL(f, wixDir).pathname, { up, enquiryUrl: ENQUIRY_URL, blog: posts.length > 0 });
    await put(slug, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${r.title}</title><link rel="icon" href="${up}assets/favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Raleway:wght@200;400;600;700&display=swap"><link rel="stylesheet" href="${up}assets/clone.css?v=${BUILD}"></head><body>${r.body}<script src="${up}assets/clone.js?v=${BUILD}"></script></body></html>`);
    if (slug && !urls.includes(slug + '/')) urls.push(slug + '/');
  }
  await cp('assets', path.join(OUT, 'assets'), { recursive: true });
  await writeFile(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE_URL}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  await writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  await writeFile(path.join(OUT, '.nojekyll'), '');
  console.log(`Built ${urls.length} pages (${posts.length} posts, ${micro.length} updates)`);
}
main().catch((e) => { console.error(e); process.exit(1); });
