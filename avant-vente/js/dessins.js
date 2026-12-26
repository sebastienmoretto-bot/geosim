/* Dessins SVG autonomes (écran, export et PDF) : mur coté et schéma d'architecture. */
(function (root) {
  'use strict';
  const { nf, s, RES } = root.Calc || require('./calc.js');
  const INK = '#17222d', MUT = '#566472', LINE = '#aab6c1', CO = { hdmi: '#6b4fa0', usb: '#1c84c6', net: '#4d6275' };
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const coupe = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
  const f = n => +n.toFixed(2);
  const T = (x, y, t, o = {}) => `<text x="${f(x)}" y="${f(y)}" font-size="${o.z || 15}" font-weight="${o.b ? 600 : 400}" fill="${o.c || INK}" text-anchor="${o.a || 'middle'}"${o.r ? ` transform="rotate(-90 ${f(x)} ${f(y)})"` : ''}>${esc(t)}</text>`;
  const R = (x, y, w, h, fill, plus = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${plus}/>`;
  const svg = (w, h, titre, corps) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${Math.ceil(h)}" width="${w}" height="${Math.ceil(h)}" role="img" aria-label="${esc(titre)}" font-family="Segoe UI, Helvetica, Arial, sans-serif">${R(0, 0, w, Math.ceil(h), '#fff')}${corps}</svg>`;
  const resNom = e => e.res === 'perso' ? `${e.w} × ${e.h}` : RES[e.res][0];

  // ---- Mur vu de face, à l'échelle, posé dans la hauteur de la salle
  function mur(aff, r) {
    const m = r.mur, bas = aff.mur.bas, Hs = aff.salle.H, VW = 1200, mg = 130, haut = Math.max(Hs, m.haut);
    const lt = m.W + 1.2, k = Math.min((VW - 2 * mg) / lt, 520 / haut), sol = 90 + haut * k, x0 = (VW - lt * k) / 2, y0 = sol - m.haut * k;
    const w = m.W * k, h = m.H * k, dw = m.dalle.w / 1000 * k, dh = m.dalle.h / 1000 * k, b = aff.mur.bord / 1000 * k;
    let o = '';
    const cote = (x1, y1, x2, y2, t, vert) => {
      const c = vert ? `M${f(x1 - 6)} ${f(y1)}h12M${f(x1 - 6)} ${f(y2)}h12` : `M${f(x1)} ${f(y1 - 6)}v12M${f(x2)} ${f(y1 - 6)}v12`;
      return `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}${c}" stroke="${MUT}" stroke-width="1.5" fill="none"/>` + (vert ? T(x1 - 10, (y1 + y2) / 2, t, { r: 1, b: 1, z: 17 }) : T((x1 + x2) / 2, y1 - 10, t, { b: 1, z: 17 }));
    };
    o += `<path d="M40 ${f(sol)}H${VW - 40}" stroke="${INK}" stroke-width="2"/><path d="M40 ${f(sol - Hs * k)}H${VW - 40}" stroke="${LINE}" stroke-width="1.5" stroke-dasharray="8 6"/>` + T(VW - 40, sol - Hs * k - 8, `Plafond ${nf(Hs, 2)} m`, { a: 'end', c: MUT }) + T(VW - 40, sol + 22, 'Sol', { a: 'end', c: MUT });
    o += R(x0 - 2, y0 - 2, w + 4, h + 4, '#0f151b');
    for (let j = 0; j < aff.mur.rows; j++) for (let i = 0; i < aff.mur.cols; i++) {
      const x = x0 + i * (dw + b), y = y0 + j * (dh + b);
      o += R(x, y, dw, dh, '#dfe8f0', `stroke="#0f151b" stroke-width="${f(Math.max(0.6, b))}"`);
      if (dw > 34 && dh > 20) o += T(x + dw / 2, y + dh / 2 + 5, String.fromCharCode(65 + j) + (i + 1), { c: MUT, z: Math.min(15, dh / 3) });
    }
    o += cote(x0, y0 - 24, x0 + w, y0 - 24, `${nf(m.W, 3)} m${aff.mur.courbe ? ' développés' : ''}`) + cote(x0 - 30, y0, x0 - 30, y0 + h, `${nf(m.H, 3)} m`, 1);
    if (bas * k > 14) o += cote(x0 - 30, y0 + h, x0 - 30, sol, bas * k > 50 ? `${nf(bas, 2)} m` : '', 1) + (bas * k > 50 ? '' : T(x0 - 44, sol - bas * k / 2 + 5, `${nf(bas, 2)} m`, { a: 'end', b: 1, z: 15 }));
    // silhouette de 1,75 m pour l'échelle
    const px = x0 + (m.W + 0.8) * k, u = 1.75 * k;
    o += `<g fill="${LINE}"><circle cx="${f(px)}" cy="${f(sol - u * 0.93)}" r="${f(u * 0.07)}"/><path d="M${f(px - u * 0.12)} ${f(sol - u * 0.8)}q${f(u * 0.12)} ${f(-u * 0.06)} ${f(u * 0.24)} 0l${f(-u * 0.02)} ${f(u * 0.38)}h${f(-u * 0.03)}l${f(-u * 0.01)} ${f(u * 0.42)}h${f(-u * 0.12)}l${f(-u * 0.01)} ${f(-u * 0.42)}h${f(-u * 0.03)}z"/></g>` + T(px, sol + 22, '1,75 m', { c: MUT });
    o += T(40, 36, `Mur d'images ${aff.mur.cols} × ${aff.mur.rows}`, { a: 'start', b: 1, z: 22 }) + T(40, 60, `${s(m.n, 'dalle')} ${m.dalle.nom}, ${m.rx} × ${m.ry} px`, { a: 'start', c: MUT });
    return svg(VW, sol + 50, "Mur d'images coté", o);
  }

  // ---- Schéma d'architecture
  const GL = {
    pc: '<rect x="-11" y="-16" width="22" height="32" rx="2"/><path d="M-6-9H6M-6-3H6"/><circle cy="8" r="2.5"/>',
    cam: '<path d="M-17-9H7V9H-17zM7-3 17-9V9L7 3"/>',
    vdi: '<path d="M-9 11a8 8 0 0 1 0-16A11 11 0 0 1 11-6A8.5 8.5 0 0 1 11 11z"/>',
    web: '<circle r="15"/><path d="M-15 0H15M0-15C-9-6-9 6 0 15C9 6 9-6 0-15"/>',
    app: '<rect x="-18" y="-8" width="36" height="16" rx="2"/><path d="M-12 0h12"/><circle cx="11" r="2"/>',
    srv: '<rect x="-16" y="-16" width="32" height="14" rx="2"/><rect x="-16" y="2" width="32" height="14" rx="2"/><path d="M-9-9h10M-9 9h10"/>'
  };
  const NW = 218, NH = 74;
  const noeud = (x, y, ic, t, sub, n, app) => `<g data-noeud="${esc(t)}" data-nb="${n}">${R(x - NW / 2, y - NH / 2, NW, NH, app ? '#eef3f8' : '#fff', `stroke="${app ? INK : LINE}" stroke-width="1.5" rx="6"`)}<g transform="translate(${x - NW / 2 + 32} ${y})" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${GL[ic]}</g>${T(x - NW / 2 + 62, y - 5, t, { a: 'start', b: 1, z: 16 })}${T(x - NW / 2 + 62, y + 17, sub, { a: 'start', c: MUT, z: 14 })}</g>` + pastille(x + NW / 2 - 4, y - NH / 2, n);
  function pastille(x, y, n) { const t = '× ' + nf(n), w = 20 + t.length * 8.5; return R(x - w / 2, y - 13, w, 26, INK, 'rx="13"') + T(x, y + 5.5, t, { c: '#fff', b: 1 }); }
  const lien = (d, t) => `<path d="${d}" fill="none" stroke="${CO[t]}" stroke-width="2.5"${t === 'net' ? ' stroke-dasharray="8 5"' : ''}/>`;
  const etiq = (x, y, t, c) => T(x, y, t, { c: CO[c], z: 14, b: 1 });

  function schema(aff, r) {
    const X = { s: 140, e: 460, n: 690, d: 920, a: 1235 }, bar = 56, haut = 90, so = aff.sources, eq = r.eq;
    const g = [];
    if (so.pc) g.push('pc'); if (so.cam) g.push('cam'); if (so.vdi) g.push('vdi'); if (so.web) g.push('web');
    const d = [{ mur: 1, h: 210 }, ...aff.postes.map((p, i) => ({ p, c: r.postes[i], h: p.ecrans.length > 4 ? 170 : 140 }))];
    const hg = g.length * 120, hd = d.reduce((a, x) => a + x.h, 0), H = Math.max(hg, hd, 240), nl = X.n - bar / 2, nr = X.n + bar / 2;
    let o = '', y = haut + (H - hg) / 2 + 60; const Y = {};
    for (const k of g) { Y[k] = y; y += 120; }
    if (!g.length) o += T(X.s, haut + H / 2, 'Aucune source saisie', { c: MUT });
    const Lg = X.s + NW / 2, Le = X.e - NW / 2, Re = X.e + NW / 2;
    if (so.pc) {
      const u = Y.pc, xm = (Lg + Le) / 2;
      o += lien(`M${Lg} ${u - 10}H${Le}`, 'hdmi') + lien(`M${Lg} ${u + 14}H${Le}`, 'usb') + lien(`M${Re} ${u}H${nl}`, 'net');
      o += etiq(xm, u - 18, `${nf(so.pc * so.hdmi)} HDMI`, 'hdmi') + etiq(xm, u + 32, `${nf(so.pc)} USB`, 'usb');
      o += noeud(X.s, u, 'pc', 'PC', s(so.hdmi, 'sortie') + ' HDMI', so.pc) + noeud(X.e, u, 'app', 'Encodeur', 'NGS-D440', eq.enc, 1);
    }
    if (so.cam) o += lien(`M${Lg} ${Y.cam}H${nl}`, 'net') + noeud(X.s, Y.cam, 'cam', 'Caméras', 'Flux IP', so.cam);
    const pw = ['vdi', 'web'].filter(k => so[k]);
    if (pw.length) {
      const yp = pw.reduce((a, k) => a + Y[k], 0) / pw.length;
      for (const k of pw) o += lien(eq.pass ? `M${Lg} ${Y[k]}H${(Lg + Le) / 2}V${yp}H${Le}` : `M${Lg} ${Y[k]}H${nl}`, 'net') + noeud(X.s, Y[k], k, k === 'vdi' ? 'Sessions VDI' : 'Pages web', k === 'vdi' ? 'RDP, VNC' : 'HTTPS', so[k]);
      if (eq.pass) o += lien(`M${Re} ${yp}H${nl}`, 'net') + noeud(X.e, yp, 'app', 'Passerelle', 'VDI et web', eq.pass, 1);
    }
    // réseau et serveur
    const ys = haut + H + 85;
    o += lien(`M${X.n} ${haut + H}V${ys - NH / 2}`, 'net') + R(nl, haut, bar, H, INK, 'rx="6"') + T(X.n + 6, haut + H / 2, 'Réseau IP', { c: '#fff', b: 1, z: 18, r: 1 });
    o += noeud(X.n, ys, 'srv', 'Serveur', 'Barco CTRL', eq.srv, 1);
    // décodage et affichage
    y = haut + (H - hd) / 2;
    const Ld = X.d - NW / 2, Rd = X.d + NW / 2;
    for (const q of d) {
      const c = y + q.h / 2, nb = q.mur ? eq.decMur : q.c.dec;
      o += lien(`M${nr} ${c}H${Ld}`, 'net');
      if (q.mur) {
        const a = r.mur.W / r.mur.H, w = Math.min(230, 120 * a), h = w / a, x = X.a - w / 2;
        o += lien(`M${Rd} ${c}H${x}`, 'hdmi') + etiq((Rd + Math.min(x, X.a - 115)) / 2, c - 10, `${nf(r.mur.n)} HDMI`, 'hdmi') + R(x, c - h / 2, w, h, '#0f151b');
        const cw = w / aff.mur.cols, ch = h / aff.mur.rows;
        for (let j = 0; j < aff.mur.rows; j++) for (let i = 0; i < aff.mur.cols; i++) o += R(x + i * cw + 1, c - h / 2 + j * ch + 1, Math.max(1, cw - 2), Math.max(1, ch - 2), '#cfe0ee');
        o += T(X.a, c - h / 2 - 14, "Mur d'images", { b: 1, z: 16 }) + T(X.a, c + h / 2 + 22, `${aff.mur.cols} × ${aff.mur.rows} dalles, ${r.mur.rx} × ${r.mur.ry} px`, { c: MUT, z: 14 });
      } else {
        const e = q.p.ecrans, n = e.length, col = Math.min(n, n > 4 ? Math.ceil(n / 2) : 4), lg = Math.ceil(n / col), uw = 40, uh = 25, w = col * uw, h = lg * uh, x = X.a - w / 2, t = c - h / 2 - 4;
        o += lien(`M${Rd} ${c - 8}H${x}`, 'hdmi') + lien(`M${Rd} ${c + 12}H${x}`, 'usb') + etiq((Rd + X.a - 80) / 2, c - 16, `${nf(n * q.p.nb)} HDMI`, 'hdmi') + etiq((Rd + X.a - 80) / 2, c + 30, `${nf(q.p.nb)} USB`, 'usb');
        o += R(x - 8, t, w + 16, h + 6, '#fff');
        e.forEach((_, i) => { o += R(x + i % col * uw + 2, t + Math.floor(i / col) * uh + 1, uw - 4, uh - 4, '#cfe0ee', `stroke="${INK}" stroke-width="1.5"`); });
        o += `<path d="M${f(x - 12)} ${f(t + h + 5)}h${w + 24}" stroke="${INK}" stroke-width="4"/>`;
        const fmt = [...new Set(e.map(resNom))].join(' et ');
        o += `<g data-poste="${q.p.nb}">${T(X.a, t - 12, coupe(q.p.nom || 'Poste', 26), { b: 1, z: 16 })}</g>` + T(X.a, t + h + 28, coupe(`${s(n, 'écran')} ${fmt}`, 38), { c: MUT, z: 14 }) + pastille(X.a + Math.max(w / 2 + 38, 75), c, q.p.nb);
      }
      o += noeud(X.d, c, 'app', 'Décodeur', 'SAN-050', nb, 1);
      y += q.h;
    }
    for (const [x, t] of [[X.s, 'Sources'], [X.e, 'Encodage'], [X.n, 'Réseau'], [X.d, 'Décodage'], [X.a, 'Affichage']]) o += T(x, 44, t, { b: 1, z: 20, c: MUT });
    [['hdmi', 'HDMI'], ['usb', 'USB (clavier, souris)'], ['net', 'Réseau IP']].forEach(([t, l], i) => { const yl = ys - 24 + i * 25; o += lien(`M${X.s - NW / 2} ${yl}h44`, t) + T(X.s - NW / 2 + 56, yl + 5, l, { a: 'start', z: 14 }); });
    return svg(1400, ys + 70, "Schéma d'architecture Barco CTRL", o);
  }
  root.Dessins = { mur, schema, esc, resNom };
  if (typeof module !== 'undefined') module.exports = root.Dessins;
})(typeof window !== 'undefined' ? window : globalThis);
