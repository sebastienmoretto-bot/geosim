/* Barco CTRL — calculateur de licences : interface */
(function () {
  'use strict';
  var C = window.CtrlCalc;
  var STORE = 'ctrl-licences-v1';
  var RES = C.RESOLUTIONS;
  var nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var uid = function () { return Math.random().toString(36).slice(2, 9); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function screenOf(resId, sources) {
    var r = RES.find(function (x) { return x.id === resId; }) || RES[1];
    return { id: uid(), res: r.id, w: r.w || 1920, h: r.h || 1080, sources: sources };
  }
  function example() {
    return {
      project: '',
      ref: { w: 1920, h: 1080 },
      postes: [
        { id: uid(), name: 'Poste opérateur', count: 4, screens: [screenOf('fhd', 4), screenOf('fhd', 4), screenOf('fhd', 1)] },
        { id: uid(), name: 'Poste superviseur', count: 1, screens: [screenOf('uhd', 9), screenOf('qhd', 4)] }
      ],
      walls: [
        { id: uid(), name: 'Mur principal', cols: 4, rows: 2, res: 'fhd', w: 1920, h: 1080, sources: 12 }
      ]
    };
  }

  var state;
  try { state = JSON.parse(localStorage.getItem(STORE)); } catch (e) { state = null; }
  if (!state || !Array.isArray(state.postes)) state = example();
  if (!state.ref) state.ref = { w: 1920, h: 1080 };
  if (!state.walls) state.walls = [];

  var save = function () { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* stockage indisponible */ } };
  var findPoste = function (id) { return state.postes.find(function (p) { return p.id === id; }); };
  var findWall = function (id) { return state.walls.find(function (w) { return w.id === id; }); };
  var resLabel = function (s) {
    var r = RES.find(function (x) { return x.id === s.res; });
    return r && r.id !== 'custom' ? r.label : (C.int(s.w) + '×' + C.int(s.h));
  };

  /* ---------- Icônes ---------- */
  var ICON = {
    trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4"/></svg>',
    copy: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M3 10.5V3.5A1 1 0 0 1 4 2.5h6.5"/></svg>',
    x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
  };

  /* ---------- Composants ---------- */
  function stepper(bind, value, min, label) {
    return '<div class="stepper">' +
      '<button type="button" data-act="step" data-bind="' + bind + '" data-d="-1" aria-label="Diminuer ' + esc(label) + '">−</button>' +
      '<input type="number" inputmode="numeric" min="' + min + '" value="' + C.int(value, min) + '" data-bind="' + bind + '" aria-label="' + esc(label) + '">' +
      '<button type="button" data-act="step" data-bind="' + bind + '" data-d="1" aria-label="Augmenter ' + esc(label) + '">+</button></div>';
  }
  function resSelect(bind, current, label) {
    return '<select data-bind="' + bind + '" aria-label="' + esc(label) + '">' + RES.map(function (r) {
      var txt = r.id === 'custom' ? r.label + '…' : r.label + ' — ' + r.w + '×' + r.h;
      return '<option value="' + r.id + '"' + (r.id === current ? ' selected' : '') + '>' + txt + '</option>';
    }).join('') + '</select>';
  }
  function customRes(prefix, obj) {
    if (obj.res !== 'custom') return '';
    return '<div class="custom-res"><input type="number" min="1" value="' + C.int(obj.w) + '" data-bind="' + prefix + ':w" aria-label="Largeur en pixels"><span>×</span>' +
      '<input type="number" min="1" value="' + C.int(obj.h) + '" data-bind="' + prefix + ':h" aria-label="Hauteur en pixels"><span>px</span></div>';
  }

  // Grille de sources adaptée au format de la zone
  function tileGrid(n, aspect, max) {
    n = C.int(n);
    if (!n) return '<div class="tiles empty">Aucune source</div>';
    var cols = Math.max(1, Math.ceil(Math.sqrt(n * aspect / (16 / 9))));
    cols = Math.min(cols, n);
    var rows = Math.ceil(n / cols);
    var shown = Math.min(n, max), html = '';
    for (var i = 0; i < shown; i++) {
      if (i === shown - 1 && n > max) html += '<i class="more">+' + (n - max + 1) + '</i>';
      else html += '<i></i>';
    }
    if (n > max) { cols = Math.ceil(Math.sqrt(max * aspect / (16 / 9))); rows = Math.ceil(max / cols); }
    return '<div class="tiles" style="grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr)">' + html + '</div>';
  }
  function monitor(s) {
    var w = C.int(s.w, 1), h = C.int(s.h, 1), a = w / h;
    var bw = 190, bh = bw / a;
    if (bh > 100) { bh = 100; bw = bh * a; }
    return '<div class="monitor"><div class="bezel" style="width:' + Math.round(bw) + 'px;height:' + Math.round(bh) + 'px">' +
      tileGrid(s.sources, a, 36) + '<span class="res-tag">' + w + '×' + h + '</span></div><div class="stand"></div></div>';
  }
  // Fenêtres de sources calées sur la grille des dalles (chaque dalle est subdivisée si besoin)
  function wallSources(n, cols, rows) {
    n = C.int(n);
    if (!n) return '';
    var k = 1, m = 1;
    while (cols * k * rows * m < Math.min(n, 400)) { if (k <= m) k++; else m++; }
    var gc = cols * k, gr = rows * m, html = '';
    for (var i = 0; i < n && i < gc * gr; i++) {
      var c = i % cols, r = Math.floor(i / cols) % rows, sub = Math.floor(i / (cols * rows));
      var col = c * k + (sub % k) + 1, row = r * m + Math.floor(sub / k) + 1;
      html += '<i style="grid-column:' + col + ';grid-row:' + row + '"></i>';
    }
    return '<div class="tiles overlay-tiles" style="grid-template-columns:repeat(' + gc + ',1fr);grid-template-rows:repeat(' + gr + ',1fr)">' + html + '</div>';
  }
  function wallFrame(wl) {
    var cols = Math.max(1, C.int(wl.cols)), rows = Math.max(1, C.int(wl.rows));
    var a = (C.int(wl.w, 1) * cols) / (C.int(wl.h, 1) * rows);
    var fw = 460, fh = fw / a;
    if (fh > 220) { fh = 220; fw = fh * a; }
    var panels = '';
    for (var i = 0; i < cols * rows && i < 400; i++) panels += '<div class="panel"></div>';
    return '<div class="wall-frame" style="width:' + Math.round(fw) + 'px;height:' + Math.round(fh) + 'px;grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr)">' +
      panels + '<div class="overlay-wrap" style="position:absolute;inset:6px">' + wallSources(wl.sources, cols, rows) + '</div>' +
      '<span class="res-tag">' + cols + '×' + rows + ' · ' + C.int(wl.w) * cols + '×' + C.int(wl.h) * rows + '</span></div>';
  }

  /* ---------- Rendu ---------- */
  function posteFoot(p, r) {
    var parts = r.perScreen.map(function (x) { return nf.format(x); }).join(' + ') || '0';
    return '<span>HD par poste</span><span class="calc">' + parts + ' = ' + nf.format(r.hdRaw) + ' → <b>' + r.hdUnit + '</b></span>' +
      '<span>× ' + r.count + ' poste' + (r.count > 1 ? 's' : '') + '</span><span class="spacer"></span>' +
      '<span class="pill hd">' + r.hdTotal + ' HD out</span><span class="pill view">' + r.viewTotal + ' View</span>';
  }
  function wallFoot(r) {
    return '<span>HD du mur</span><span class="calc">' + r.tiles + ' dalle' + (r.tiles > 1 ? 's' : '') + ' × ' + nf.format(r.tileHd) + ' = ' + nf.format(r.hdRaw) + ' → <b>' + r.hdTotal + '</b></span>' +
      '<span class="spacer"></span><span class="pill hd">' + r.hdTotal + ' HD out</span><span class="pill view">' + r.viewTotal + ' View</span>';
  }

  function renderPostes() {
    var res = C.calcAll(state);
    var el = $('#postes');
    if (!state.postes.length) { el.innerHTML = '<div class="empty-state">Aucun poste opérateur. Ajoutez un type de poste pour commencer.</div>'; return; }
    el.innerHTML = state.postes.map(function (p, i) {
      var r = res.postes[i];
      var screens = p.screens.map(function (s, j) {
        var b = 'screen:' + p.id + ':' + s.id;
        return '<div class="screen" data-screen="' + s.id + '">' +
          '<div class="s-top"><b>Écran ' + (j + 1) + '</b><button class="icon-btn danger" data-act="delScreen" data-p="' + p.id + '" data-s="' + s.id + '" title="Retirer l\'écran ' + (j + 1) + '" aria-label="Retirer l\'écran ' + (j + 1) + '">' + ICON.x + '</button></div>' +
          '<div class="preview" data-preview>' + monitor(s) + '</div>' +
          resSelect(b + ':res', s.res, 'Résolution de l\'écran ' + (j + 1)) + customRes(b, s) +
          '<div class="s-row"><span class="inline-field">Sources</span>' + stepper(b + ':sources', s.sources, 0, 'sources de l\'écran ' + (j + 1)) + '</div>' +
          '<div class="s-row"><span class="inline-field">Équivalent</span><span class="s-hd" data-shd>' + nf.format(r.perScreen[j]) + ' HD</span></div>' +
          '</div>';
      }).join('');
      return '<article class="card" data-poste="' + p.id + '">' +
        '<div class="card-head"><input class="name" value="' + esc(p.name) + '" data-bind="poste:' + p.id + ':name" aria-label="Nom du type de poste">' +
        '<span class="inline-field">Nombre de postes</span>' + stepper('poste:' + p.id + ':count', p.count, 0, 'nombre de postes') +
        '<button class="icon-btn" data-act="dupPoste" data-p="' + p.id + '" title="Dupliquer ce type de poste" aria-label="Dupliquer">' + ICON.copy + '</button>' +
        '<button class="icon-btn danger" data-act="delPoste" data-p="' + p.id + '" title="Supprimer ce type de poste" aria-label="Supprimer">' + ICON.trash + '</button></div>' +
        '<div class="card-body"><div class="desk">' + screens +
        '<button class="add-screen" data-act="addScreen" data-p="' + p.id + '"><b>+</b>Ajouter un écran</button></div></div>' +
        '<div class="card-foot" data-foot>' + posteFoot(p, r) + '</div></article>';
    }).join('');
  }

  function renderWalls() {
    var res = C.calcAll(state);
    var el = $('#walls');
    if (!state.walls.length) { el.innerHTML = '<div class="empty-state">Aucun mur d\'image. Ajoutez-en un si le projet en comporte.</div>'; return; }
    el.innerHTML = state.walls.map(function (wl, i) {
      var b = 'wall:' + wl.id;
      return '<article class="card" data-wall="' + wl.id + '">' +
        '<div class="card-head"><input class="name" value="' + esc(wl.name) + '" data-bind="' + b + ':name" aria-label="Nom du mur d\'image">' +
        '<button class="icon-btn" data-act="dupWall" data-w="' + wl.id + '" title="Dupliquer ce mur" aria-label="Dupliquer">' + ICON.copy + '</button>' +
        '<button class="icon-btn danger" data-act="delWall" data-w="' + wl.id + '" title="Supprimer ce mur" aria-label="Supprimer">' + ICON.trash + '</button></div>' +
        '<div class="card-body"><div class="wall-grid">' +
        '<div class="wall-preview" data-preview>' + wallFrame(wl) + '</div>' +
        '<div class="wall-fields">' +
        '<div class="two"><label class="field"><span>Colonnes</span>' + stepper(b + ':cols', wl.cols, 1, 'colonnes') + '</label>' +
        '<label class="field"><span>Lignes</span>' + stepper(b + ':rows', wl.rows, 1, 'lignes') + '</label></div>' +
        '<div class="field"><span>Résolution d\'une dalle</span>' + resSelect(b + ':res', wl.res, 'Résolution d\'une dalle') + customRes(b, wl) + '</div>' +
        '<div class="field"><span>Sources affichées sur le mur</span>' + stepper(b + ':sources', wl.sources, 0, 'sources du mur') + '</div>' +
        '</div></div></div>' +
        '<div class="card-foot" data-foot>' + wallFoot(res.walls[i]) + '</div></article>';
    }).join('');
  }

  var last = { hd: null, view: null };
  function renderResults() {
    var res = C.calcAll(state), t = res.totals;
    var pct = function (a, b) { return b ? (a / b * 100) : 0; };
    var kpi = function (cls, label, val, p, w, unit) {
      return '<div class="kpi ' + cls + '"><div class="k-label">' + label + '</div>' +
        '<div class="k-value" data-k="' + cls + '">' + val + '</div>' +
        '<div class="k-split"><div class="bar"><i class="b-postes" style="width:' + pct(p, val) + '%"></i><i class="b-walls" style="width:' + pct(w, val) + '%"></i></div>' +
        '<div class="legend"><span class="lp">Postes <b>' + p + '</b></span><span class="lw">Murs <b>' + w + '</b></span></div></div></div>';
    };
    var rows = state.postes.map(function (p, i) {
      var r = res.postes[i];
      return '<tr><td>' + esc(p.name || 'Poste') + '<span class="sub">' + r.count + ' × ' + p.screens.length + ' écran' + (p.screens.length > 1 ? 's' : '') + '</span></td>' +
        '<td>' + nf.format(r.hdRaw) + '<span class="sub">→ ' + r.hdUnit + ' / poste</span></td><td class="c-hd">' + r.hdTotal + '</td><td class="c-view">' + r.viewTotal + '</td></tr>';
    }).concat(state.walls.map(function (wl, i) {
      var r = res.walls[i];
      return '<tr><td>' + esc(wl.name || 'Mur') + '<span class="sub">' + C.int(wl.cols) + '×' + C.int(wl.rows) + ' ' + esc(resLabel(wl)) + '</span></td>' +
        '<td>' + nf.format(r.hdRaw) + '<span class="sub">→ ' + r.hdTotal + '</span></td><td class="c-hd">' + r.hdTotal + '</td><td class="c-view">' + r.viewTotal + '</td></tr>';
    })).join('');

    var refPreset = RES.find(function (x) { return x.w === C.int(state.ref.w) && x.h === C.int(state.ref.h); });
    $('#results').innerHTML =
      '<div class="print-head"><h1>' + esc(state.project || 'Configuration Barco CTRL') + '</h1><p>Calcul des sorties HD et des licences View · ' + new Date().toLocaleDateString('fr-FR') + '</p></div>' +
      kpi('hd', 'Sorties HD (HD out)', t.hd, t.hdPostes, t.hdWalls) +
      kpi('view', 'Licences View', t.view, t.viewPostes, t.viewWalls) +
      '<div class="box"><div class="stats"><div><span>Postes</span><b>' + t.nbPostes + '</b></div><div><span>Écrans postes</span><b>' + t.nbScreens + '</b></div><div><span>Murs</span><b>' + state.walls.length + '</b></div></div></div>' +
      '<div class="box"><h3>Détail du calcul</h3><table class="detail"><thead><tr><th>Élément</th><th>HD brut</th><th>HD out</th><th>View</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="4" style="text-align:center;color:var(--muted)">Rien à calculer</td></tr>') +
      '</tbody><tfoot><tr><td>Total</td><td></td><td class="c-hd">' + t.hd + '</td><td class="c-view">' + t.view + '</td></tr></tfoot></table></div>' +
      '<div class="box"><h3>Règles de calcul</h3><div class="rules">' +
      '<div class="ref"><span>Référence :</span><b>1 sortie HD =</b><span class="custom-res"><input type="number" min="1" value="' + C.int(state.ref.w) + '" data-bind="ref:w" aria-label="Largeur de référence"><span>×</span><input type="number" min="1" value="' + C.int(state.ref.h) + '" data-bind="ref:h" aria-label="Hauteur de référence"></span>' +
      '<span>' + (refPreset ? '(' + refPreset.label + ')' : '') + '</span></div>' +
      '<ul><li>Un écran vaut <code>pixels ÷ pixels de référence</code> : Full HD = 1, 4K = 4, QHD = 1,78.</li>' +
      '<li>On additionne les écrans d\'un poste, puis on <b>arrondit au supérieur, par poste</b>.</li>' +
      '<li>Un mur d\'image compte comme un seul poste.</li>' +
      '<li>1 source affichée = 1 licence View, même si la source est affichée ailleurs.</li></ul></div></div>';

    ['hd', 'view'].forEach(function (k) {
      if (last[k] !== null && last[k] !== t[k]) {
        var el = $('[data-k="' + k + '"]');
        el.classList.add('bump'); setTimeout(function () { el.classList.remove('bump'); }, 200);
      }
      last[k] = t[k];
    });
  }

  // Mise à jour légère pendant la saisie (garde le focus)
  function refreshDerived() {
    var res = C.calcAll(state);
    state.postes.forEach(function (p, i) {
      var card = $('[data-poste="' + p.id + '"]'); if (!card) return;
      $('[data-foot]', card).innerHTML = posteFoot(p, res.postes[i]);
      p.screens.forEach(function (s, j) {
        var sc = $('[data-screen="' + s.id + '"]', card); if (!sc) return;
        $('[data-preview]', sc).innerHTML = monitor(s);
        $('[data-shd]', sc).textContent = nf.format(res.postes[i].perScreen[j]) + ' HD';
      });
    });
    state.walls.forEach(function (wl, i) {
      var card = $('[data-wall="' + wl.id + '"]'); if (!card) return;
      $('[data-foot]', card).innerHTML = wallFoot(res.walls[i]);
      $('[data-preview]', card).innerHTML = wallFrame(wl);
    });
  }

  function renderAll() { renderPostes(); renderWalls(); renderResults(); $('#projectName').value = state.project || ''; }

  /* ---------- Liaison des champs ---------- */
  function setBind(bind, value) {
    var k = bind.split(':');
    if (k[0] === 'project') { state.project = value; return 'soft'; }
    if (k[0] === 'ref') { state.ref[k[1]] = C.int(value, 1); return 'refresh'; }
    if (k[0] === 'poste') {
      var p = findPoste(k[1]); if (!p) return;
      p[k[2]] = k[2] === 'name' ? value : C.int(value); return 'soft';
    }
    if (k[0] === 'screen' || k[0] === 'wall') {
      var obj = k[0] === 'screen' ? (findPoste(k[1]) || { screens: [] }).screens.find(function (s) { return s.id === k[2]; }) : findWall(k[1]);
      var field = k[0] === 'screen' ? k[3] : k[2];
      if (!obj) return;
      if (field === 'name') { obj.name = value; return 'soft'; }
      if (field === 'res') {
        obj.res = value;
        var r = RES.find(function (x) { return x.id === value; });
        if (r && r.id !== 'custom') { obj.w = r.w; obj.h = r.h; }
        return 'full';
      }
      obj[field] = C.int(value, (field === 'cols' || field === 'rows') ? 1 : 0);
      return 'soft';
    }
  }

  function commit(mode) {
    save();
    if (mode === 'full') renderAll();
    else if (mode === 'refresh') { renderPostes(); renderWalls(); renderResults(); }
    else { refreshDerived(); renderResultsKeepFocus(); }
  }
  // Le panneau résultats contient les champs de référence : on évite de le réécrire pendant leur saisie.
  function renderResultsKeepFocus() {
    var a = document.activeElement;
    if (a && $('#results').contains(a)) return;
    renderResults();
  }

  document.addEventListener('input', function (e) {
    var b = e.target.getAttribute('data-bind') || (e.target.id === 'projectName' ? 'project' : null);
    if (!b || e.target.tagName === 'SELECT') return;
    var mode = setBind(b, e.target.value);
    if (mode === 'refresh') { save(); refreshDerived(); return; }
    if (mode) commit('soft');
  });
  document.addEventListener('change', function (e) {
    var b = e.target.getAttribute('data-bind');
    if (!b) return;
    var mode = setBind(b, e.target.value);
    if (e.target.tagName === 'SELECT') commit('full');
    else if (mode === 'refresh') commit('refresh');
    else if (e.target.type === 'number') { e.target.value = C.int(e.target.value, Number(e.target.min) || 0); commit('soft'); renderResults(); }
  });
  document.addEventListener('focusout', function (e) {
    if ($('#results').contains(e.target)) setTimeout(function () { if (!$('#results').contains(document.activeElement)) renderResults(); }, 0);
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]'); if (!btn) return;
    var act = btn.getAttribute('data-act');
    var p = btn.dataset.p && findPoste(btn.dataset.p);
    switch (act) {
      case 'step': {
        var input = btn.parentNode.querySelector('input');
        var min = Number(input.min) || 0;
        input.value = Math.max(min, C.int(input.value) + Number(btn.dataset.d));
        setBind(btn.dataset.bind, input.value); commit('soft'); renderResults(); return;
      }
      case 'addPoste':
        state.postes.push({ id: uid(), name: 'Nouveau poste', count: 1, screens: [screenOf('fhd', 4), screenOf('fhd', 4)] });
        commit('full'); focusLast('#postes .card .name'); return;
      case 'dupPoste': {
        var cp = JSON.parse(JSON.stringify(p)); cp.id = uid(); cp.name = p.name + ' (copie)';
        cp.screens.forEach(function (s) { s.id = uid(); });
        state.postes.splice(state.postes.indexOf(p) + 1, 0, cp); commit('full'); toast('Type de poste dupliqué'); return;
      }
      case 'delPoste':
        if (!confirm('Supprimer le type de poste « ' + p.name + ' » ?')) return;
        state.postes.splice(state.postes.indexOf(p), 1); commit('full'); return;
      case 'addScreen': {
        var prev = p.screens[p.screens.length - 1];
        p.screens.push(prev ? Object.assign({}, prev, { id: uid() }) : screenOf('fhd', 1)); commit('full'); return;
      }
      case 'delScreen':
        p.screens = p.screens.filter(function (s) { return s.id !== btn.dataset.s; }); commit('full'); return;
      case 'addWall':
        state.walls.push({ id: uid(), name: 'Mur d\'image', cols: 3, rows: 2, res: 'fhd', w: 1920, h: 1080, sources: 6 });
        commit('full'); focusLast('#walls .card .name'); return;
      case 'dupWall': {
        var w = findWall(btn.dataset.w), cw = Object.assign({}, w, { id: uid(), name: w.name + ' (copie)' });
        state.walls.splice(state.walls.indexOf(w) + 1, 0, cw); commit('full'); toast('Mur dupliqué'); return;
      }
      case 'delWall': {
        var wd = findWall(btn.dataset.w);
        if (!confirm('Supprimer le mur « ' + wd.name + ' » ?')) return;
        state.walls.splice(state.walls.indexOf(wd), 1); commit('full'); return;
      }
      case 'print': window.print(); return;
      case 'export': {
        var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (state.project || 'configuration-ctrl').replace(/[^\w\-]+/g, '_') + '.json';
        a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        toast('Configuration exportée'); return;
      }
      case 'reset':
        if (!confirm('Remplacer la configuration actuelle par l\'exemple ?')) return;
        state = example(); commit('full'); toast('Configuration réinitialisée'); return;
    }
  });

  $('#importFile').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var s = JSON.parse(txt);
      if (!Array.isArray(s.postes)) throw new Error('format');
      s.ref = s.ref || { w: 1920, h: 1080 }; s.walls = s.walls || [];
      state = s; commit('full'); toast('Configuration importée');
    }).catch(function () { toast('Ce fichier n\'est pas une configuration valide. Choisissez un fichier exporté depuis cet outil.'); });
    e.target.value = '';
  });

  function focusLast(sel) { var els = $$(sel); var el = els[els.length - 1]; if (el) { el.focus(); el.select(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  var tt;
  function toast(msg) {
    var el = $('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast', role: 'status' }));
    el.textContent = msg; el.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, 2600);
  }

  renderAll();
})();
