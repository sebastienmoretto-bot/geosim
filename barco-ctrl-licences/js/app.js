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
  function migrate(st) {
    var known = function (o) { return RES.some(function (r) { return r.id === o.res; }); };
    (st.postes || []).forEach(function (p) { (p.screens || []).forEach(function (sc) { if (!known(sc)) sc.res = 'custom'; }); });
    (st.walls || []).forEach(function (w) { if (!known(w)) w.res = 'custom'; });
    return st;
  }
  migrate(state);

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
    rotate: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5.5" y="2.5" width="6" height="11" rx="1"/><path d="M2.5 9.5A6 6 0 0 1 4 4.6M2.5 9.5l-1-1.6M2.5 9.5l1.7-.8"/></svg>',
    x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
  };

  /* ---------- Composants ---------- */
  function stepper(bind, value, min, label) {
    return '<div class="stepper">' +
      '<button type="button" data-act="step" data-bind="' + bind + '" data-d="-1" aria-label="Diminuer ' + esc(label) + '">−</button>' +
      '<input type="number" inputmode="numeric" min="' + min + '" value="' + C.int(value, min) + '" data-bind="' + bind + '" aria-label="' + esc(label) + '">' +
      '<button type="button" data-act="step" data-bind="' + bind + '" data-d="1" aria-label="Augmenter ' + esc(label) + '">+</button></div>';
  }
  function resPicker(bind, obj, label) {
    var quick = [['fhd', 'Full HD'], ['uhd', '4K']];
    var other = obj.res !== 'fhd' && obj.res !== 'uhd';
    return '<div class="res-pick" role="group" aria-label="' + esc(label) + '">' + quick.map(function (q) {
      return '<button type="button" class="chip' + (obj.res === q[0] ? ' on' : '') + '" data-act="setRes" data-bind="' + bind + '" data-res="' + q[0] + '" aria-pressed="' + (obj.res === q[0]) + '">' + q[1] + '</button>';
    }).join('') +
      '<select class="chip' + (other ? ' on' : '') + '" data-bind="' + bind + '" aria-label="Autre résolution">' +
      (other ? '' : '<option value="" selected>Autre…</option>') +
      RES.filter(function (r) { return r.id !== 'fhd' && r.id !== 'uhd'; }).map(function (r) {
        return '<option value="' + r.id + '"' + (r.id === obj.res ? ' selected' : '') + '>' + (r.id === 'custom' ? 'Perso…' : r.label + (r.id === obj.res ? '' : ' (' + r.w + '×' + r.h + ')')) + '</option>';
      }).join('') + '</select></div>' + customRes(bind.replace(/:res$/, ''), obj);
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
    var w = C.int(s.w, 1), h = C.int(s.h, 1);
    var a = s.rot ? h / w : w / h;
    var bw = 190, bh = bw / a;
    if (bh > 108) { bh = 108; bw = bh * a; }
    return '<div class="monitor"><div class="bezel" style="width:' + Math.round(bw) + 'px;height:' + Math.round(bh) + 'px">' +
      tileGrid(s.sources, a, 36) + '<span class="res-tag">' + nf.format(C.hdOf(w, h, state.ref)) + ' HD</span></div><div class="stand"></div></div>';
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
    var rounded = Math.abs(r.hdRaw - r.hdUnit) > 1e-6;
    return '<span><b class="calc">' + r.hdUnit + '</b> HD out par poste' + (rounded ? ' <em class="round">(' + nf.format(r.hdRaw) + ' arrondi)</em>' : '') +
      ' × <b class="calc">' + r.count + '</b> poste' + (r.count > 1 ? 's' : '') + '</span><span class="spacer"></span>' +
      '<span class="pill hd">' + r.hdTotal + ' HD out</span><span class="pill view">' + r.viewTotal + ' View</span>';
  }
  function wallFoot(r) {
    var rounded = Math.abs(r.hdRaw - r.hdTotal) > 1e-6;
    return '<span><b class="calc">' + r.tiles + '</b> dalle' + (r.tiles > 1 ? 's' : '') + ' de ' + nf.format(r.tileHd) + ' HD' + (rounded ? ' <em class="round">(' + nf.format(r.hdRaw) + ' arrondi)</em>' : '') + '</span>' +
      '<span class="spacer"></span><span class="pill hd">' + r.hdTotal + ' HD out</span><span class="pill view">' + r.viewTotal + ' View</span>';
  }

  function renderPostes() {
    var res = C.calcAll(state);
    var el = $('#postes');
    var addBtn = '<button class="add-card" data-act="addPoste"><b>+</b> Ajouter un type de poste</button>';
    if (!state.postes.length) { el.innerHTML = addBtn; return; }
    el.innerHTML = state.postes.map(function (p, i) {
      var r = res.postes[i];
      var screens = p.screens.map(function (s, j) {
        var b = 'screen:' + p.id + ':' + s.id;
        return '<div class="screen" data-screen="' + s.id + '">' +
          '<div class="s-top"><b>Écran ' + (j + 1) + (s.rot ? ' <em class="portrait">portrait</em>' : '') + '</b><span class="s-tools">' +
          '<button class="icon-btn rot' + (s.rot ? ' on' : '') + '" data-act="rotScreen" data-p="' + p.id + '" data-s="' + s.id + '" aria-pressed="' + !!s.rot + '" title="Pivoter l\'écran ' + (j + 1) + ' (paysage / portrait)" aria-label="Pivoter l\'écran ' + (j + 1) + '">' + ICON.rotate + '</button>' +
          '<button class="icon-btn danger" data-act="delScreen" data-p="' + p.id + '" data-s="' + s.id + '" title="Retirer l\'écran ' + (j + 1) + '" aria-label="Retirer l\'écran ' + (j + 1) + '">' + ICON.x + '</button></span></div>' +
          '<div class="preview" data-preview>' + monitor(s) + '</div>' +
          resPicker(b + ':res', s, 'Résolution de l\'écran ' + (j + 1)) +
          '<div class="s-row"><span class="inline-field">Sources</span>' + stepper(b + ':sources', s.sources, 0, 'sources de l\'écran ' + (j + 1)) + '</div>' +
          '</div>';
      }).join('');
      return '<article class="card" data-poste="' + p.id + '">' +
        '<div class="card-head"><input class="name" value="' + esc(p.name) + '" data-bind="poste:' + p.id + ':name" aria-label="Nom du type de poste">' +
        '<span class="inline-field count-label">Nombre de postes</span>' + stepper('poste:' + p.id + ':count', p.count, 0, 'nombre de postes') +
        '<button class="icon-btn" data-act="dupPoste" data-p="' + p.id + '" title="Dupliquer ce type de poste" aria-label="Dupliquer">' + ICON.copy + '</button>' +
        '<button class="icon-btn danger" data-act="delPoste" data-p="' + p.id + '" title="Supprimer ce type de poste" aria-label="Supprimer">' + ICON.trash + '</button></div>' +
        '<div class="card-body"><div class="desk">' + screens +
        '<button class="add-screen" data-act="addScreen" data-p="' + p.id + '"><b>+</b>Ajouter un écran</button></div></div>' +
        '<div class="card-foot" data-foot>' + posteFoot(p, r) + '</div></article>';
    }).join('') + addBtn;
  }

  function renderWalls() {
    var res = C.calcAll(state);
    var el = $('#walls');
    var addBtn = '<button class="add-card wall" data-act="addWall"><b>+</b> Ajouter un mur d\'image</button>';
    if (!state.walls.length) { el.innerHTML = addBtn; return; }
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
        '<div class="field"><span>Résolution d\'une dalle</span>' + resPicker(b + ':res', wl, 'Résolution d\'une dalle') + '</div>' +
        '<div class="field"><span>Sources affichées sur le mur</span>' + stepper(b + ':sources', wl.sources, 0, 'sources du mur') + '</div>' +
        '</div></div></div>' +
        '<div class="card-foot" data-foot>' + wallFoot(res.walls[i]) + '</div></article>';
    }).join('') + addBtn;
  }

  var last = { hd: null, view: null };
  var fold = { detail: false, rules: false };
  document.addEventListener('toggle', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-fold');
    if (k) fold[k] = e.target.open;
  }, true);
  function renderResults() {
    var res = C.calcAll(state), t = res.totals;
    var pct = function (a, b) { return b ? (a / b * 100) : 0; };
    var k = function (cls, label, val, sw) {
      return '<div class="' + cls + '"><b data-k="' + cls.replace('main ', '') + '">' + val + '</b><span>' + (sw ? '<i class="sw ' + sw + '"></i>' : '') + label + '</span></div>';
    };
    $('#kpi').innerHTML =
      k('main hd', 'Sorties HD (HD out)', t.hd, 'hd') +
      k('main view', 'Licences View', t.view, 'view') +
      k('', 'Postes opérateurs', t.nbPostes) +
      k('', 'Écrans de postes', t.nbScreens) +
      k('', 'Murs d\'image', state.walls.length, 'wall');

    var split = function (cls, label, val, p, w) {
      return '<div class="split ' + cls + '"><div class="lab"><span>' + label + '</span><b>' + val + '</b></div>' +
        '<div class="bar"><i class="b-post" style="width:' + pct(p, val) + '%"></i><i class="b-wall" style="width:' + pct(w, val) + '%"></i></div>' +
        '<div class="legend"><span>Postes ' + p + '</span><span>Murs ' + w + '</span></div></div>';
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
      '<div class="print-head"><h1>' + esc(state.project || 'Configuration Barco CTRL') + '</h1><p>Sorties HD et licences View · ' + new Date().toLocaleDateString('fr-FR') + '</p></div>' +
      '<h2>Bilan</h2>' +
      split('hd', 'Sorties HD', t.hd, t.hdPostes, t.hdWalls) +
      split('view', 'Licences View', t.view, t.viewPostes, t.viewWalls) +
      '<details class="box" data-fold="detail"' + (fold.detail ? ' open' : '') + '><summary>Détail du calcul</summary><table class="detail"><thead><tr><th>Élément</th><th>HD brut</th><th>HD</th><th>View</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="4">Rien à calculer</td></tr>') +
      '</tbody><tfoot><tr><td>Total</td><td></td><td class="c-hd">' + t.hd + '</td><td class="c-view">' + t.view + '</td></tr></tfoot></table></details>' +
      '<details class="box" data-fold="rules"' + (fold.rules ? ' open' : '') + '><summary>Règles de calcul <span class="sum-ref">1 HD = ' + C.int(state.ref.w) + '×' + C.int(state.ref.h) + '</span></summary><div class="rules">' +
      '<div class="ref"><b>1 sortie HD =</b><span class="custom-res"><input type="number" min="1" value="' + C.int(state.ref.w) + '" data-bind="ref:w" aria-label="Largeur de référence"><span>×</span><input type="number" min="1" value="' + C.int(state.ref.h) + '" data-bind="ref:h" aria-label="Hauteur de référence"></span>' +
      '<span>' + (refPreset ? refPreset.label : '') + '</span></div>' +
      '<ul><li>Un écran vaut <code>pixels ÷ pixels de référence</code> : Full HD = 1, 4K = 4, QHD = 1,78. Un écran en portrait compte pareil.</li>' +
      '<li>On additionne les écrans d\'un poste, puis on <b>arrondit au supérieur, par poste</b>.</li>' +
      '<li>Un mur d\'image compte comme un seul poste.</li>' +
      '<li>1 source affichée = 1 licence View, même si la source est affichée ailleurs.</li></ul></div></details>';

    ['hd', 'view'].forEach(function (key) {
      if (last[key] !== null && last[key] !== t[key]) {
        var el = $('[data-k="' + key + '"]');
        el.classList.add('bump'); setTimeout(function () { el.classList.remove('bump'); }, 200);
      }
      last[key] = t[key];
    });
  }

  /* ---------- Thème clair / sombre, mémorisé comme dans le simulateur de baie ---------- */
  var THEME = 'ctrl-licences-theme';
  function isDark() {
    var c = document.getElementById('cs').content;
    return c === 'dark' || (c !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function paintTheme() {
    var d = isDark(), b = $('#theme');
    b.querySelector('use').setAttribute('href', d ? '#i-sun' : '#i-moon');
    b.querySelector('span').textContent = d ? 'Clair' : 'Sombre';
    b.setAttribute('aria-label', d ? 'Passer en thème clair' : 'Passer en thème sombre');
  }
  function toggleTheme() {
    var next = isDark() ? 'light' : 'dark';
    document.getElementById('cs').content = next;
    try { localStorage.setItem(THEME, next); } catch (e) { /* stockage indisponible */ }
    paintTheme();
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
    if (!b || (e.target.tagName === 'SELECT' && !e.target.value)) return;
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
    var menu = btn.closest('details.menu'); if (menu) menu.open = false;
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
        snapshot(); state.postes.splice(state.postes.indexOf(p), 1); commit('full'); toast('« ' + p.name + ' » supprimé', true); return;
      case 'addScreen': {
        var prev = p.screens[p.screens.length - 1];
        p.screens.push(prev ? Object.assign({}, prev, { id: uid() }) : screenOf('fhd', 1)); commit('full'); return;
      }
      case 'rotScreen': {
        var sr = p.screens.find(function (x) { return x.id === btn.dataset.s; });
        sr.rot = !sr.rot; commit('full'); return;
      }
      case 'delScreen':
        snapshot(); p.screens = p.screens.filter(function (s) { return s.id !== btn.dataset.s; }); commit('full'); toast('Écran retiré', true); return;
      case 'addWall':
        state.walls.push({ id: uid(), name: 'Mur d\'image', cols: 3, rows: 2, res: 'fhd', w: 1920, h: 1080, sources: 6 });
        commit('full'); focusLast('#walls .card .name'); return;
      case 'dupWall': {
        var w = findWall(btn.dataset.w), cw = Object.assign({}, w, { id: uid(), name: w.name + ' (copie)' });
        state.walls.splice(state.walls.indexOf(w) + 1, 0, cw); commit('full'); toast('Mur dupliqué'); return;
      }
      case 'delWall': {
        var wd = findWall(btn.dataset.w);
        snapshot(); state.walls.splice(state.walls.indexOf(wd), 1); commit('full'); toast('« ' + wd.name + ' » supprimé', true); return;
      }
      case 'theme': toggleTheme(); return;
      case 'setRes': setBind(btn.dataset.bind, btn.dataset.res); commit('full'); return;
      case 'print':
        if (framed) { toast('L\'impression n\'est pas disponible dans cet aperçu. Ouvrez index.html en local pour imprimer.'); return; }
        window.print(); return;
      case 'undo':
        if (undoState) { state = undoState; undoState = null; commit('full'); toast('Suppression annulée'); }
        return;
      case 'export': {
        if (framed) {
          navigator.clipboard.writeText(JSON.stringify(state, null, 2))
            .then(function () { toast('Configuration copiée dans le presse-papiers'); })
            .catch(function () { toast('La copie a échoué dans cet aperçu. Ouvrez index.html en local pour exporter.'); });
          return;
        }
        var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (state.project || 'configuration-ctrl').replace(/[^\w\-]+/g, '_') + '.json';
        a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        toast('Configuration exportée'); return;
      }
      case 'reset':
        snapshot(); state = example(); commit('full'); toast('Exemple rechargé', true); return;
    }
  });

  $('#importFile').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var s = JSON.parse(txt);
      if (!Array.isArray(s.postes)) throw new Error('format');
      s.ref = s.ref || { w: 1920, h: 1080 }; s.walls = s.walls || [];
      state = migrate(s); commit('full'); toast('Configuration importée');
    }).catch(function () { toast('Ce fichier n\'est pas une configuration valide. Choisissez un fichier exporté depuis cet outil.'); });
    e.target.value = '';
  });

  function focusLast(sel) { var els = $$(sel); var el = els[els.length - 1]; if (el) { el.focus(); el.select(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  var tt, undoState = null;
  var framed = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  function snapshot() { undoState = JSON.parse(JSON.stringify(state)); }
  function toast(msg, undoable) {
    var el = $('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast', role: 'status' }));
    el.innerHTML = esc(msg) + (undoable ? ' <button class="toast-undo" data-act="undo">Annuler</button>' : '');
    el.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, undoable ? 6000 : 2600);
  }

  // À l'impression, le détail et les règles sont toujours dépliés
  var saved = null;
  window.addEventListener('beforeprint', function () { saved = Object.assign({}, fold); fold.detail = fold.rules = true; renderResults(); });
  window.addEventListener('afterprint', function () { if (saved) { fold = saved; saved = null; renderResults(); } });

  paintTheme();
  renderAll();
})();
