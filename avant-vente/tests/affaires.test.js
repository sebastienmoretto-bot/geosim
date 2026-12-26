const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../js/calc.js'), A = require('../js/affaires.js');
const faux = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k), key: i => [...m.keys()][i], get length() { return m.size; } }; };
test('données absurdes ramenées à des valeurs utilisables', () => {
  for (const x of [null, 3, [], { salle: 'x', mur: { cols: -4, rows: 'abc', bord: NaN }, postes: [null, { nb: 1e9, ecrans: 'x' }], sources: { pc: '12,4' }, cat: { dalles: [{}] } }]) {
    const a = A.nettoyer(x), r = C.calculer(a);
    assert.ok(Number.isFinite(r.totaux.hd) && Number.isFinite(r.mur.W)); assert.deepEqual(A.nettoyer(a), a);
  }
});
test('fichier : aller-retour fidèle', () => { const a = A.exemple(); a.postes[0].pos[1] = { x: 1, z: 2 }; assert.deepEqual(A.lireFichier(A.ecrireFichier(a)), a); });
test('fichier abîmé ou étranger refusé', () => {
  assert.throws(() => A.lireFichier('{"type":'), /illisible/);
  for (const t of ['null', '[]', '{"postes":[]}', '{"type":"avant-vente"}']) assert.throws(() => A.lireFichier(t), /pas une affaire/);
});
test('stockage : une affaire abîmée ne masque pas les autres', () => {
  const ls = faux(), s = A.Stock(ls), a = A.exemple(); s.ranger(a); ls.setItem('avant-vente:affaire:zz', '{oups');
  assert.deepEqual(s.liste().map(x => x.id), [a.id]); s.supprimer(a.id); assert.equal(s.liste().length, 0);
});
test("un catalogue modifié ne change pas une affaire, et l'application garde sa dalle", () => {
  const a = A.exemple(), c = structuredClone(A.CATALOGUE); c.dalles = [c.dalles[1]]; c.decHD = 8;
  assert.equal(a.cat.decHD, 4); const b = A.appliquerCatalogue(a, c); assert.equal(b.mur.dalle, 'd55'); assert.equal(b.cat.decHD, 8);
});
