/* Calculs : seule source des chiffres pour tous les onglets et le PDF. */
(function (root) {
  'use strict';
  const REF = 1920 * 1080;
  const RES = {
    sxga: ['SXGA', 1280, 1024], fhd: ['Full HD', 1920, 1080], wuxga: ['WUXGA', 1920, 1200], qhd: ['QHD', 2560, 1440],
    uwqhd: ['UW-QHD', 3440, 1440], uhd: ['4K UHD', 3840, 2160], '5k': ['5K', 5120, 2880], perso: ['Personnalisée', 0, 0]
  };
  const EP = 0.06, RECUL = 0.12; // épaisseur d'une dalle et écart au mur porteur (m)
  const PROF = 0.8, RANG = 2, FOND = 1.1; // bureau, entraxe des rangées, place derrière le bureau (m)
  const nf = (x, d = 0) => x.toLocaleString('fr-FR', { maximumFractionDigits: d });
  const s = (n, mot) => `${nf(n)} ${mot}${n > 1 ? 's' : ''}`;
  // l'arrondi à 1e-6 évite qu'une erreur flottante ajoute une unité
  const ceil = x => Math.ceil(Math.round(x * 1e6) / 1e6);
  const somme = (l, f) => l.reduce((a, x) => a + f(x), 0);

  const dalleDe = aff => aff.cat.dalles.find(d => d.id === aff.mur.dalle) || aff.cat.dalles[0];

  function geoMur(aff) {
    const d = dalleDe(aff), m = aff.mur, w = d.w / 1000, h = d.h / 1000, b = m.bord / 1000;
    const W = m.cols * w + (m.cols - 1) * b, H = m.rows * h + (m.rows - 1) * b;
    const angle = m.courbe ? (m.cols - 1) / 2 * (w + b) / m.rayon : 0; // demi-ouverture, au centre de la dalle extrême
    const emprise = m.courbe ? 2 * (m.rayon * Math.sin(angle) + Math.cos(angle) * w / 2) : W;
    return { w, h, b, W, H, angle, emprise, z0: -aff.salle.L / 2 + RECUL + EP };
  }
  // position z de la face du mur à l'abscisse x
  function face(aff, g, x) {
    if (!aff.mur.courbe) return g.z0;
    const R = aff.mur.rayon, a = Math.min(Math.abs(x), g.emprise / 2, R * 0.99);
    return g.z0 + R - Math.sqrt(R * R - a * a);
  }
  const tailleEcran = e => { const k = e.taille * 0.0254 / Math.hypot(e.w, e.h); return [e.w * k, e.h * k]; };
  // au-delà de 4 écrans, une seconde rangée se place au-dessus
  function rangeesEcrans(p) {
    const n = p.ecrans.length > 4 ? Math.ceil(p.ecrans.length / 2) : p.ecrans.length;
    return [p.ecrans.slice(0, n), p.ecrans.slice(n)].filter(r => r.length);
  }
  const largeurPoste = p => Math.max(1.4, ...rangeesEcrans(p).map(r => somme(r, e => tailleEcran(e)[0]) + (r.length - 1) * 0.015 + 0.3));

  function placer(aff, dmin) {
    const g = geoMur(aff), { W, L } = aff.salle, zMax = L / 2 - FOND, liste = [];
    aff.postes.forEach((p, t) => { for (let i = 0; i < p.nb; i++) liste.push({ t, i, w: largeurPoste(p), man: p.pos[i] || null }); });
    const borne = (q, x, z) => {
      const mx = Math.max(0, W / 2 - q.w / 2);
      q.x = Math.max(-mx, Math.min(mx, x));
      q.z = Math.min(zMax, Math.max(face(aff, g, q.x) + PROF / 2 + 0.05, z));
      q.ok = q.w <= W && q.z >= face(aff, g, q.x) + PROF / 2;
      q.dist = Math.max(0, q.z - PROF / 2 - face(aff, g, q.x));
    };
    const pris = [];
    for (const q of liste) if (q.man) { borne(q, q.man.x, q.man.z); pris.push(q); }
    const auto = liste.filter(q => !q.man);
    // première rangée : au moins 2,5 m du mur, et au-delà de la distance de lecture
    const devant = Math.max(g.z0, aff.mur.courbe ? face(aff, g, Math.min(W, g.emprise) / 2) : g.z0);
    const zD = devant + Math.max(2.5, dmin + 0.1) + PROF / 2;
    if (!pris.length) {
      let z = zD, rang = [];
      const large = r => somme(r, q => q.w) + 0.3 * (r.length - 1);
      const pose = () => { let x = -large(rang) / 2; for (const q of rang) { borne(q, x + q.w / 2, z); x += q.w + 0.3; } };
      for (const q of auto) {
        if (rang.length && large([...rang, q]) > W - 0.6) { pose(); rang = []; z += RANG; }
        if (z > zMax || q.w > W) { q.ok = false; continue; }
        rang.push(q);
      }
      if (rang.length) pose();
    } else for (const q of auto) {
      q.ok = false;
      const mx = W / 2 - q.w / 2;
      cherche: for (let z = zD; z <= zMax; z += RANG / 4) for (let k = 0; k * 0.2 <= mx; k++) for (const x of k ? [k * 0.2, -k * 0.2] : [0])
        if (!pris.some(o => o.ok && chevauche({ x, z, w: q.w }, o))) { borne(q, x, z); pris.push(q); break cherche; }
    }
    return liste;
  }
  // un poste occupe son bureau et la place du siège
  const chevauche = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.01 && Math.abs(a.z - b.z) < 1.5;

  function calculer(aff) {
    const c = aff.cat, d = dalleDe(aff), m = aff.mur, g = geoMur(aff), n = m.cols * m.rows;
    const hdBrutMur = n * d.px * d.py / REF, pas = d.w / d.px, diag = Math.hypot(g.W, g.H);
    const dec = (hd, sorties) => sorties ? Math.max(ceil(hd / c.decHD), ceil(sorties / c.decSorties)) : 0;
    const mur = {
      dalle: d, n, W: g.W, H: g.H, emprise: g.emprise, diag, diagPo: diag / 0.0254, rx: m.cols * d.px, ry: m.rows * d.py,
      kg: d.kg == null ? null : n * d.kg, watt: d.watt == null ? null : n * d.watt, pas, dmin: pas * 3.438,
      reculMin: diag * 1.5, reculMax: diag * 2.5, haut: m.bas + g.H,
      hdBrut: hdBrutMur, hd: ceil(hdBrutMur), view: m.sources, dec: dec(hdBrutMur, n)
    };
    const postes = aff.postes.map(p => {
      const brut = somme(p.ecrans, e => e.w * e.h / REF), hdUnit = ceil(brut), viewUnit = somme(p.ecrans, e => e.sources), decUnit = dec(brut, p.ecrans.length);
      return { hdBrut: brut, hdUnit, hd: hdUnit * p.nb, viewUnit, view: viewUnit * p.nb, decUnit, dec: decUnit * p.nb };
    });
    const t = { hdMur: mur.hd, viewMur: mur.view, hdPostes: somme(postes, p => p.hd), viewPostes: somme(postes, p => p.view), nbPostes: somme(aff.postes, p => p.nb), nbEcrans: somme(aff.postes, p => p.nb * p.ecrans.length) };
    t.hd = t.hdMur + t.hdPostes; t.view = t.viewMur + t.viewPostes;
    const so = aff.sources, encPC = ceil(so.hdmi / c.encEntrees);
    const eq = { encPC, enc: so.pc * encPC, pass: so.vdi || so.web ? c.passerelles : 0, srv: c.serveurs, decMur: mur.dec, decPostes: somme(postes, p => p.dec) };
    eq.dec = eq.decMur + eq.decPostes;

    const places = placer(aff, mur.dmin), al = [], a = (niveau, texte) => al.push({ niveau, texte }), eps = 0.001;
    if (mur.haut > aff.salle.H + eps) a('erreur', `Le mur monte à ${nf(mur.haut, 2)} m, plus haut que la salle (${nf(aff.salle.H, 2)} m).`);
    if (m.courbe && g.angle > Math.PI / 3) a('erreur', 'Le rayon est trop petit pour ce nombre de colonnes.');
    else if (g.emprise > aff.salle.W + eps) a('erreur', `Le mur fait ${nf(g.emprise, 2)} m de large, plus que la salle (${nf(aff.salle.W, 2)} m).`);
    const hors = places.filter(p => !p.ok).length, ok = places.filter(p => p.ok);
    if (hors) a('erreur', `${s(hors, 'poste')} sur ${nf(places.length)} ne ${hors > 1 ? 'tiennent' : 'tient'} pas dans la salle.`);
    const pres = ok.filter(p => p.dist < mur.dmin - eps);
    if (pres.length) a('erreur', `${s(pres.length, 'poste')} à moins de ${nf(mur.dmin, 1)} m du mur, sous la distance de lecture.`);
    if (ok.some((p, i) => ok.some((q, j) => j > i && chevauche(p, q)))) a('erreur', 'Des postes se chevauchent.');
    const manque = [d.kg == null && 'le poids', d.watt == null && 'la consommation'].filter(Boolean);
    if (manque.length) a('info', `Catalogue : ${manque.join(' et ')} de la dalle ${d.nom} à renseigner.`);
    if (!d.ok) a('info', `Catalogue : valeurs de la dalle ${d.nom} à confirmer.`);
    if (!c.ok) a('info', 'Catalogue : capacités des équipements CTRL à confirmer (décodage 4K, passerelles, serveurs).');
    return { mur, postes, totaux: t, eq, places, alertes: al, geo: g };
  }
  root.Calc = { RES, REF, EP, PROF, FOND, nf, s, calculer, placer, geoMur, face, tailleEcran, rangeesEcrans, largeurPoste, dalleDe };
  if (typeof module !== 'undefined') module.exports = root.Calc;
})(typeof window !== 'undefined' ? window : globalThis);
