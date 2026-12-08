/* Barco CTRL — moteur de calcul (sorties HD et licences View).
 * Règles :
 *  - un écran vaut (pixels de l'écran / pixels de la référence) sorties HD ;
 *  - on additionne les écrans d'un poste puis on arrondit AU SUPÉRIEUR, poste par poste ;
 *  - on multiplie par le nombre de postes identiques ;
 *  - un mur d'image compte comme un seul « poste » (toutes ses dalles additionnées puis arrondi) ;
 *  - 1 source affichée = 1 licence View (une même source sur 2 écrans = 2 licences).
 */
(function (root) {
  'use strict';

  var RESOLUTIONS = [
    { id: 'sxga', label: 'SXGA', w: 1280, h: 1024 },
    { id: 'fhd', label: 'Full HD', w: 1920, h: 1080 },
    { id: 'wuxga', label: 'WUXGA', w: 1920, h: 1200 },
    { id: 'qhd', label: 'QHD', w: 2560, h: 1440 },
    { id: 'uwqhd', label: 'UW-QHD', w: 3440, h: 1440 },
    { id: 'uhd', label: '4K UHD', w: 3840, h: 2160 },
    { id: 'suw', label: '32:9', w: 5120, h: 1440 },
    { id: 'custom', label: 'Personnalisée', w: 0, h: 0 }
  ];

  var DEFAULT_REF = { w: 1920, h: 1080 };

  function int(v, min) {
    var n = Math.floor(Number(v));
    if (!isFinite(n)) n = 0;
    return Math.max(min || 0, n);
  }

  // Évite qu'une erreur d'arrondi flottant (ex. 3.0000000001) ne fasse monter d'une unité.
  function ceilSafe(x) {
    return Math.ceil(Math.round(x * 1e6) / 1e6);
  }

  function hdOf(w, h, ref) {
    ref = ref || DEFAULT_REF;
    var refPx = int(ref.w, 1) * int(ref.h, 1);
    return (int(w) * int(h)) / refPx;
  }

  function calcPoste(poste, ref) {
    var screens = poste.screens || [];
    var raw = 0, sources = 0;
    var perScreen = screens.map(function (s) {
      var hd = hdOf(s.w, s.h, ref);
      raw += hd;
      sources += int(s.sources);
      return hd;
    });
    var count = int(poste.count);
    var hdUnit = ceilSafe(raw);
    return {
      perScreen: perScreen,
      hdRaw: raw,
      hdUnit: hdUnit,
      count: count,
      hdTotal: hdUnit * count,
      viewUnit: sources,
      viewTotal: sources * count
    };
  }

  function calcWall(wall, ref) {
    var tiles = int(wall.cols) * int(wall.rows);
    var tileHd = hdOf(wall.w, wall.h, ref);
    var raw = tileHd * tiles;
    var hd = ceilSafe(raw);
    var view = int(wall.sources);
    return { tiles: tiles, tileHd: tileHd, hdRaw: raw, hdTotal: hd, viewTotal: view };
  }

  function calcAll(state) {
    var ref = state.ref || DEFAULT_REF;
    var postes = (state.postes || []).map(function (p) { return calcPoste(p, ref); });
    var walls = (state.walls || []).map(function (w) { return calcWall(w, ref); });
    var sum = function (arr, k) { return arr.reduce(function (a, x) { return a + x[k]; }, 0); };
    var t = {
      hdPostes: sum(postes, 'hdTotal'),
      hdWalls: sum(walls, 'hdTotal'),
      viewPostes: sum(postes, 'viewTotal'),
      viewWalls: sum(walls, 'viewTotal'),
      nbPostes: sum(postes, 'count'),
      nbScreens: (state.postes || []).reduce(function (a, p) { return a + (p.screens || []).length * int(p.count); }, 0)
    };
    t.hd = t.hdPostes + t.hdWalls;
    t.view = t.viewPostes + t.viewWalls;
    return { postes: postes, walls: walls, totals: t };
  }

  var api = { RESOLUTIONS: RESOLUTIONS, DEFAULT_REF: DEFAULT_REF, hdOf: hdOf, ceilSafe: ceilSafe, calcPoste: calcPoste, calcWall: calcWall, calcAll: calcAll, int: int };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CtrlCalc = api;
})(this);
