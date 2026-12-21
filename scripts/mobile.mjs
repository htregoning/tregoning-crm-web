// Phone layout built from the same captured page: the elements are re-flowed into one column,
// in reading order, instead of being placed at fixed desktop coordinates.
import path from 'node:path';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const num = (v) => parseFloat(v) || 0;
const rect = (e) => ({ l: e.x, t: e.y, r: e.x + e.w, b: e.y + e.h });
const centreIn = (e, c) => { const cx = e.x + e.w / 2, cy = e.y + e.h / 2; return cx >= c.x && cx <= c.x + c.w && cy >= c.y && cy <= c.y + c.h && e !== c; };

function clusters(list) {
  const sorted = [...list].sort((a, b) => a.y - b.y || a.x - b.x);
  const out = []; let cur = null, bottom = 0;
  for (const e of sorted) {
    if (cur && e.y < bottom - 2) { cur.push(e); bottom = Math.max(bottom, e.y + e.h); } else { cur = [e]; out.push(cur); bottom = e.y + e.h; }
  }
  return out;
}

export function renderMobile(cap, { up, fam, WEIGHT, btnColor, href, fixLinks, nav, hasForm }) {
  const H = cap.H;
  const file = (k) => (cap.imgs[k] ? `${up}assets/img/wix/${path.basename(cap.imgs[k])}` : '');
  const scaleFs = (px) => (px >= 28 ? Math.max(22, Math.round(px * 0.58)) : Math.max(15, px));
  const fixHtml = (html) => fixLinks(html, up)
    .replace(/font-size:\s*([\d.]+)px/g, (m, n) => 'font-size:' + scaleFs(Number(n)) + 'px')
    .replace(/line-height:[^;"]+;?/g, '')
    .replace(/font-family:([^;"]+)/g, (m, f) => 'font-family:' + fam(f.trim().replace(/["']/g, '')));

  const leaf = (e) => {
    if (e.k === 'img') {
      const f = file(e.key); if (!f) return '';
      if (e.w < 120 && e.h < 120) { const f2 = file(e.key); const h2 = href(e.href, up); const im = `<img src="${f2}" alt="${esc(e.alt)}" style="width:${Math.min(e.w, 44)}px;height:${Math.min(e.h, 44)}px;display:inline-block;margin:6px 8px;border-radius:50%">`; return `<div style="text-align:center">${h2 ? `<a href="${esc(h2)}">${im}</a>` : im}</div>`; }
      const ratio = Math.max(e.w / e.h, e.w >= 600 ? 1.6 : 0.2), small = e.w < 600;
      const img = `<img src="${f}" alt="${esc(e.alt)}" style="width:100%;height:100%;object-fit:cover;display:block" loading="lazy">`;
      const h = href(e.href, up);
      return `<div class="mi" style="${small ? `width:${Math.min(e.w, 340)}px;max-width:100%;margin:10px auto;` : ''}aspect-ratio:${ratio.toFixed(3)}">${h ? `<a href="${esc(h)}">${img}</a>` : img}</div>`;
    }
    if (e.k === 'video') {
      const poster = e.poster ? ` poster="${up}assets/img/wix/${path.basename(e.poster)}"` : '';
      return `<div class="mi" style="aspect-ratio:${Math.max(e.w / e.h, 1.6).toFixed(3)}"><video src="${up}assets/img/wix/${path.basename(e.file)}"${poster} autoplay muted loop playsinline preload="auto" style="width:100%;height:100%;object-fit:cover;display:block"></video></div>`;
    }
    if (e.k === 'svg') {
      const h = href(e.href, up), svg = e.html.replace('<svg ', '<svg width="100%" height="100%" ');
      const box = `<div style="width:${Math.min(e.w, 44)}px;height:${Math.min(e.h, 44)}px;margin:6px auto">${svg}</div>`;
      return h ? `<a href="${esc(h)}" style="display:block">${box}</a>` : box;
    }
    if (e.k === 'text') {
      const s = e.s, align = s.ta === 'start' ? 'left' : s.ta;
      return `<div class="mt" style="font-family:${fam(s.ff)};font-size:${scaleFs(num(s.fs))}px;font-weight:${WEIGHT(s.ff, s.fw)};font-style:${s.fi};color:${s.c};letter-spacing:${s.ls};text-align:${align};text-transform:${s.tt};text-decoration:${s.td}">${fixHtml(e.html)}</div>`;
    }
    if (e.k === 'btn') {
      if (!e.text) return '';
      return `<div class="mbw"><button class="mb" form="wf" type="submit" style="background:${e.bg};border:${e.bd};border-radius:${e.br};font-family:${fam(e.s.ff)};font-size:${Math.max(15, num(e.s.fs))}px;color:${btnColor(e)}">${esc(e.text)}</button></div>`;
    }
    if (e.k === 'input') {
      const hint = (e.ph || '') + (e.label || '') + (e.name || '');
      const nm = /mail/i.test(hint) ? 'email' : /phone|tel/i.test(hint) ? 'phone' : /name/i.test(hint) ? 'name' : e.tag === 'TEXTAREA' ? 'message' : (e.name || 'email');
      const st = `background:${e.bg};border:${e.bd};border-radius:${e.br};font-family:${fam(e.s.ff)};font-size:16px;color:${e.s.c}`;
      return `<div class="mbw">${e.tag === 'TEXTAREA' ? `<textarea class="mf" form="wf" name="${nm}" placeholder="${esc(e.ph)}" rows="4" style="${st}"></textarea>` : `<input class="mf" form="wf" type="${nm === 'email' ? 'email' : 'text'}" name="${nm}" placeholder="${esc(e.ph)}" aria-label="${esc(e.label || e.ph || nm)}" style="${st}">`}</div>`;
    }
    return '';
  };

  function list(els) {
    const cl = clusters(els), out = [];
    for (let i = 0; i < cl.length; i++) {
      const a = cl[i], b = cl[i + 1];
      const small = (c) => c.length >= 2 && c.every((e) => (e.k === 'svg' || e.k === 'text') && e.h <= 70 && e.w <= 400);
      if (b && small(a) && b.length === a.length && b.every((e) => (e.k === 'svg' || e.k === 'text') && e.h <= 90) && Math.min(...b.map((e) => e.y)) - Math.max(...a.map((e) => e.y + e.h)) < 70) {
        const as = [...a].sort((p, q) => p.x - q.x), bs = [...b].sort((p, q) => p.x - q.x);
        out.push(`<div class="mcols">${as.map((e, j) => `<div>${leaf(e)}${leaf(bs[j])}</div>`).join('')}</div>`); i++; continue;
      }
      out.push(group(a));
    }
    return out.join('');
  }

  function group(c) {
    if (c.length === 1) return c[0].k === 'box' ? '' : leaf(c[0]);
    // A box or wide picture with other things sitting on it becomes a container.
    const cands = c.filter((e) => (e.k === 'box' || ((e.k === 'img' || e.k === 'video') && e.w >= 588 && e.h >= 150)) && c.some((o) => o.k !== 'box' && centreIn(o, e)));
    const cont = cands.sort((p, q) => (q.k !== 'box') - (p.k !== 'box') || q.w * q.h - p.w * p.h)[0];
    if (cont) {
      const kids = c.filter((o) => centreIn(o, cont)), rest = c.filter((o) => o !== cont && !kids.includes(o));
      const before = rest.filter((o) => o.y < cont.y), after = rest.filter((o) => o.y >= cont.y);
      let style = `padding:22px 14px;`, inner = list(kids), extra = '';
      if (cont.k === 'box') {
        style += (cont.bg ? `background:${cont.bg};` : '') + (cont.bd ? `border:${cont.bd};` : '') + (cont.br && cont.br !== '0px' ? `border-radius:${cont.br};` : '');
      } else if (cont.k === 'img') {
        style += `background:url('${file(cont.key)}') center/cover;min-height:${Math.min(cont.h, 380)}px;`;
      } else {
        const poster = cont.poster ? ` poster="${up}assets/img/wix/${path.basename(cont.poster)}"` : '';
        extra = `<video src="${up}assets/img/wix/${path.basename(cont.file)}"${poster} autoplay muted loop playsinline preload="auto" class="mvbg"></video>`;
        style += `position:relative;min-height:${Math.min(cont.h, 380)}px;`;
      }
      return (before.length ? list(before) : '') + `<div class="mc" style="${style}">${extra}<div class="mci">${inner}</div></div>` + (after.length ? list(after) : '');
    }
    // Pictures that sit side by side go two to a row; everything else follows in reading order.
    const sorted = [...c].sort((p, q) => p.y - q.y || p.x - q.x);
    const imgs = sorted.filter((e) => e.k === 'img' && e.w < 600 && e.w >= 120 && e.h >= 120);
    if (imgs.length >= 2 && imgs.every((e) => Math.abs(e.y - imgs[0].y) < 40)) {
      const others = sorted.filter((e) => !imgs.includes(e));
      return `<div class="mgrid">${imgs.map(leaf).join('')}</div>` + others.map(leaf).join('');
    }
    return sorted.map(leaf).join('');
  }

  const bodyEls = cap.els.filter((e) => e.y >= 192 && e.y < H - 110 && e.k !== 'link');
  const logo = cap.els.find((e) => e.k === 'img' && e.y < 100 && e.w > 150 && e.w < 300);
  const links = nav.map(([h, t]) => `<a href="${h}">${esc(t)}</a>`).join('');
  const header = `<header class="mh">${logo ? `<a href="${up || './'}"><img src="${file(logo.key)}" alt="Tregoning Maintenance"></a>` : ''}<details class="mnav"><summary aria-label="Menu">&#9776;</summary><nav>${links}</nav></details></header>
<div class="mcall"><a href="tel:+971585851190">058 585 1190</a><a href="mailto:fixit@tregoningmaintenance.com">fixit@tregoningmaintenance.com</a></div>`;
  const footer = `<footer class="mfoot"><div class="mfl"><strong>Quick Links</strong><a href="${up || './'}">Home</a><a href="${up}our-services/">Our services</a><a href="${up}get-a-quote/">Connect with Us</a></div>
<div class="mfs"><a href="https://www.facebook.com/tregmaint/">Facebook</a><a href="https://www.instagram.com/tregoningmaint/">Instagram</a></div>
<p>&copy;2026 by Tregoning Maintenance.<br>Trade Licence No. 926541</p><a href="#top" class="mtop">Back to Top</a></footer>`;
  return `<div class="pgm" id="top">${header}${list(bodyEls)}${footer}</div>`;
}
