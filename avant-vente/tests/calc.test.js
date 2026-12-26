const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../js/calc.js'), A = require('../js/affaires.js');
const avec = (f, base = A.exemple()) => { f(base); return A.nettoyer(base); };
test("l'exemple du calculateur d'origine : 26 HD, 61 View", () => {
  const { totaux: t, postes } = C.calculer(A.exemple());
  assert.equal(t.hd, 26); assert.equal(t.view, 61); assert.equal(postes[1].hdUnit, 6);
});
test('mur 4 × 3 en 55" : dimensions, poids, résolution', () => {
  const { mur } = C.calculer(avec(a => { a.mur.rows = 3; }));
  assert.equal(mur.kg, 264); assert.equal(mur.watt, 1800); assert.equal(mur.n, 12);
  assert.ok(Math.abs(mur.W - (4 * 1.2176 + 3 * 0.0035)) < 1e-9); assert.deepEqual([mur.rx, mur.ry], [7680, 3240]);
});
test('4 × 3 vers 5 × 3 change dalles, licences et décodeurs', () => {
  const f = n => C.calculer(avec(a => { a.mur.rows = 3; a.mur.cols = n; }));
  const [x, y] = [f(4), f(5)];
  assert.deepEqual([x.mur.n, x.mur.hd, x.mur.dec], [12, 12, 3]); assert.deepEqual([y.mur.n, y.mur.hd, y.mur.dec], [15, 15, 4]);
  assert.ok(y.mur.W > x.mur.W);
});
test('un écran 4K demande un décodeur ; la capacité se règle', () => {
  const p = a => { a.postes = [{ nom: '', nb: 2, ecrans: [{ res: 'uhd', taille: 43 }, { res: 'uhd', taille: 43 }], pos: [] }]; };
  assert.equal(C.calculer(avec(p)).postes[0].decUnit, 2);
  assert.equal(C.calculer(avec(a => { p(a); a.cat.decHD = 8; })).postes[0].decUnit, 1);
});
test('un décodeur par dalle 4K sur le mur', () => {
  const r = C.calculer(avec(a => { Object.assign(a.cat.dalles[0], { px: 3840, py: 2160 }); }));
  assert.deepEqual([r.mur.n, r.mur.dec], [8, 8]);
});
test('encodeurs par PC et passerelle', () => {
  const e = C.calculer(avec(a => { a.sources = { pc: 3, hdmi: 3, cam: 5, vdi: 0, web: 0 }; })).eq;
  assert.deepEqual([e.enc, e.pass, e.srv], [6, 0, 1]);
  assert.equal(C.calculer(A.exemple()).eq.pass, 1);
});
test('valeur absente : null, jamais 0, et signalée', () => {
  const r = C.calculer(avec(a => { a.mur.dalle = 'd27'; }));
  assert.equal(r.mur.watt, null); assert.ok(r.alertes.some(x => /consommation/.test(x.texte)));
});
test('sans poste ni source', () => {
  const r = C.calculer(avec(a => { a.postes = []; a.sources = {}; }));
  assert.deepEqual([r.totaux.hd, r.eq.enc, r.eq.pass, r.places.length], [8, 0, 0, 0]);
});
test('mur trop haut, trop large, rayon trop petit', () => {
  const al = f => C.calculer(avec(f)).alertes.map(x => x.texte).join();
  assert.match(al(a => { a.mur.rows = 5; }), /plus haut/); assert.match(al(a => { a.mur.cols = 9; }), /plus que la salle/);
  assert.match(al(a => { a.mur.cols = 12; a.mur.courbe = true; a.mur.rayon = 2; }), /rayon/);
});
test("trop de postes : alerte, et ceux qui sont placés restent dans la salle", () => {
  const a = avec(a => { a.postes[0].nb = 60; }), r = C.calculer(a);
  assert.ok(r.places.some(p => !p.ok)); assert.match(r.alertes.map(x => x.texte).join(), /ne tiennent pas/);
  for (const p of r.places.filter(p => p.ok)) { assert.ok(Math.abs(p.x) + p.w / 2 <= a.salle.W / 2 + 1e-9); assert.ok(p.z <= a.salle.L / 2 - 1); }
});
test('placement automatique : ni chevauchement, ni poste trop près', () => {
  for (const cols of [1, 4, 6]) { const r = C.calculer(avec(a => { a.mur.cols = cols; a.mur.courbe = true; })); assert.deepEqual(r.alertes.filter(x => x.niveau === 'erreur'), []); }
});
test('poste déplacé : position gardée, bornée, et trop près signalé', () => {
  const a = avec(a => { a.postes[0].pos = [{ x: 99, z: -99 }]; }), r = C.calculer(a);
  assert.ok(r.places[0].ok && r.places[0].x < 5); assert.match(r.alertes.map(x => x.texte).join(), /distance de lecture/);
  assert.ok(!r.alertes.some(x => /chevauchent/.test(x.texte)));
});
