/* Salle en 3D : repris du configurateur de salle, dessiné à la demande. */
(function () {
  'use strict';
  const T = window.THREE, C = window.Calc;
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));

  // fenêtres de sources factices, pour un mur et des écrans crédibles sans image importée
  const TEINTES = ['#24557d', '#2f6f62', '#6a4f86', '#8a5a2c', '#33556b', '#4c6a39'];
  function mosaique(cx, w, h, n) {
    cx.fillStyle = '#0c1822'; cx.fillRect(0, 0, w, h); if (!n) return;
    let col = Math.max(1, Math.round(Math.sqrt(n * (w / h) / (16 / 9)))); col = Math.min(col, n);
    const lig = Math.ceil(n / col), p = Math.max(2, w / 400);
    for (let i = 0; i < n; i++) {
      const j = Math.floor(i / col), nc = j === lig - 1 ? n - j * col : col, W = w / nc, H = h / lig, x = (i - j * col) * W + p, y = j * H + p, a = W - 2 * p, b = H - 2 * p;
      cx.save(); cx.beginPath(); cx.rect(x, y, a, b); cx.clip(); cx.fillStyle = TEINTES[i % 6]; cx.fillRect(x, y, a, b);
      cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.fillStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = Math.max(1, b / 60);
      if (i % 3 === 0) { cx.beginPath(); for (let k = 0; k <= 24; k++) { const X = x + a * k / 24, Y = y + b * (0.6 - 0.18 * Math.sin(k * 0.8 + i) - 0.08 * Math.sin(k * 2.1)); k ? cx.lineTo(X, Y) : cx.moveTo(X, Y); } cx.stroke(); }
      else if (i % 3 === 1) for (let k = 0; k < 7; k++) { const q = b * (0.2 + 0.45 * Math.abs(Math.sin(k * 1.7 + i))); cx.fillRect(x + a * (0.1 + k * 0.12), y + b * 0.88 - q, a * 0.07, q); }
      else { cx.globalAlpha = 0.45; for (let k = 0; k < 5; k++) { cx.beginPath(); cx.moveTo(x, y + b * (0.1 + k * 0.22)); cx.lineTo(x + a, y + b * (0.25 * k + 0.2 * Math.sin(k + i))); cx.stroke(); cx.beginPath(); cx.moveTo(x + a * k * 0.25, y); cx.lineTo(x + a * (k * 0.2 + 0.15), y + b); cx.stroke(); } }
      cx.restore();
    }
  }
  const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
  const bruit = (cx, n, a) => { const d = cx.getImageData(0, 0, n, n), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = (Math.random() - 0.5) * a; p[i] += v; p[i + 1] += v; p[i + 2] += v; } cx.putImageData(d, 0, 0); };
  const TEX = {
    sol: (c, n) => { c.fillStyle = '#6d747b'; c.fillRect(0, 0, n, n); const h = n / 2; for (let i = 0; i < 4; i++) { c.fillStyle = `hsl(210,8%,${66 + (i * 7) % 5}%)`; c.fillRect((i % 2) * h + 2, (i >> 1) * h + 2, h - 4, h - 4); } bruit(c, n, 14); },
    paroi: (c, n) => { c.fillStyle = '#cfd4d9'; c.fillRect(0, 0, n, n); bruit(c, n, 10); },
    bois: (c, n) => { c.fillStyle = '#c8a27a'; c.fillRect(0, 0, n, n); for (let i = 0; i < 130; i++) { const y = Math.random() * n; c.strokeStyle = `rgba(90,60,35,${Math.random() * 0.22})`; c.beginPath(); c.moveTo(0, y); c.lineTo(n, y + Math.random() * 6 - 3); c.stroke(); } }
  };

  window.Scene3D = function (cv, { deplace, choisit }) {
    const ren = new T.WebGLRenderer({ canvas: cv, antialias: true }); // lève une erreur sans WebGL : gérée par l'appelant
    ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 0.78; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.setClearColor(0xdfe5ea);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, 0.1, 200), cache = {};
    scene.add(new T.HemisphereLight(0xffffff, 0x667788, 0.28));
    { const e = new T.Scene(); e.add(new T.Mesh(new T.BoxGeometry(24, 10, 24), new T.MeshBasicMaterial({ color: 0x8a929a, side: T.BackSide })));
      for (let i = 0; i < 4; i++) { const l = new T.Mesh(new T.BoxGeometry(6, 0.1, 1.2), new T.MeshBasicMaterial({ color: new T.Color(7, 7, 7) })); l.position.set((i - 1.5) * 5.5, 4.9, 0); e.add(l); }
      const pm = new T.PMREMGenerator(ren); scene.environment = pm.fromScene(e, 0.03).texture; pm.dispose(); }
    let aff, res, salle, mur, postes, plafond, sel = null, attente = 0, imageSrc = null, image = null, ratio = 1;
    const o = { th: 0.55, ph: 1.12, d: 15 }, cible = new T.Vector3(0, 1.1, 0);
    const demande = () => { if (!attente) attente = requestAnimationFrame(() => { attente = 0; rendu(); }); };
    function rendu() {
      if (!aff) return;
      const r = o.d * Math.sin(o.ph);
      cam.position.set(cible.x + r * Math.sin(o.th), cible.y + o.d * Math.cos(o.ph), cible.z + r * Math.cos(o.th)); cam.lookAt(cible);
      if (plafond) plafond.visible = cam.position.y < aff.salle.H;
      ren.render(scene, cam);
    }
    function taille() { const b = cv.parentElement.getBoundingClientRect(); if (!b.width || !b.height) return; ratio = b.width / b.height; ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setSize(b.width, b.height, false); cam.aspect = ratio; cam.updateProjectionMatrix(); demande(); }
    new ResizeObserver(taille).observe(cv.parentElement);
    const libere = g => { if (!g) return; scene.remove(g); g.traverse(x => { x.geometry?.dispose(); for (const m of [].concat(x.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); } }); };
    function tex(k, rx, ry) { cache[k] ||= toile(256, 256, c => TEX[k](c, 256)); const t = new T.CanvasTexture(cache[k]); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.repeat.set(rx, ry); return t; }

    function faitSalle() {
      libere(salle); salle = new T.Group(); const { W, L, H } = aff.salle;
      const plan = (w, h, k, r) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex(k, w / 1.2, h / 1.2), roughness: r })); q.receiveShadow = true; salle.add(q); return q; };
      plan(W, L, 'sol', 0.4).rotation.x = -Math.PI / 2;
      plan(W, H, 'paroi', 0.9).position.set(0, H / 2, -L / 2);
      for (const c of [-1, 1]) { const q = plan(L, H, 'paroi', 0.9); q.rotation.y = -c * Math.PI / 2; q.position.set(c * W / 2, H / 2, 0); }
      const ar = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W, H, L)), new T.LineBasicMaterial({ color: 0x5d6a77 })); ar.position.y = H / 2; salle.add(ar);
      plafond = new T.Group(); const lum = new T.MeshBasicMaterial({ color: 0xfff6e8, toneMapped: false }), nx = borne(Math.floor(W / 3), 1, 12), nz = borne(Math.floor(L / 3), 1, 12);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = new T.Mesh(new T.BoxGeometry(1.2, 0.04, 0.6), lum); q.position.set((i - (nx - 1) / 2) * 3, H - 0.02, (j - (nz - 1) / 2) * 3); plafond.add(q); }
      salle.add(plafond);
      const sp = new T.SpotLight(0xfff0dc, 0.75, 0, Math.PI / 2.4, 0.9, 1); sp.position.set(0, H + 3, L * 0.12); sp.target.position.set(0, 0, L * 0.05); sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); sp.shadow.bias = -0.0004; sp.shadow.radius = 4; salle.add(sp, sp.target); scene.add(salle);
    }
    function faitMur() {
      libere(mur); mur = new T.Group(); const g = res.geo, m = aff.mur, cw = 2048, ch = borne(Math.round(cw * g.H / g.W), 64, 2048);
      const t = new T.CanvasTexture(toile(cw, ch, c => { if (image) { const k = Math.max(cw / image.width, ch / image.height), w = image.width * k, h = image.height * k; c.drawImage(image, (cw - w) / 2, (ch - h) / 2, w, h); } else mosaique(c, cw, ch, m.sources); }));
      t.encoding = T.sRGBEncoding; t.anisotropy = 8;
      const cadre = new T.MeshStandardMaterial({ color: 0x14171b, metalness: 0.6, roughness: 0.4 }), dalle = new T.MeshBasicMaterial({ map: t, toneMapped: false });
      for (let j = 0; j < m.rows; j++) for (let i = 0; i < m.cols; i++) {
        const q = new T.Group(), f = new T.Mesh(new T.BoxGeometry(g.w + g.b, g.h + g.b, C.EP), cadre); f.position.z = -C.EP / 2;
        const geo = new T.PlaneGeometry(g.w, g.h), uv = geo.attributes.uv, u0 = i * (g.w + g.b) / g.W, v0 = 1 - (j * (g.h + g.b) + g.h) / g.H;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * g.w / g.W, v0 + uv.getY(k) * g.h / g.H);
        const e = new T.Mesh(geo, dalle); e.position.z = 0.002; q.add(f, e);
        const y = m.bas + (m.rows - 1 - j) * (g.h + g.b) + g.h / 2, k = i - (m.cols - 1) / 2, a = m.courbe ? k * (g.w + g.b) / m.rayon : 0;
        if (m.courbe) { q.position.set(m.rayon * Math.sin(a), y, g.z0 + m.rayon * (1 - Math.cos(a))); q.rotation.y = -a; } else q.position.set(k * (g.w + g.b), y, g.z0);
        mur.add(q);
      }
      const l = new T.PointLight(0x7fb2de, 0.7, 14, 2); l.position.set(0, m.bas + g.H / 2, g.z0 + 1.3); mur.add(l); scene.add(mur);
    }
    function fait1(p, place, n) {
      const g = new T.Group(), dw = place.w, bois = new T.MeshStandardMaterial({ map: tex('bois', 1, 1), roughness: 0.6 }), noir = new T.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.5, metalness: 0.3 }), tissu = new T.MeshStandardMaterial({ color: 0x2b3138, roughness: 0.95 });
      const boite = (w, h, d, m, x, y, z) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); };
      boite(dw, 0.04, C.PROF, bois, 0, 0.74, 0); for (const c of [-1, 1]) boite(0.04, 0.72, C.PROF - 0.1, bois, c * (dw / 2 - 0.04), 0.36, 0);
      let y = 0.86;
      for (const r of C.rangeesEcrans(p)) {
        const t = r.map(C.tailleEcran); let x = -(t.reduce((a, b) => a + b[0], 0) + (r.length - 1) * 0.015) / 2;
        r.forEach((e, i) => {
          const [w, h] = t[i], cx = x + w / 2; if (y < 0.9) boite(0.06, 0.12, 0.06, noir, cx, 0.81, -0.1); else boite(0.05, 0.2, 0.04, noir, cx, y - 0.05, -0.13);
          boite(w, h, 0.03, noir, cx, y + h / 2, -0.1);
          const tx = new T.CanvasTexture(toile(256, Math.max(32, Math.round(256 * h / w)), c => mosaique(c, c.canvas.width, c.canvas.height, Math.min(e.sources, 16)))); tx.encoding = T.sRGBEncoding;
          const q = new T.Mesh(new T.PlaneGeometry(w - 0.012, h - 0.012), new T.MeshBasicMaterial({ map: tx, toneMapped: false })); q.position.set(cx, y + h / 2, -0.083); g.add(q); x += w + 0.015;
        });
        y += Math.max(...t.map(q => q[1])) + 0.02;
      }
      boite(0.5, 0.07, 0.5, tissu, 0, 0.46, 0.75); boite(0.5, 0.55, 0.07, tissu, 0, 0.78, 1); boite(0.05, 0.4, 0.05, noir, 0, 0.24, 0.75); boite(0.45, 0.03, 0.45, noir, 0, 0.04, 0.75);
      const an = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(dw + 0.1, 0.02, 1.6)), new T.LineBasicMaterial({ color: 0x0b5cab })); an.position.set(0, 0.02, 0.33); an.visible = n === sel; g.userData.anneau = an; g.add(an);
      g.traverse(q => { q.userData.n = n; }); g.position.set(place.x, 0, place.z); return g;
    }
    function faitPostes() { libere(postes); postes = new T.Group(); res.places.forEach((p, n) => { if (p.ok) postes.add(fait1(aff.postes[p.t], p, n)); }); scene.add(postes); }
    const choisir = n => { sel = n; postes.children.forEach(g => { g.userData.anneau.visible = g.userData.n === n; }); choisit(n == null ? null : res.places[n]); demande(); };

    const avant = {};
    function maj(a, r) {
      const neuf = aff?.id !== a.id; aff = a; res = r; if (neuf) sel = null;
      const change = (k, v) => { const j = JSON.stringify(v); if (avant[k] === j) return false; avant[k] = j; return true; };
      if (change('salle', a.salle)) faitSalle();
      if (imageSrc !== a.image) { imageSrc = a.image; image = null; avant.mur = ''; if (a.image) { const im = new Image(); im.onload = () => { if (imageSrc === a.image) { image = im; faitMur(); demande(); } }; im.src = a.image; } }
      if (change('mur', [a.mur, r.geo])) faitMur();
      if (change('postes', [a.postes, r.places])) { if (sel >= r.places.length) sel = null; faitPostes(); }
      if (neuf) vue('angle'); else demande();
    }
    function vue(v) {
      const { W, L, H } = aff.salle, tan = Math.tan(Math.PI / 8), cadre = (w, h) => Math.max(h / 2 / tan, w / 2 / tan / ratio) * 1.12;
      cible.set(0, 1.1, 0);
      if (v === 'dessus') { cible.set(0, 0, 0); Object.assign(o, { th: 0, ph: 0.002, d: cadre(W, L) + H }); }
      else if (v === 'face') { cible.set(0, H / 2, -L / 2); Object.assign(o, { th: 0, ph: Math.PI / 2 - 0.02, d: Math.min(L * 0.95, cadre(W, H)) }); }
      else { cible.set(0, 0, L * 0.1); Object.assign(o, { th: 0.55, ph: 1.0, d: cadre(W + L * 0.55, H + L * 0.75) }); }
      demande();
    }
    // image fixe, indépendante de la taille de l'écran et de la vue en cours
    function capture(v, w = 1600, h = 900) {
      const garde = { ...o }, c0 = cible.clone(), r0 = ratio, s0 = sel;
      ren.setPixelRatio(1); ren.setSize(w, h, false); ratio = w / h; cam.aspect = ratio; cam.updateProjectionMatrix();
      if (v) vue(v); if (s0 != null) postes.children.forEach(g => { g.userData.anneau.visible = false; });
      rendu(); const url = cv.toDataURL('image/png');
      if (s0 != null) postes.children.forEach(g => { g.userData.anneau.visible = g.userData.n === s0; });
      Object.assign(o, garde); cible.copy(c0); ratio = r0; cam.aspect = ratio; cam.updateProjectionMatrix(); taille(); return url;
    }
    // souris
    const rayon = new T.Raycaster(), pt = new T.Vector2(), sol = new T.Plane(new T.Vector3(0, 1, 0), 0); let mode = null, der, dec, bouge;
    const vise = e => { const b = cv.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); rayon.setFromCamera(pt, cam); return rayon.ray.intersectPlane(sol, new T.Vector3()); };
    cv.addEventListener('pointerdown', e => {
      if (!postes) return; cv.setPointerCapture(e.pointerId); const p = vise(e), h = rayon.intersectObjects(postes.children, true)[0]; der = [e.clientX, e.clientY]; bouge = false;
      if (h) { const n = h.object.userData.n; choisir(n); const g = postes.children.find(q => q.userData.n === n); dec = p ? [g.position.x - p.x, g.position.z - p.z] : [0, 0]; mode = g; } else { choisir(null); mode = 'orbite'; }
    });
    cv.addEventListener('pointermove', e => {
      if (!mode) return;
      if (mode === 'orbite') { o.th -= (e.clientX - der[0]) * 0.006; o.ph = borne(o.ph - (e.clientY - der[1]) * 0.005, 0.002, 1.55); der = [e.clientX, e.clientY]; }
      else { if (!bouge && Math.hypot(e.clientX - der[0], e.clientY - der[1]) < 4) return; bouge = true; const p = vise(e), q = res.places[mode.userData.n], mx = Math.max(0, aff.salle.W / 2 - q.w / 2); if (p) { const x = borne(p.x + dec[0], -mx, mx); mode.position.set(x, 0, borne(p.z + dec[1], C.face(aff, res.geo, x) + C.PROF / 2 + 0.05, aff.salle.L / 2 - C.FOND)); } }
      demande();
    });
    const fin = () => { const g = mode; mode = null; if (g && g !== 'orbite' && bouge) deplace(g.userData.n, g.position.x, g.position.z); };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => { e.preventDefault(); o.d = borne(o.d * (1 + Math.sign(e.deltaY) * 0.08), 2, 120); demande(); }, { passive: false });
    return { maj, vue: v => { vue(v); }, capture, taille, choisir };
  };
})();
