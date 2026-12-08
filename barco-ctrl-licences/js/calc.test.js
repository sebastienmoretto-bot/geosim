// node barco-ctrl-licences/js/calc.test.js
const assert = require('assert');
const C = require('./calc.js');
const ref = { w: 1920, h: 1080 };
const s = (w, h, sources = 0) => ({ w, h, sources });

assert.strictEqual(C.hdOf(1920, 1080, ref), 1);
assert.strictEqual(C.hdOf(3840, 2160, ref), 4);
// exemple validé : 2560x1440 + 1920x1200 = 1.78 + 1.11 = 2.89 -> 3 (et non 4 écran par écran)
let p = C.calcPoste({ count: 1, screens: [s(2560, 1440), s(1920, 1200)] }, ref);
assert.strictEqual(p.hdUnit, 3);
// arrondi par poste puis multiplication
p = C.calcPoste({ count: 2, screens: [s(3840, 2160, 6), s(1920, 1080, 1)] }, ref);
assert.deepStrictEqual([p.hdUnit, p.hdTotal, p.viewUnit, p.viewTotal], [5, 10, 7, 14]);
// pas d'arrondi parasite sur des valeurs entières
p = C.calcPoste({ count: 1, screens: [s(1920, 1080), s(1920, 1080), s(1920, 1080)] }, ref);
assert.strictEqual(p.hdUnit, 3);
// mur : un seul « poste »
let w = C.calcWall({ cols: 4, rows: 2, w: 1920, h: 1080, sources: 24 }, ref);
assert.deepStrictEqual([w.hdTotal, w.viewTotal], [8, 24]);
w = C.calcWall({ cols: 3, rows: 1, w: 2560, h: 1440, sources: 3 }, ref);
assert.strictEqual(w.hdTotal, 6); // 3 x 1.78 = 5.33 -> 6
// totaux
const all = C.calcAll({ ref, postes: [{ count: 2, screens: [s(3840, 2160, 6), s(1920, 1080, 1)] }], walls: [{ cols: 4, rows: 2, w: 1920, h: 1080, sources: 24 }] });
assert.deepStrictEqual([all.totals.hd, all.totals.view], [18, 38]);
// référence modifiable
assert.strictEqual(C.calcPoste({ count: 1, screens: [s(3840, 2160)] }, { w: 3840, h: 2160 }).hdUnit, 1);
// entrées vides / invalides
assert.strictEqual(C.calcPoste({ count: '', screens: [s('', '')] }, ref).hdTotal, 0);
// super ultra-large 5120x1440 = 3,56 -> 4
assert.strictEqual(C.calcPoste({ count: 1, screens: [s(5120, 1440)] }, ref).hdUnit, 4);
assert.ok(!C.RESOLUTIONS.some(r => r.w === 5120 && r.h === 2880));
console.log('OK — tous les tests passent');
