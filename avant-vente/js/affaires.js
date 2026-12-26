/* Modèle d'une affaire : valeurs par défaut, contrôle des données, fichiers et stockage. */
(function (root) {
  'use strict';
  const { RES } = root.Calc || require('./calc.js');
  const CATALOGUE = {
    dalles: [
      { id: 'd55', nom: '55" bord fin', w: 1217.6, h: 684.9, px: 1920, py: 1080, bord: 3.5, kg: 22, watt: 150, ok: false },
      { id: 'd27', nom: '27" sans bord', w: 600, h: 340, px: 2560, py: 1440, bord: 0, kg: 4.5, watt: null, ok: false }
    ],
    decHD: 4, decSorties: 4, encEntrees: 2, passerelles: 1, serveurs: 1, ok: false
  };
  // [min, max, défaut, entier]
  const LIM = {
    'salle.W': [3, 40, 10], 'salle.L': [4, 40, 12], 'salle.H': [2.2, 12, 3.6],
    'mur.cols': [1, 16, 4, 1], 'mur.rows': [1, 10, 3, 1], 'mur.bord': [0, 50, 3.5], 'mur.bas': [0, 5, 0.9], 'mur.rayon': [2, 50, 8], 'mur.sources': [0, 500, 12, 1],
    'poste.nb': [1, 100, 1, 1], 'ecran.taille': [10, 100, 27], 'ecran.w': [320, 16384, 1920, 1], 'ecran.h': [240, 16384, 1080, 1], 'ecran.sources': [0, 100, 1, 1],
    'sources.pc': [0, 500, 0, 1], 'sources.hdmi': [1, 8, 1, 1], 'sources.cam': [0, 5000, 0, 1], 'sources.vdi': [0, 500, 0, 1], 'sources.web': [0, 500, 0, 1],
    'dalle.w': [100, 4000, 1217.6], 'dalle.h': [100, 4000, 684.9], 'dalle.px': [320, 16384, 1920, 1], 'dalle.py': [240, 16384, 1080, 1], 'dalle.bord': [0, 50, 0], 'dalle.kg': [0.1, 500, null], 'dalle.watt': [1, 5000, null],
    'cat.decHD': [1, 64, 4], 'cat.decSorties': [1, 64, 4, 1], 'cat.encEntrees': [1, 16, 2, 1], 'cat.passerelles': [0, 50, 1, 1], 'cat.serveurs': [1, 20, 1, 1]
  };
  const TAILLES = [22, 24, 27, 32, 34, 40, 43, 49, 55];
  const uid = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const lire = v => typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.replace(',', '.')) : NaN;
  function num(cle, v, garde) {
    const [min, max, def, ent] = LIM[cle]; let x = lire(v);
    if (!Number.isFinite(x)) return garde === undefined ? def : garde;
    if (ent) x = Math.round(x);
    return Math.min(max, Math.max(min, x));
  }
  const txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const ident = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : uid();

  function nettoyerCatalogue(x) {
    x = obj(x);
    let dalles = (Array.isArray(x.dalles) ? x.dalles : []).slice(0, 60).map(obj).map(d => ({
      id: ident(d.id), nom: txt(d.nom, 60).trim() || 'Dalle sans nom', ...Object.fromEntries(['w', 'h', 'px', 'py', 'bord', 'kg', 'watt'].map(k => [k, num('dalle.' + k, d[k])])), ok: !!d.ok
    }));
    if (!dalles.length) dalles = structuredClone(CATALOGUE.dalles);
    return { dalles, ...Object.fromEntries(['decHD', 'decSorties', 'encEntrees', 'passerelles', 'serveurs'].map(k => [k, num('cat.' + k, x[k])])), ok: !!x.ok };
  }
  function ecran(e) {
    e = obj(e);
    const res = Object.hasOwn(RES, e.res) ? e.res : 'fhd', [, w, h] = RES[res];
    return { taille: num('ecran.taille', e.taille), res, w: w || num('ecran.w', e.w), h: h || num('ecran.h', e.h), sources: num('ecran.sources', e.sources) };
  }
  function nettoyer(x) {
    x = obj(x);
    const cat = nettoyerCatalogue(x.cat), sa = obj(x.salle), m = obj(x.mur), so = obj(x.sources);
    const dalle = cat.dalles.find(d => d.id === m.dalle) || cat.dalles[0];
    return {
      id: ident(x.id), v: 1, maj: Number.isFinite(x.maj) ? x.maj : Date.now(), fichier: Number.isFinite(x.fichier) ? x.fichier : 0,
      nom: txt(x.nom, 100), client: txt(x.client, 100), site: txt(x.site, 100), ref: txt(x.ref, 60), note: txt(x.note, 2000),
      salle: { W: num('salle.W', sa.W), L: num('salle.L', sa.L), H: num('salle.H', sa.H) },
      mur: { dalle: dalle.id, cols: num('mur.cols', m.cols), rows: num('mur.rows', m.rows), bord: num('mur.bord', m.bord, dalle.bord), bas: num('mur.bas', m.bas), courbe: !!m.courbe, rayon: num('mur.rayon', m.rayon), sources: num('mur.sources', m.sources) },
      postes: (Array.isArray(x.postes) ? x.postes : []).slice(0, 30).map(obj).map(p => {
        const nb = num('poste.nb', p.nb), ec = (Array.isArray(p.ecrans) ? p.ecrans : []).slice(0, 12).map(ecran);
        return { nom: txt(p.nom, 60), nb, ecrans: ec.length ? ec : [ecran({})], pos: Array.from({ length: nb }, (_, i) => { const q = Array.isArray(p.pos) ? p.pos[i] : null; return q && Number.isFinite(q.x) && Number.isFinite(q.z) ? { x: q.x, z: q.z } : null; }) };
      }),
      sources: Object.fromEntries(['pc', 'hdmi', 'cam', 'vdi', 'web'].map(k => [k, num('sources.' + k, so[k])])),
      image: typeof x.image === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.image) ? x.image : '', cat
    };
  }
  const E = (taille, res, sources) => ({ taille, res, sources });
  const neuve = cat => nettoyer({ nom: '', cat: cat || CATALOGUE, postes: [{ nom: 'Poste opérateur', nb: 4, ecrans: [E(27, 'fhd', 1), E(27, 'fhd', 1)] }], sources: { pc: 4, hdmi: 1 } });
  const exemple = cat => nettoyer({
    nom: 'Exemple : salle de supervision', client: 'Client fictif', site: 'Site de démonstration', cat: cat || CATALOGUE,
    salle: { W: 10, L: 12, H: 3.6 }, mur: { cols: 4, rows: 2, bas: 1, sources: 12 },
    postes: [{ nom: 'Poste opérateur', nb: 4, ecrans: [E(27, 'fhd', 4), E(27, 'fhd', 4), E(27, 'fhd', 1)] }, { nom: 'Poste superviseur', nb: 1, ecrans: [E(43, 'uhd', 9), E(27, 'qhd', 4)] }],
    sources: { pc: 8, hdmi: 2, cam: 24, vdi: 4, web: 2 }
  });
  // applique un catalogue à une affaire sans perdre la dalle qu'elle utilise
  function appliquerCatalogue(aff, cat) {
    const c = structuredClone(cat);
    if (!c.dalles.some(d => d.id === aff.mur.dalle)) c.dalles.push(aff.cat.dalles.find(d => d.id === aff.mur.dalle));
    return nettoyer({ ...aff, cat: c });
  }
  const ecrireFichier = aff => JSON.stringify({ type: 'avant-vente', v: 1, affaire: aff }, null, 1);
  function lireFichier(texte) {
    let x; try { x = JSON.parse(texte); } catch { throw new Error('Ce fichier est illisible. Choisissez un fichier enregistré depuis cet outil.'); }
    if (x?.type !== 'avant-vente' || !x.affaire?.mur || !x.affaire?.salle) throw new Error("Ce fichier n'est pas une affaire. Choisissez un fichier enregistré depuis cet outil.");
    return nettoyer(x.affaire);
  }
  // stockage : une clé par affaire, pour qu'une affaire abîmée ne bloque pas les autres
  const PRE = 'avant-vente:affaire:', CAT = 'avant-vente:catalogue';
  function Stock(ls) {
    const get = k => { try { return JSON.parse(ls.getItem(k)); } catch { return null; } };
    return {
      liste() { const r = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k.startsWith(PRE)) { const x = get(k); if (x?.mur) r.push(nettoyer(x)); } } return r.sort((a, b) => b.maj - a.maj); },
      ouvrir(id) { const x = get(PRE + id); return x?.mur ? nettoyer(x) : null; },
      ranger(a) { ls.setItem(PRE + a.id, JSON.stringify(a)); },
      supprimer(id) { ls.removeItem(PRE + id); },
      catalogue() { return nettoyerCatalogue(get(CAT) || CATALOGUE); },
      rangerCatalogue(c) { ls.setItem(CAT, JSON.stringify(c)); }
    };
  }
  root.Affaires = { LIM, TAILLES, CATALOGUE, uid, num, nettoyer, nettoyerCatalogue, neuve, exemple, appliquerCatalogue, ecrireFichier, lireFichier, Stock };
  if (typeof module !== 'undefined') module.exports = root.Affaires;
})(typeof window !== 'undefined' ? window : globalThis);
