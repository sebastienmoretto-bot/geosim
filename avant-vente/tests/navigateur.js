// Vérification réelle, ouverte en file:// et réseau coupé : node tests/navigateur.js <dossier de captures>
const { chromium } = require('playwright'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
(async () => {
  const S = process.argv[2]; fs.mkdirSync(S, { recursive: true });
  const b = await chromium.launch(), cx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true, acceptDownloads: true }), p = await cx.newPage();
  const err = [], req = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error') err.push(m.text()); }); p.on('request', r => { if (/^(http|ws)/.test(r.url())) req.push(r.url()); });
  const shot = n => p.screenshot({ path: `${S}/${n}.png` }), champ = k => p.locator(`#saisie [data-p="${k}"]`), bilan = () => p.locator('#bilan').innerText();
  const telecharge = async nom => { const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: nom, exact: true }).filter({ visible: true }).click()]); const f = `${S}/${d.suggestedFilename()}`; await d.saveAs(f); assert.ok(fs.statSync(f).size > 500, nom); return f; };
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await shot('01-accueil');
  await p.getByRole('button', { name: 'Ouvrir un exemple' }).click(); await p.waitForTimeout(800); await shot('02-3d');
  assert.match(await bilan(), /26[\s\S]*61/); await p.getByRole('button', { name: 'Dessus' }).click(); await p.waitForTimeout(300); await shot('03-dessus');
  // déplacer un poste à la souris
  const c = await p.locator('#cv').boundingBox(); let pris = false;
  for (let dy = 0; dy < 200 && !pris; dy += 15) { await p.mouse.move(c.x + c.width / 2 + 60, c.y + c.height / 2 + dy); await p.mouse.down(); pris = !!(await p.locator('#sel').innerText()); if (pris) { await p.mouse.move(c.x + c.width / 2 + 60, c.y + c.height / 2 + dy + 60, { steps: 5 }); } await p.mouse.up(); if (!pris) await p.getByRole('button', { name: 'Dessus' }).click(); }
  assert.ok(pris, 'poste saisi'); assert.ok(await p.locator('#replacer').isVisible()); await shot('04-deplace');
  await telecharge('Enregistrer en PNG'); await p.locator('#replacer').click();
  await p.locator('#o-schema').click(); await shot('05-schema'); await telecharge('Enregistrer en PNG'); await telecharge('Enregistrer en SVG');
  await p.locator('#o-mur').click(); await shot('06-mur'); await telecharge('Enregistrer en PNG'); await p.locator('#o-lic').click(); await shot('07-licences');
  // une saisie met tout à jour ; champ vidé ou hors bornes
  await champ('mur.cols').fill('5'); assert.match(await bilan(), /28/); assert.match(await p.locator('#v-lic').innerText(), /28/);
  await champ('mur.cols').fill(''); await champ('mur.rows').focus(); assert.equal(await champ('mur.cols').inputValue(), '5');
  await champ('mur.rows').fill('99'); await champ('mur.cols').focus(); assert.equal(await champ('mur.rows').inputValue(), '10'); assert.match(await bilan(), /plus haut que la salle/); await champ('mur.rows').fill('2');
  await champ('nom').fill('<b>Test</b> & Cie'); assert.equal(await p.locator('#titre').innerText(), '<b>Test</b> & Cie');
  // catalogue
  await p.getByRole('button', { name: 'Catalogue' }).click(); await shot('08-catalogue'); await p.locator('[data-c="decHD"]').fill('8'); await p.getByRole('button', { name: 'Enregistrer le catalogue' }).click();
  // fichier, rechargement, import
  const f = await telecharge('Enregistrer le fichier'); await p.waitForTimeout(400); await p.reload(); assert.equal(await p.locator('[data-ouvrir]').count(), 1);
  await p.locator('[data-ouvrir]').click(); assert.equal(await champ('mur.cols').inputValue(), '5'); assert.equal(await p.locator('#etat').innerText(), 'Fichier à jour');
  await p.locator('#retour').click(); fs.writeFileSync(`${S}/abime.json`, '{"x":1}'); await p.locator('#import').setInputFiles(`${S}/abime.json`); await p.getByText("n'est pas une affaire").waitFor();
  await p.locator('#import').setInputFiles(f); await p.waitForTimeout(500); assert.match(await p.locator('#titre').innerText(), /importée/);
  await p.locator('#retour').click(); assert.equal(await p.locator('[data-ouvrir]').count(), 2); await p.locator('[data-supprimer]').first().click(); await p.getByRole('button', { name: "Supprimer l'affaire" }).click(); assert.equal(await p.locator('[data-ouvrir]').count(), 1);
  // mur courbe, image, PDF
  await p.getByRole('button', { name: 'Ouvrir un exemple' }).click(); await p.locator('#o-3d').click(); await champ('mur.courbe').check(); await p.locator('#image').setInputFiles(`${S}/01-accueil.png`); await p.waitForTimeout(700); await p.getByRole('button', { name: 'Face au mur' }).click(); await p.waitForTimeout(300); await shot('09-courbe');
  await p.evaluate(() => { window.print = () => { window.imprime = 1; }; }); await p.getByRole('button', { name: 'Dossier PDF' }).click(); await p.waitForFunction(() => window.imprime); await p.pdf({ path: `${S}/dossier.pdf`, preferCSSPageSize: true, printBackground: true });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.locator('#o-mur').click(); await shot('10-sombre'); await p.setViewportSize({ width: 1100, height: 760 }); await p.locator('#o-3d').click(); await p.waitForTimeout(300); await shot('11-etroit');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'débordement');
  assert.deepEqual(req, []); assert.deepEqual(err, []); console.log('Vérification navigateur : OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
