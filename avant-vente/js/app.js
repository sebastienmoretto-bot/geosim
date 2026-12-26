/* Interface : accueil, saisie, onglets, catalogue, exports et dossier PDF. */
(function () {
  'use strict';
  const C = window.Calc, A = window.Affaires, D = window.Dessins, { nf, s } = C, { esc, resNom } = D;
  const $ = i => document.getElementById(i), stock = A.Stock(localStorage), TABS = ['3d', 'schema', 'mur', 'lic'];
  let aff = null, res = null, onglet = '3d', scene = null, scene0 = false, minuterie = 0, enPanne = false;
  const nomDe = a => a.nom.trim() || 'Affaire sans nom';
  const jour = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  // ---- Enregistrement automatique
  function ecrire() {
    clearTimeout(minuterie); minuterie = 0; if (!aff) return;
    try { stock.ranger(aff); enPanne = false; } catch (e) { console.error(e); enPanne = true; }
    etat();
  }
  function etat() {
    if (!aff) return; const e = $('etat'); e.classList.toggle('erreur', enPanne);
    e.textContent = enPanne ? "Mémoire du navigateur pleine : enregistrez le fichier, ou retirez l'image du mur." : !aff.fichier ? 'Aucun fichier enregistré' : aff.fichier < aff.maj ? 'Modifiée depuis le dernier fichier' : 'Fichier à jour';
  }
  addEventListener('pagehide', () => { if (minuterie) ecrire(); });
  function change(a, forme) { aff = A.nettoyer(a); aff.maj = Date.now(); clearTimeout(minuterie); minuterie = setTimeout(ecrire, 300); if (forme) saisie(); montre(); }

  // ---- Accueil
  function accueil() {
    if (minuterie) ecrire(); aff = null; $('affaire').hidden = true; const z = $('accueil'); z.hidden = false; document.title = 'Avant-vente';
    const l = stock.liste();
    z.innerHTML = `<h1>Affaires d'avant-vente</h1><div class="barre"><button class="fort" data-act="creer">Créer une affaire</button><button data-act="importer">Importer un fichier</button><button data-act="exemple">Ouvrir un exemple</button><button data-act="catalogue">Catalogue</button></div>` +
      (l.length ? `<div class="defile"><table><thead><tr><th>Affaire</th><th>Client</th><th>Site</th><th>Modifiée le</th><th></th></tr></thead><tbody>${l.map(a => `<tr><td><button class="lien" data-ouvrir="${a.id}">${esc(nomDe(a))}</button></td><td>${esc(a.client)}</td><td>${esc(a.site)}</td><td>${jour(a.maj)}</td><td><button data-dupliquer="${a.id}">Dupliquer</button><button data-supprimer="${a.id}">Supprimer</button></td></tr>`).join('')}</tbody></table></div>`
        : `<p class="doux">Aucune affaire pour le moment. Créez-en une, ou ouvrez l'exemple pour voir le résultat.</p>`);
  }
  function ouvrir(a) {
    aff = a; enPanne = false; $('accueil').hidden = true; $('affaire').hidden = false; saisie(); $('saisie').scrollTop = 0; tab(onglet); ecrire();
  }

  // ---- Saisie
  const valeur = p => p.split('.').reduce((o, k) => o?.[k], aff);
  function ch(label, p, lim, cl = '', plus = '') {
    const [min, max, , ent] = A.LIM[lim]; return `<label class="${cl}">${label}<input type="number" data-p="${p}" data-lim="${lim}" min="${min}" max="${max}" step="${ent ? 1 : 'any'}" value="${valeur(p)}" ${plus}></label>`;
  }
  const tx = (label, p, n, cl = 'l6') => `<label class="${cl}">${label}<input type="text" data-p="${p}" maxlength="${n}" value="${esc(valeur(p))}"></label>`;
  const nu = (p, lim, lab) => ch('', p, lim).replace(/^<label class="">/, '').replace('</label>', '').replace('<input', `<input aria-label="${lab}"`);
  function saisie() {
    const f = document.activeElement?.dataset?.p, h = $('saisie').scrollTop, m = aff.mur;
    $('saisie').innerHTML = `
<fieldset><legend>Affaire</legend><div class="g">${tx('Nom', 'nom', 100)}${tx('Client', 'client', 100, 'l3')}${tx('Site', 'site', 100, 'l3')}${tx('Référence', 'ref', 60)}<label class="l6">Note, reprise en page de garde<textarea data-p="note" rows="2" maxlength="2000">${esc(aff.note)}</textarea></label></div></fieldset>
<fieldset><legend>Salle</legend><div class="g">${ch('Largeur (m)', 'salle.W', 'salle.W')}${ch('Longueur (m)', 'salle.L', 'salle.L')}${ch('Hauteur (m)', 'salle.H', 'salle.H')}</div></fieldset>
<fieldset><legend>Mur d'images</legend><div class="g"><label class="l6">Dalle<select data-p="mur.dalle">${aff.cat.dalles.map(d => `<option value="${d.id}"${d.id === m.dalle ? ' selected' : ''}>${esc(d.nom)}</option>`).join('')}</select></label>
${ch('Colonnes', 'mur.cols', 'mur.cols')}${ch('Lignes', 'mur.rows', 'mur.rows')}${ch('Bord (mm)', 'mur.bord', 'mur.bord')}${ch('Bas du mur (m)', 'mur.bas', 'mur.bas', 'l3')}${ch('Sources affichées', 'mur.sources', 'mur.sources', 'l3')}
<label class="coche l3"><input type="checkbox" data-p="mur.courbe"${m.courbe ? ' checked' : ''}>Mur courbe</label>${m.courbe ? ch('Rayon (m)', 'mur.rayon', 'mur.rayon', 'l3') : ''}</div></fieldset>
<fieldset><legend>Postes opérateurs</legend>${aff.postes.map((p, i) => `<div class="poste"><div class="g"><label style="grid-column:span 4">Type de poste<input type="text" data-p="postes.${i}.nom" maxlength="60" value="${esc(p.nom)}"></label>${ch('Nombre', `postes.${i}.nb`, 'poste.nb')}</div>
<table class="ecrans"><thead><tr><th style="width:27%">Taille (")</th><th>Résolution</th><th style="width:24%">Sources</th><th class="x"></th></tr></thead><tbody>${p.ecrans.map((e, j) => { const q = `postes.${i}.ecrans.${j}`; return `<tr><td>${nu(q + '.taille', 'ecran.taille', `Taille de l'écran ${j + 1} en pouces`)}</td><td><select data-p="${q}.res" aria-label="Résolution de l'écran ${j + 1}">${Object.entries(C.RES).map(([k, [n]]) => `<option value="${k}"${k === e.res ? ' selected' : ''}>${n}</option>`).join('')}</select></td><td>${nu(q + '.sources', 'ecran.sources', `Sources sur l'écran ${j + 1}`)}</td><td class="x">${p.ecrans.length > 1 ? `<button type="button" data-moins="${i}.${j}" aria-label="Retirer l'écran ${j + 1}" title="Retirer l'écran">×</button>` : ''}</td></tr>${e.res === 'perso' ? `<tr><td colspan="4"><div class="g">${ch('Largeur (px)', q + '.w', 'ecran.w', 'l3')}${ch('Hauteur (px)', q + '.h', 'ecran.h', 'l3')}</div></td></tr>` : ''}`; }).join('')}</tbody></table>
<div class="pied">${p.ecrans.length < 12 ? `<button type="button" class="lien" data-plus="${i}">Ajouter un écran</button>` : ''}<button type="button" class="lien" data-copie="${i}">Dupliquer</button><button type="button" class="lien" data-ote="${i}">Supprimer ce type</button></div></div>`).join('')}<button type="button" data-act="poste">Ajouter un type de poste</button></fieldset>
<fieldset><legend>Sources</legend><div class="g">${ch('PC', 'sources.pc', 'sources.pc', 'l3')}${ch('Sorties HDMI par PC', 'sources.hdmi', 'sources.hdmi', 'l3')}${ch('Caméras', 'sources.cam', 'sources.cam')}${ch('Sessions VDI', 'sources.vdi', 'sources.vdi')}${ch('Pages web', 'sources.web', 'sources.web')}</div></fieldset>`;
    $('saisie').scrollTop = h; if (f) document.querySelector(`#saisie [data-p="${CSS.escape(f)}"]`)?.focus();
  }
  function pose(p, v) { const a = structuredClone(aff), k = p.split('.'), fin = k.pop(); k.reduce((o, x) => o[x], a)[fin] = v; return a; }
  $('saisie').addEventListener('submit', e => e.preventDefault());
  $('saisie').addEventListener('input', e => {
    const t = e.target, p = t.dataset.p; if (!p || t.tagName === 'SELECT' || t.type === 'checkbox') return;
    // pendant la frappe, seule une valeur complète et dans les bornes est prise
    if (t.type === 'number') { const v = t.valueAsNumber; if (!Number.isFinite(v) || A.num(t.dataset.lim, v) !== v) return; change(pose(p, v)); } else change(pose(p, t.value));
  });
  $('saisie').addEventListener('change', e => {
    const t = e.target, p = t.dataset.p; if (!p) return;
    if (t.type === 'number') { const v = A.num(t.dataset.lim, t.value, valeur(p)); if (v !== valeur(p)) change(pose(p, v)); t.value = valeur(p); }
    else if (p === 'mur.dalle') { const a = pose(p, t.value); a.mur.bord = a.cat.dalles.find(d => d.id === t.value).bord; change(a, 1); }
    else if (t.tagName === 'SELECT') change(pose(p, t.value), 1);
    else if (t.type === 'checkbox') change(pose(p, t.checked), 1);
  });
  $('saisie').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, a = structuredClone(aff);
    if (d.act === 'poste') { a.postes.push({ nom: 'Nouveau poste', nb: 1, ecrans: [{}, {}] }); change(a, 1); const l = document.querySelectorAll('#saisie .poste'); l[l.length - 1]?.querySelector('input').select(); }
    else if (d.plus) { const l = a.postes[+d.plus].ecrans; l.push({ ...l.at(-1) }); change(a, 1); }
    else if (d.moins) { const [i, j] = d.moins.split('.'); a.postes[i].ecrans.splice(j, 1); change(a, 1); }
    else if (d.copie) { const p = structuredClone(a.postes[d.copie]); p.nom += ' (copie)'; p.pos = []; a.postes.splice(+d.copie + 1, 0, p); change(a, 1); }
    else if (d.ote) { const av = aff, id = aff.id; a.postes.splice(d.ote, 1); change(a, 1); toast('Type de poste supprimé', () => { if (aff?.id === id) change(av, 1); }); }
  });

  // ---- Documents
  const ou = (v, u) => v == null ? 'à renseigner' : `${nf(v, 1)} ${u}`;
  const chiffres = () => [['Dimensions du mur', `${nf(res.mur.W, 2)} × ${nf(res.mur.H, 2)} m`], ['Résolution', `${res.mur.rx} × ${res.mur.ry}`], ['Sorties HD', nf(res.totaux.hd)], ['Licences View', nf(res.totaux.view)], ['Encodeurs', nf(res.eq.enc)], ['Décodeurs', nf(res.eq.dec)]];
  const htmlChiffres = l => `<div class="chiffres">${l.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>`;
  const lignesMur = () => { const m = res.mur, x = aff.mur; return [['Dalle', m.dalle.nom], ['Matrice', `${x.cols} × ${x.rows}, ${s(m.n, 'dalle')}`], ['Forme', x.courbe ? `Courbe, rayon ${nf(x.rayon, 2)} m, ${nf(m.emprise, 2)} m de large hors tout` : 'Plat'], ['Dimensions' + (x.courbe ? ' développées' : ''), `${nf(m.W * 1000)} × ${nf(m.H * 1000)} mm`], ['Diagonale', `${nf(m.diagPo)}"`], ['Bord entre images', `${nf(x.bord, 2)} mm`], ['Hauteur du bas et du haut', `${nf(x.bas, 2)} m et ${nf(m.haut, 2)} m`], ['Résolution totale', `${m.rx} × ${m.ry} px`], ['Pas de pixel', `${nf(m.pas, 3)} mm`], ['Poids des dalles', ou(m.kg, 'kg')], ['Consommation', ou(m.watt, 'W')], ['Distance minimale de lecture', `${nf(m.dmin, 1)} m`], ['Recul conseillé', `${nf(m.reculMin, 1)} à ${nf(m.reculMax, 1)} m`], ['Sources affichées', nf(m.view)]]; };
  const tableau = l => `<table><tbody>${l.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
  function licences() {
    const t = res.totaux, l = aff.postes.map((p, i) => [p.nom || 'Poste', `${s(p.nb, 'poste')} de ${s(p.ecrans.length, 'écran')} (${[...new Set(p.ecrans.map(resNom))].join(', ')})`, res.postes[i].hdBrut, res.postes[i].hdUnit, res.postes[i].hd, res.postes[i].view]);
    l.push(["Mur d'images", s(res.mur.n, 'dalle'), res.mur.hdBrut, res.mur.hd, res.mur.hd, res.mur.view]);
    return `<div class="gros"><div><b>${nf(t.hd)}</b><span>sorties HD</span></div><div><b>${nf(t.view)}</b><span>licences View</span></div></div>
<table><thead><tr><th>Élément</th><th>Composition</th><th class="n">HD par poste</th><th class="n">Arrondi</th><th class="n">Sorties HD</th><th class="n">Licences View</th></tr></thead><tbody>${l.map(([n, c, ...v]) => `<tr><td>${esc(n)}</td><td>${esc(c)}</td>${v.map(x => `<td class="n">${nf(x, 2)}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><td colspan="4">Total</td><td class="n">${nf(t.hd)}</td><td class="n">${nf(t.view)}</td></tr></tfoot></table>`;
  }
  const regles = () => `<ul class="regles"><li>Une sortie HD vaut 1920 × 1080 pixels : un écran 4K en vaut 4.</li><li>Les écrans d'un poste s'additionnent, puis on arrondit au supérieur, poste par poste. Le mur compte comme un seul poste.</li><li>Une source affichée vaut une licence View, même si elle est affichée ailleurs.</li></ul>`;
  const hypotheses = () => { const c = aff.cat; return `<ul class="regles"><li>Encodeur NGS-D440 : ${s(c.encEntrees, 'entrée')} HDMI, un encodeur n'est jamais partagé entre deux PC.</li><li>Décodeur SAN-050 : ${s(c.decSorties, 'sortie')} et ${nf(c.decHD, 2)} HD au plus, comptés pour le mur puis pour chaque poste.</li><li>Caméras IP reliées directement au réseau. Passerelle comptée s'il y a une session VDI ou une page web.</li><li>Distance minimale de lecture : pas de pixel (mm) × 3,438 m. Recul conseillé : 1,5 à 2,5 fois la diagonale du mur.</li></ul>`; };

  function montre() {
    res = C.calculer(aff); $('titre').textContent = nomDe(aff); document.title = nomDe(aff); etat();
    const er = res.alertes.filter(x => x.niveau === 'erreur'), inf = res.alertes.filter(x => x.niveau === 'info'), ouvert = $('bilan').querySelector('details')?.open;
    $('bilan').innerHTML = htmlChiffres(chiffres()) + (er.length ? `<ul class="alertes">${er.map(x => `<li class="erreur">${esc(x.texte)}</li>`).join('')}</ul>` : '') + (inf.length ? `<details${ouvert ? ' open' : ''}><summary>${s(inf.length, 'valeur')} à confirmer dans le catalogue</summary><ul class="alertes">${inf.map(x => `<li>${esc(x.texte)}</li>`).join('')}</ul></details>` : '');
    if (onglet === 'schema') $('schema').innerHTML = D.schema(aff, res);
    if (onglet === 'mur') { $('mur').innerHTML = D.mur(aff, res); $('fiche').innerHTML = tableau(lignesMur()); }
    if (onglet === 'lic') $('v-lic').innerHTML = licences() + regles();
    if (onglet === '3d') { salle3d()?.maj(aff, res); $('sansImage').hidden = !aff.image; $('replacer').hidden = !aff.postes.some(p => p.pos.some(Boolean)); }
  }
  function salle3d() {
    if (scene0) return scene; scene0 = true;
    try { scene = window.Scene3D($('cv'), { deplace, choisit: q => { $('sel').textContent = q ? `${aff.postes[q.t].nom || 'Poste'} ${q.i + 1}, à ${nf(q.dist, 1)} m du mur` : ''; } }); scene.taille(); }
    catch (e) { console.error(e); $('cv').parentElement.innerHTML = "<p id=\"sel\" style=\"top:12px\">La 3D n'est pas disponible : activez l'accélération graphique du navigateur, puis rechargez la page.</p>"; }
    return scene;
  }
  // au premier déplacement, toutes les positions sont figées pour que les autres postes ne bougent pas
  function deplace(n, x, z) {
    const a = structuredClone(aff); res.places.forEach((q, i) => { if (q.ok) a.postes[q.t].pos[q.i] = i === n ? { x, z } : { x: q.x, z: q.z }; }); change(a); scene.choisir(n);
  }
  function tab(k, focus) {
    onglet = k; for (const t of TABS) { const b = $('o-' + t), on = t === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('v-' + t).hidden = !on; if (on && focus) b.focus(); }
    if (k === '3d') salle3d()?.taille(); montre();
  }
  $('onglets').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) tab(b.id.slice(2)); });
  $('onglets').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) tab(TABS[(TABS.indexOf(onglet) + d + 4) % 4], 1); });

  // ---- Fichiers
  const nomFichier = x => nomDe(aff).replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 80) + x;
  function telecharge(url, nom) { const a = document.createElement('a'); a.href = url; a.download = nom; document.body.append(a); a.click(); a.remove(); }
  function texte(t, type, nom) { const u = URL.createObjectURL(new Blob([t], { type })); telecharge(u, nom); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  async function png(svg, nom) {
    try { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth * 2; c.height = im.naturalHeight * 2; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); telecharge(c.toDataURL('image/png'), nom); }
    catch (e) { console.error(e); toast("L'image n'a pas pu être créée. Réessayez."); }
  }
  $('import').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const a = A.lireFichier(await f.text()); if (stock.ouvrir(a.id)) { a.id = A.uid(); a.nom = nomDe(a) + ' (importée)'; } ouvrir(a); toast('Affaire importée'); } catch (x) { toast(x.message); }
  };
  $('image').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f), id = aff.id;
    try { const im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, 1920 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, im.width * k); c.height = Math.max(1, im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); if (aff?.id === id) change({ ...aff, image: c.toDataURL('image/jpeg', 0.82) }); }
    catch { toast("Cette image n'a pas pu être lue. Essayez un fichier PNG ou JPEG."); } finally { URL.revokeObjectURL(u); }
  };

  // ---- Dossier PDF
  async function dossier() {
    let v3 = ''; const sc = salle3d();
    if (sc) { sc.maj(aff, res); v3 = `<section class="page"><h2>Plan 3D</h2><div class="duo"><figure><img src="${sc.capture('angle', 1800, 1300)}" alt=""><figcaption>Vue d'ensemble</figcaption></figure><figure><img src="${sc.capture('dessus', 1100, 1300)}" alt=""><figcaption>Vue de dessus, salle de ${nf(aff.salle.W, 2)} × ${nf(aff.salle.L, 2)} m, ${nf(aff.salle.H, 2)} m sous plafond</figcaption></figure></div></section>`; }
    const sur = [aff.client, aff.site, aff.ref && 'Référence ' + aff.ref, jour(Date.now())].filter(Boolean);
    $('dossier').innerHTML = `<section class="page garde"><div><h1>${esc(nomDe(aff))}</h1><p class="sur">${sur.map(esc).join('<br>')}</p></div><p class="note">${esc(aff.note)}</p>${htmlChiffres(chiffres())}</section>${v3}
<section class="page"><h2>Schéma d'architecture</h2>${D.schema(aff, res)}</section><section class="page"><h2>Mur d'images</h2>${D.mur(aff, res)}</section>
<section class="page libre"><h2>Fiche technique du mur</h2>${tableau(lignesMur())}</section><section class="page libre"><h2>Licences</h2>${licences()}<h3>Règles de calcul</h3>${regles()}</section><section class="page libre"><h2>Hypothèses</h2>${hypotheses()}${res.alertes.length ? `<h3>Points à confirmer ou à corriger</h3><ul class="regles">${res.alertes.map(x => `<li>${esc(x.texte)}</li>`).join('')}</ul>` : ''}</section>`;
    await Promise.all([...$('dossier').querySelectorAll('img')].map(i => i.decode().catch(() => {}))); print();
  }

  // ---- Catalogue
  const COLS = [['nom', 'Nom'], ['w', 'Largeur utile (mm)'], ['h', 'Hauteur utile (mm)'], ['px', 'Pixels larg.'], ['py', 'Pixels haut.'], ['bord', 'Bord (mm)'], ['kg', 'Poids (kg)'], ['watt', 'Conso. (W)']];
  function catalogue() {
    const c = aff ? structuredClone(aff.cat) : stock.catalogue(), dg = $('dlg');
    const lit = () => { dg.querySelectorAll('[data-d]').forEach(i => { const [n, k] = i.dataset.d.split('.'); c.dalles[n][k] = i.type === 'checkbox' ? i.checked : i.value; }); dg.querySelectorAll('[data-c]').forEach(i => { c[i.dataset.c] = i.type === 'checkbox' ? i.checked : i.value; }); };
    const cap = (k, l) => { const [min, max, , ent] = A.LIM['cat.' + k]; return `<label>${l}<input type="number" required data-c="${k}" min="${min}" max="${max}" step="${ent ? 1 : 'any'}" value="${c[k]}"></label>`; };
    const des = () => {
      dg.innerHTML = `<form><h2 id="dlg-t">Catalogue</h2><p class="doux">${aff ? 'Vos changements valent pour cette affaire et pour les prochaines. Les autres affaires existantes gardent leurs valeurs.' : 'Ces valeurs servent aux prochaines affaires. Les affaires existantes gardent les leurs.'}</p>
<div class="defile"><table class="cat"><thead><tr>${COLS.map(x => `<th>${x[1]}</th>`).join('')}<th>Confirmé</th><th></th></tr></thead><tbody>${c.dalles.map((d, i) => `<tr>${COLS.map(([k, l]) => { const q = A.LIM['dalle.' + k]; return `<td><input ${q ? `type="number" min="${q[0]}" max="${q[1]}" step="${q[3] ? 1 : 'any'}"` : 'type="text" maxlength="60"'} ${k === 'kg' || k === 'watt' ? 'placeholder="?"' : 'required'} data-d="${i}.${k}" aria-label="${l}, dalle ${i + 1}" value="${esc(d[k] ?? '')}"></td>`; }).join('')}<td><input type="checkbox" data-d="${i}.ok" aria-label="Valeurs confirmées, dalle ${i + 1}"${d.ok ? ' checked' : ''}></td><td>${c.dalles.length > 1 && d.id !== aff?.mur.dalle ? `<button type="button" data-od="${i}">Retirer</button>` : ''}</td></tr>`).join('')}</tbody></table></div><button type="button" data-ad>Ajouter une dalle</button>
<h2 style="margin:24px 0 10px;font-size:17px">Équipements CTRL</h2><div class="caps">${cap('decHD', 'HD par décodeur SAN-050')}${cap('decSorties', 'Sorties par décodeur')}${cap('encEntrees', 'Entrées par encodeur NGS-D440')}${cap('passerelles', 'Passerelles (si VDI ou web)')}${cap('serveurs', 'Serveurs CTRL')}<label class="coche"><input type="checkbox" data-c="ok"${c.ok ? ' checked' : ''}>Valeurs confirmées</label></div>
<div class="barre"><button class="fort">Enregistrer le catalogue</button><button type="button" data-ferme>Annuler</button></div></form>`;
    };
    des(); dg.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('ferme' in b.dataset) dg.close(); else if ('ad' in b.dataset) { lit(); c.dalles.push({ id: A.uid(), nom: 'Nouvelle dalle', w: 1217.6, h: 684.9, px: 1920, py: 1080, bord: 0, kg: null, watt: null, ok: false }); des(); [...dg.querySelectorAll('[data-d$=".nom"]')].at(-1).select(); } else if (b.dataset.od) { lit(); c.dalles.splice(b.dataset.od, 1); des(); } };
    dg.onsubmit = e => {
      e.preventDefault(); lit(); const n = A.nettoyerCatalogue(c);
      try { stock.rangerCatalogue(n); } catch { return toast("Mémoire du navigateur pleine : le catalogue n'a pas été enregistré."); }
      if (aff) { const a = A.appliquerCatalogue(aff, n), av = aff.cat.dalles.find(d => d.id === aff.mur.dalle), ap = a.cat.dalles.find(d => d.id === a.mur.dalle); if (aff.mur.bord === av.bord) a.mur.bord = ap.bord; change(a, 1); }
      dg.close(); toast('Catalogue enregistré');
    };
    if (!dg.open) dg.showModal();
  }
  function supprimer(id) {
    const a = stock.ouvrir(id), dg = $('dlg'); if (!a) return accueil();
    dg.innerHTML = `<form><h2 id="dlg-t">Supprimer « ${esc(nomDe(a))} » ?</h2><p>L'affaire disparaît de ce navigateur. Un fichier déjà enregistré sur votre PC reste intact.</p><div class="barre"><button type="button" data-ferme>Garder l'affaire</button><button class="erreur">Supprimer l'affaire</button></div></form>`;
    dg.onclick = e => { if (e.target.closest('[data-ferme]')) dg.close(); }; dg.onsubmit = e => { e.preventDefault(); stock.supprimer(id); dg.close(); accueil(); toast('Affaire supprimée'); }; dg.showModal();
  }
  let tt; function toast(t, annule) { const z = $('toast'); z.textContent = t; if (annule) { const b = document.createElement('button'); b.textContent = 'Annuler'; b.onclick = () => { z.hidden = true; annule(); }; z.append(b); } z.hidden = false; clearTimeout(tt); tt = setTimeout(() => { z.hidden = true; }, annule ? 8000 : 4500); }

  const ACT = {
    creer: () => { ouvrir(A.neuve(stock.catalogue())); document.querySelector('[data-p="nom"]').focus(); }, exemple: () => ouvrir(A.exemple(stock.catalogue())), importer: () => $('import').click(), catalogue,
    fichier: () => { aff.fichier = aff.maj; texte(A.ecrireFichier(aff), 'application/json', nomFichier('.json')); ecrire(); }, pdf: dossier,
    sansImage: () => change({ ...aff, image: '' }), replacer: () => { const a = structuredClone(aff); a.postes.forEach(p => { p.pos = []; }); change(a); },
    png3d: () => scene && telecharge(scene.capture(null, 1920, 1080), nomFichier(' - 3D.png')), svgSchema: () => texte(D.schema(aff, res), 'image/svg+xml', nomFichier(' - schéma.svg')), pngSchema: () => png(D.schema(aff, res), nomFichier(' - schéma.png')), pngMur: () => png(D.mur(aff, res), nomFichier(' - mur.png')),
    copieMur: () => navigator.clipboard.writeText(lignesMur().map(x => x.join(' : ')).join('\n')).then(() => toast('Fiche copiée'), () => toast('La copie est bloquée par le navigateur. Sélectionnez le tableau, puis copiez-le.'))
  };
  $('app').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.closest('#saisie')) return; const d = b.dataset;
    if (d.act) ACT[d.act](); else if (d.vue) scene?.vue(d.vue); else if (d.ouvrir) { const a = stock.ouvrir(d.ouvrir); a ? ouvrir(a) : accueil(); }
    else if (d.dupliquer) { const a = stock.ouvrir(d.dupliquer); a.id = A.uid(); a.nom = nomDe(a) + ' (copie)'; a.maj = Date.now(); a.fichier = 0; try { stock.ranger(a); } catch { toast("Mémoire du navigateur pleine : l'affaire n'a pas été dupliquée."); } accueil(); }
    else if (d.supprimer) supprimer(d.supprimer);
  });
  $('retour').onclick = accueil;
  accueil();
})();
