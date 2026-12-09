/* ============================================================
   SUIVI D'UTILISATION — à coller dans Google Sheets
   (Extensions > Apps Script), puis à déployer en « Application Web ».
   Ne reçoit QUE le nom associé au code d'accès. Aucune facture,
   aucun client, aucun montant n'est jamais envoyé.
   ============================================================ */

// Empreinte de TON code administrateur (la même que dans config.js)
var ADMIN_EMPREINTE = '5f3f699187b8e358d19a608b4e577adbfcff1babf68b6909c594621d6b070fb1';

function feuille_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Utilisation') || ss.insertSheet('Utilisation');
  if (sh.getLastRow() === 0) sh.appendRow(['Nom', 'Première utilisation', 'Dernière utilisation', "Jours d'utilisation"]);
  return sh;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sha256_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

// L'application signale une utilisation (une fois par jour et par appareil)
function doPost(e) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var nom = String(JSON.parse(e.postData.contents).nom || '').slice(0, 80);
    if (!nom) return json_({ ok: false });
    var sh = feuille_(), rows = sh.getDataRange().getValues(), now = new Date();
    for (var i = 1; i < rows.length; i++) {
      if (rows[i][0] === nom) {
        sh.getRange(i + 1, 3).setValue(now);
        sh.getRange(i + 1, 4).setValue((Number(rows[i][3]) || 0) + 1);
        return json_({ ok: true });
      }
    }
    sh.appendRow([nom, now, now, 1]);
    return json_({ ok: true });
  } finally { lock.releaseLock(); }
}

// L'écran Admin de l'application lit le tableau (code administrateur exigé)
function doGet(e) {
  var cle = (e.parameter && e.parameter.cle) || '';
  if (sha256_('fg1|' + cle.trim()) !== ADMIN_EMPREINTE) return json_({ ok: false, erreur: 'Code administrateur incorrect.' });
  var lignes = feuille_().getDataRange().getValues().slice(1).map(function (r) {
    return { nom: r[0], premiere: r[1], derniere: r[2], ouvertures: r[3] };
  });
  return json_({ ok: true, lignes: lignes });
}
