const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../js/calc.js'), A = require('../js/affaires.js'), D = require('../js/dessins.js');
const go = (f = () => {}) => { const b = A.exemple(); f(b); const a = A.nettoyer(b), r = C.calculer(a); return { a, r, s: D.schema(a, r), m: D.mur(a, r) }; };
const nb = (s, n) => [...s.matchAll(new RegExp(`data-noeud="${n}" data-nb="(\\d+)"`, 'g'))].map(x => +x[1]);
test('le schéma porte les quantités calculées', () => {
  const { r, s } = go();
  assert.deepEqual([nb(s, 'PC'), nb(s, 'Encodeur'), nb(s, 'Passerelle'), nb(s, 'Serveur')], [[8], [r.eq.enc], [1], [1]]);
  assert.equal(nb(s, 'Décodeur').reduce((a, b) => a + b), r.eq.dec);
});
test('un nom contenant du HTML reste du texte', () => {
  const { s, m } = go(b => { b.postes[0].nom = '<img src=x>'; b.cat.dalles[0].nom = '<b>"x"'; });
  assert.ok(!/<img|<b>/.test(s + m));
});
test('cas limites : aucun NaN, SVG produit', () => {
  for (const f of [b => { b.postes = []; b.sources = {}; }, b => { b.mur.cols = 1; b.mur.rows = 10; }, b => { b.mur.cols = 16; b.mur.rows = 1; b.mur.bas = 0; }, b => { b.postes[0].ecrans = Array(12).fill({ res: '5k' }); }, b => { b.cat.passerelles = 0; }]) {
    const { s, m } = go(f); assert.ok(!/NaN|undefined|Infinity/.test(s + m)); assert.match(s, /^<svg.*<\/svg>$/s);
  }
});
