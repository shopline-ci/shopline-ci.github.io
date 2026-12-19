/**
 * Récepteur de commandes — à coller dans Google Apps Script.
 * Gratuit, tourne dans votre compte Google. Crée lui-même sa feuille « Commandes boutique ».
 *
 * Sur https://script.google.com : Nouveau projet, puis :
 * 1. Collez tout ce fichier à la place du code existant, enregistrez.
 * 2. Choisissez la fonction « installer » en haut, cliquez sur Exécuter, autorisez.
 *    Votre clé d'administration s'affiche dans le journal d'exécution : gardez-la.
 * 3. Déployer > Nouveau déploiement > Application Web
 *    Exécuter en tant que : Moi · Qui a accès : Tout le monde. Copiez l'URL /exec.
 */

var ONGLET_CMD = 'Commandes', ONGLET_TK = 'Tickets';
var COLS_CMD = ['id', 'num', 'date', 'client', 'tel', 'ville', 'adr', 'produit', 'qte', 'prix', 'source', 'camp', 'statut', 'livreur', 'notes', 'data'];
var ENTETES_CMD = ['ID', 'N°', 'Date', 'Client', 'Téléphone', 'Ville', 'Adresse', 'Produit', 'Quantité', 'Montant', 'Source', 'Campagne', 'Statut', 'Livreur', 'Notes', 'Données (ne pas modifier)'];
var COLS_TK = ['id', 'num', 'date', 'sujet', 'statut', 'data'];
var ENTETES_TK = ['ID', 'N°', 'Date', 'Sujet', 'Statut', 'Données (ne pas modifier)'];

function classeur_() {
  var a = SpreadsheetApp.getActive();
  if (a) return a;
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('FEUILLE');
  if (id) return SpreadsheetApp.openById(id);
  var n = SpreadsheetApp.create('Commandes boutique');
  p.setProperty('FEUILLE', n.getId());
  var def = n.getSheets()[0];
  prepOnglet_(n, ONGLET_CMD, ENTETES_CMD);
  if (def.getName() !== ONGLET_CMD) n.deleteSheet(def);
  return n;
}

function installer() {
  var ss = classeur_();
  prepOnglet_(ss, ONGLET_CMD, ENTETES_CMD);
  prepOnglet_(ss, ONGLET_TK, ENTETES_TK);
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CLE')) p.setProperty('CLE', Utilities.getUuid().replace(/-/g, '').slice(0, 16));
  if (!p.getProperty('NUM')) p.setProperty('NUM', '1000');
  Logger.log('Installation terminée. Votre clé d\'administration : ' + p.getProperty('CLE'));
  Logger.log('Vos commandes seront enregistrées ici : ' + ss.getUrl());
}

function prepOnglet_(ss, nom, entetes) {
  var sh = ss.getSheetByName(nom) || ss.insertSheet(nom);
  sh.getRange(1, 1, 1, entetes.length).setValues([entetes]).setFontWeight('bold');
  sh.setFrozenRows(1);
  return sh;
}

function doGet() {
  return json_({ ok: true, service: 'commandes' });
}

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, erreur: 'format' }); }
  try {
    if (b.action === 'commande') return json_(nouvelleCommande_(b));
    var cle = PropertiesService.getScriptProperties().getProperty('CLE');
    if (!cle || b.cle !== cle) return json_({ ok: false, erreur: 'cle' });
    switch (b.action) {
      case 'tout': return json_({ ok: true, orders: lire_(ONGLET_CMD, COLS_CMD), tickets: lire_(ONGLET_TK, COLS_TK), cfg: lireCfg_() });
      case 'majCommande': ecrire_(ONGLET_CMD, COLS_CMD, b.o); return json_({ ok: true });
      case 'suppCommande': supprimer_(ONGLET_CMD, b.id); return json_({ ok: true });
      case 'majTicket': ecrire_(ONGLET_TK, COLS_TK, b.o); return json_({ ok: true });
      case 'suppTicket': supprimer_(ONGLET_TK, b.id); return json_({ ok: true });
      case 'numero': return json_({ ok: true, num: reserverNumeros_(Math.max(1, Math.min(500, parseInt(b.n, 10) || 1))) });
      case 'majConfig': PropertiesService.getScriptProperties().setProperty('CFG', JSON.stringify(b.cfg || {})); return json_({ ok: true });
    }
    return json_({ ok: false, erreur: 'action' });
  } catch (err) {
    return json_({ ok: false, erreur: String(err) });
  }
}

/* Commande envoyée par la page de vente (publique). */
function nouvelleCommande_(b) {
  var t = function (v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200); };
  if (t(b.site)) return { ok: true, num: 0 };                    // piège à robots
  var client = t(b.client, 80), tel = t(b.tel, 30), produit = t(b.produit, 160);
  if (!client || tel.replace(/\D/g, '').length < 8 || !produit) return { ok: false, erreur: 'champs' };
  if (/^[=+\-@]/.test(client)) client = "'" + client;            // pas de formule dans la feuille
  var cache = CacheService.getScriptCache(), cleDoublon = 'd_' + tel.replace(/\D/g, '') + '_' + produit.slice(0, 40);
  var deja = cache.get(cleDoublon);
  if (deja) return { ok: true, num: +deja, doublon: true };

  var verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    var p = PropertiesService.getScriptProperties();
    var num = (+p.getProperty('NUM') || 1000) + 1;
    p.setProperty('NUM', String(num));
    var now = Date.now();
    var o = {
      id: 'w' + now.toString(36) + Math.random().toString(36).slice(2, 6), num: num, cree: now,
      client: client, tel: tel, ville: t(b.ville, 80), adr: t(b.adr, 200), produit: produit,
      qte: Math.max(1, Math.min(99, parseInt(b.qte, 10) || 1)), prix: Math.max(0, +b.prix || 0),
      source: ['meta', 'tiktok', 'google', 'whatsapp'].indexOf(b.source) >= 0 ? b.source : 'autre',
      camp: t(b.camp, 80), statut: 'nouvelle', notes: t(b.notes, 300), livreur: '',
      hist: [{ s: 'nouvelle', t: now }], calls: [], page: t(b.page, 200)
    };
    ecrireSansVerrou_(ONGLET_CMD, COLS_CMD, o);
    cache.put(cleDoublon, String(num), 600);
    return { ok: true, num: num };
  } finally { verrou.releaseLock(); }
}

/* Réserve n numéros de commande à la suite et renvoie le premier. */
function reserverNumeros_(n) {
  var verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    var p = PropertiesService.getScriptProperties();
    var premier = (+p.getProperty('NUM') || 1000) + 1;
    p.setProperty('NUM', String(premier + n - 1));
    return premier;
  } finally { verrou.releaseLock(); }
}

function feuille_(nom) {
  var ss = classeur_();
  return ss.getSheetByName(nom) || prepOnglet_(ss, nom, nom === ONGLET_CMD ? ENTETES_CMD : ENTETES_TK);
}

function lire_(nom, cols) {
  var sh = feuille_(nom), n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, cols.length).getValues().filter(function (r) { return r[0]; }).map(function (r) {
    var o = {};
    try { o = JSON.parse(r[cols.length - 1] || '{}'); } catch (x) {}
    // Les colonnes visibles gagnent : une correction faite à la main dans la feuille est reprise.
    cols.forEach(function (c, i) { if (c !== 'data' && c !== 'date') o[c] = r[i] === '' ? (o[c] || '') : r[i]; });
    o.id = String(o.id); o.num = +o.num || o.num; o.qte = +o.qte || 1; o.prix = +o.prix || 0;
    if (o.tel != null) o.tel = String(o.tel);
    return o;
  });
}

function ligne_(cols, o) {
  return cols.map(function (c) {
    if (c === 'data') return JSON.stringify(o);
    if (c === 'date') return new Date(o.cree || Date.now());
    var v = o[c] == null ? '' : o[c];
    if (c === 'tel') return "'" + v;                         // garde le 0 du début
    if (typeof v === 'string' && /^[=+\-@]/.test(v)) return "'" + v;
    return v;
  });
}

function ecrire_(nom, cols, o) {
  var verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try { ecrireSansVerrou_(nom, cols, o); } finally { verrou.releaseLock(); }
}

function ecrireSansVerrou_(nom, cols, o) {
  if (!o || !o.id) throw new Error('commande sans id');
  var sh = feuille_(nom), n = sh.getLastRow() - 1, row = -1;
  if (n > 0) {
    var ids = sh.getRange(2, 1, n, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(o.id)) { row = i + 2; break; }
  }
  var v = [ligne_(cols, o)];
  if (row < 0) sh.appendRow(v[0]); else sh.getRange(row, 1, 1, cols.length).setValues(v);
}

function supprimer_(nom, id) {
  var verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    var sh = feuille_(nom), n = sh.getLastRow() - 1;
    if (n < 1) return;
    var ids = sh.getRange(2, 1, n, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === String(id)) sh.deleteRow(i + 2);
  } finally { verrou.releaseLock(); }
}

function lireCfg_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('CFG') || '{}'); } catch (x) { return {}; }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
