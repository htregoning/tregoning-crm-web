// Renders a captured copy of a page from the previous (Wix) website: same positions, fonts, text and photos.
// Captured data: scripts/wix/<page>.json (elements with coordinates in a 980px stage); images in assets/img/wix/.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { renderMobile } from './mobile.mjs';

// One typeface for the whole site: Raleway.
const plainText = (e) => String(e.html || '').replace(/<[^>]*>/g, '').trim();
const fam = () => "'Raleway',sans-serif";
const WEIGHT = (f, w) => (f === 'raleway-semibold' ? 600 : f === 'poppins-extralight' ? 200 : w);
const SITE_HOSTS = /^https?:\/\/(www\.)?tregoningmaintenance\.com/i;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const SLUGS = { home: '', 'our-services': 'our-services', amc: 'amc', 'about-5': 'about-5', 'about-4': 'about-4', 'about-2': 'about-2', 'about-1': 'about-1', 'get-a-quote': 'get-a-quote', 'projects-7': 'projects-7', 'single-project': 'single-project', 's-projects-side-by-side': 's-projects-side-by-side' };

const PDFS = { '4eaa2e4e': 'Tregoning-HomeCare-Brochure.pdf', '301cda35': 'Tregoning-HomeCare-Membership-Guide.pdf', '4008e46c': 'Tregoning-HomeCare-Price-List.pdf', '72f93373': 'Tregoning-HomeCare-Registration-Form.pdf', '7cd30cb5': 'Tregoning-OfficeCare-Brochure.pdf', 'ab89ff1b': 'Tregoning-OfficeCare-Membership-Guide.pdf', '7eed6848': 'Tregoning-OfficeCare-Price-List.pdf', '163da8d0': 'Tregoning-OfficeCare-Registration-Form.pdf' };
const DEAD = new Set(['amc-1', 'customer-portal', 'engineer-portal', 'holiday-home-portal']);
function href(h, up) {
  if (!h) return '';
  if (/^(tel:|mailto:)/i.test(h)) return h.replace(/\s+/g, '');
  const pm = h.match(/_files\/ugd\/413d21_([0-9a-f]{8})[0-9a-f]*\.pdf/i);
  if (pm && PDFS[pm[1]]) return up + 'assets/downloads/' + PDFS[pm[1]];
  if (SITE_HOSTS.test(h)) { const p = h.replace(SITE_HOSTS, '').replace(/^\/+|\/+$/g, ''); if (DEAD.has(p)) return up || './'; const known = Object.values(SLUGS).includes(p); return known ? (up + p + (p ? '/' : '')) || './' : up + (p ? p + '/' : ''); }
  return h;
}
const fixLinks = (html, up) => html.replace(/href="([^"]*)"/g, (m, h) => `href="${esc(href(h.replace(/&amp;/g, '&'), up))}"`);

const pos = (e) => (e.full ? 'left:0;width:100%' : `left:calc(50% + ${e.x - 490}px);width:${e.w}px`);

const lum = (c) => { const m = String(c).match(/\d+/g); return m ? (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255 : 1; };
const btnColor = (e) => (lum(e.bg) < 0.6 && !/0, 0, 0, 0\)/.test(e.bg) ? '#fff' : e.s.c);
// The header phone icon is drawn by Wix in a way the capture misses; add it back.
const PHONE = { k: 'svg', x: 701.5, y: 22, w: 39, h: 36, href: 'tel:+971585851190', html: '<svg preserveAspectRatio="xMidYMid meet" viewBox="10 10.5 180 179" xmlns="http://www.w3.org/2000/svg" role="presentation" aria-hidden="true"><g><path d="M38.485 10.5S15.182 32.526 10.953 51.417s6.568 33.755 13.766 40.917c7.198 7.163 96.362 95.534 96.362 95.534s18.625 3.671 34.46 0C171.375 184.198 190 160.56 190 160.56l-41.298-40.917-20.694 13.609-61.991-54.616L86.71 58.133 38.485 10.5z" fill="#000"></path></g></svg>' };

export function renderClone(file, { up, enquiryUrl, dir, blog }) {
  const cap = JSON.parse(readFileSync(file, 'utf8'));
  const out = [];
  let form = false;
  if (!cap.els.some((e) => e.k === 'svg' && e.y < 60 && e.x > 650 && e.x < 760)) cap.els.splice(Math.min(3, cap.els.length), 0, PHONE);
  // The old portal links are retired; the footer carries the trade licence number.
  cap.els = cap.els.filter((e) => !(e.k === 'text' && e.y < 160 && /^(Customer|Engineer|Holiday Home|AMC) Portal$/.test(String(e.html).replace(/<[^>]*>/g, '').trim())));
  cap.els = cap.els.filter((e) => !(e.k === 'text' && e.y < 100 && plainText(e) === 'CUSTOMERS PORTAL'));
  const DD = [['amc/', 'Annual Maintenance Contracts'], ['about-5/', 'Handyman'], ['about-4/', 'Painting'], ['about-2/', 'Home Improvement'], ['about-1/', 'Moving Services'], ['s-projects-side-by-side/', 'Interior Decoration'], ['projects-7/', 'Portfolio'], ['single-project/', 'Reviews'], ['get-a-quote/', 'Connect with Us']];
  if (blog) DD.splice(DD.length - 1, 0, ['blog/', 'Blog']);
  for (const e of cap.els) {
    if (e.k === 'text' && e.y < 100 && plainText(e) === 'More') {
      e.x = 430; e.cls = 'hasdd';
      e.html = 'More<div class="dd">' + DD.map(([h, t]) => `<a href="${up + h}">${t}</a>`).join('') + '</div>';
    }
  }
  const plain = (e) => String(e.html || '').replace(/<[^>]*>/g, '').trim();
  for (const e of cap.els) {
    if (e.k !== 'text') continue;
    // Home page: the "Our Ethos" part reads like normal text, left-aligned.
    if (/home\.json$/.test(file) && e.y >= 1150 && e.y <= 1420) { e.s.ta = 'left'; e.html = e.html.replace(/text-align:\s*center;?/g, ''); }
    // The sign-up line is too large; make it a modest heading.
    if (/^Please register to receive/.test(plain(e))) { e.s.fs = '20px'; e.html = e.html.replace(/font-size:\s*[\d.]+px/g, 'font-size:20px'); }
  }
  for (const e of cap.els) {
    if (e.k === 'text' && /2026 by Tregoning Maintenance/.test(e.html)) {
      e.html = e.html.replace(/by Tregoning Maintenance\./, 'by Tregoning Maintenance. &nbsp;|&nbsp; Trade Licence No. 926541');
      e.x -= 90; e.w += 180; e.nowrap = true;
    }
  }
  for (const e of cap.els) {
    const top = `top:${e.y}px;height:${e.h}px`;
    if (e.k === 'box') {
      const bg = e.bg ? `background:${e.bg};` : '';
      const bd = e.bd ? `border:${e.bd.replace(/(\S+) (\S+) (.+)/, '$1 $2 $3')};` : '';
      out.push(`<div class="e" style="${pos(e)};${top};${bg}${bd}${e.br && e.br !== '0px' ? 'border-radius:' + e.br + ';' : ''}"></div>`);
    } else if (e.k === 'img') {
      const file2 = cap.imgs[e.key]; if (!file2) continue;
      const img = `<img src="${up}assets/img/wix/${path.basename(file2)}" alt="${esc(e.alt)}" style="width:100%;height:100%;object-fit:${e.full ? 'cover' : 'cover'};display:block" loading="lazy">`;
      const h = href(e.href, up);
      out.push(`<div class="e" style="${pos(e)};${top}">${h ? `<a href="${esc(h)}">${img}</a>` : img}</div>`);
    } else if (e.k === 'video') {
      const poster = e.poster ? ` poster="${up}assets/img/wix/${path.basename(e.poster)}"` : '';
      out.push(`<div class="e" style="${pos(e)};${top};overflow:hidden"><video src="${up}assets/img/wix/${path.basename(e.file)}"${poster} autoplay muted loop playsinline preload="auto" style="width:100%;height:100%;object-fit:cover;display:block"></video></div>`);
    } else if (e.k === 'svg') {
      const h = href(e.href, up);
      const svg = e.html.replace('<svg ', '<svg width="100%" height="100%" ');
      out.push(`<div class="e" style="${pos(e)};${top}">${h ? `<a href="${esc(h)}">${svg}</a>` : svg}</div>`);
    } else if (e.k === 'link') {
      out.push(`<a class="e" href="${esc(href(e.href, up))}" style="${pos(e)};${top}" aria-label="link"></a>`);
    } else if (e.k === 'text') {
      const s = e.s;
      const st = `font-family:${fam(s.ff)};font-size:${s.fs};font-weight:${WEIGHT(s.ff, s.fw)};font-style:${s.fi};color:${s.c};letter-spacing:${s.ls};line-height:${s.lh};text-align:${s.ta};text-transform:${s.tt};text-decoration:${s.td}`;
      let html = fixLinks(e.html, up).replace(/font-family:([^;"]+)/g, (m, f) => { const k = f.trim().replace(/["']/g, ''); return 'font-family:' + fam(k); });
      html = html.replace(/font-weight:(\d+)([^"]*?)font-family:'Raleway',sans-serif/g, (m) => m);
      out.push(`<div class="e t${e.cls ? ' ' + e.cls : ''}" style="${pos(e)};top:${e.y}px;min-height:${e.h}px;${e.nowrap ? 'white-space:nowrap;' : ''}${st}">${html}</div>`);
    } else if (e.k === 'input') {
      form = true;
      const common = `class="e f" form="wf" style="${pos(e)};${top};background:${e.bg};border:${e.bd};border-radius:${e.br};font-family:${fam(e.s.ff)};font-size:${e.s.fs};color:${e.s.c}"`;
      const nm = /mail/i.test(e.ph + e.label + e.name) ? 'email' : /phone|tel/i.test(e.ph + e.label + e.name) ? 'phone' : /name/i.test(e.ph + e.label + e.name) ? 'name' : e.tag === 'TEXTAREA' ? 'message' : (e.name || 'email');
      out.push(e.tag === 'TEXTAREA' ? `<textarea ${common} name="${nm}" placeholder="${esc(e.ph)}"></textarea>` : `<input ${common} type="${nm === 'email' ? 'email' : 'text'}" name="${nm}" placeholder="${esc(e.ph)}" aria-label="${esc(e.label || e.ph || nm)}" required>`);
    } else if (e.k === 'btn') {
      if (!e.text) continue;
      out.push(`<button class="e f" form="wf" type="submit" style="${pos(e)};${top};background:${e.bg};border:${e.bd};border-radius:${e.br};font-family:${fam(e.s.ff)};font-size:${e.s.fs};font-weight:${WEIGHT(e.s.ff, e.s.fw)};color:${btnColor(e)};letter-spacing:${e.s.ls}">${esc(e.text)}</button>`);
    }
  }
  const formTag = form ? `<form id="wf" data-enquiry="${esc(enquiryUrl)}" data-kind="offers" novalidate></form><input form="wf" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">` : '';
  const NAV = [['', 'Home'], ['our-services/', 'Maintenance'], ['about-1/', 'Moving Services'], ['amc/', 'Annual Maintenance Contracts'], ['about-5/', 'Handyman'], ['about-4/', 'Painting'], ['about-2/', 'Home Improvement'], ['s-projects-side-by-side/', 'Interior Decoration'], ['projects-7/', 'Portfolio'], ['single-project/', 'Reviews'], ['get-a-quote/', 'Connect with Us']].map(([h, t]) => [up + h || './', t]);
  if (blog) NAV.splice(NAV.length - 1, 0, [up + 'blog/', 'Blog']);
  const mobile = renderMobile(cap, { up, fam, WEIGHT, btnColor, href, fixLinks, nav: NAV, hasForm: form });
  return { title: cap.title, body: `<div class="pg" style="height:${cap.H}px">${out.join('\n')}${formTag}</div>${mobile}<div id="wmsg" class="wmsg" hidden></div>` };
}
export const hasCapture = (name, base) => existsSync(path.join(base, name + '.json'));
