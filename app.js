/* Facturation Garage — application (tout reste sur l'appareil) */
(function () {
  'use strict';

  /* ================= Données de référence ================= */
  var PAYS_G = {
    LU: { nom: 'Luxembourg', tva: [17, 14, 8, 3, 0], std: 17, comm: true,
      legal: [['rcs', 'RCS Luxembourg', 'B123456'], ['autor', "Autorisation d'établissement n°", '10012345/1'], ['tva', 'N° TVA', 'LU12345678']],
      mPart: 'En cas de retard de paiement, des intérêts de retard au taux légal seront appliqués.',
      mPro: 'En cas de retard de paiement, des intérêts de retard au taux légal seront appliqués.',
      franchise: 'Régime de franchise de la TVA (petite entreprise) : TVA non facturée.' },
    FR: { nom: 'France', tva: [20, 10, 5.5, 2.1, 0], std: 20, comm: false,
      legal: [['siret', 'SIRET', '123 456 789 00012'], ['rcs', 'RCS / RM', 'RCS Metz 123 456 789'], ['capital', 'Capital social', '10 000 € (facultatif)'], ['tva', 'N° TVA intracom.', 'FR12345678901']],
      mPart: '',
      mPro: "Pénalités de retard : trois fois le taux d'intérêt légal. Indemnité forfaitaire pour frais de recouvrement : 40 €. Pas d'escompte pour paiement anticipé.",
      franchise: 'TVA non applicable, art. 293 B du CGI.' },
    BE: { nom: 'Belgique', tva: [21, 12, 6, 0], std: 21, comm: true,
      legal: [['bce', "N° d'entreprise", '0123.456.789'], ['rpm', 'RPM', 'RPM Liège'], ['tva', 'N° TVA', 'BE0123456789']],
      mPart: 'En cas de retard de paiement, des intérêts de retard au taux légal seront dus.',
      mPro: 'En cas de retard de paiement, des intérêts de retard au taux légal seront dus.',
      franchise: 'Régime particulier de franchise des petites entreprises : TVA non applicable.' },
    DE: { nom: 'Allemagne', tva: [19, 7, 0], std: 19, comm: false,
      legal: [['stnr', 'Steuernummer', '12/345/67890'], ['ustid', 'USt-IdNr.', 'DE123456789'], ['hr', 'Handelsregister', 'Amtsgericht … HRB …'], ['gf', 'Geschäftsführer', '']],
      mPart: "Paiement sans escompte jusqu'à la date d'échéance.",
      mPro: "Paiement sans escompte jusqu'à la date d'échéance.",
      franchise: 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.' }
  };
  var UE = { LU: 'Luxembourg', FR: 'France', BE: 'Belgique', DE: 'Allemagne', NL: 'Pays-Bas', IT: 'Italie', ES: 'Espagne', PT: 'Portugal', AT: 'Autriche', IE: 'Irlande', DK: 'Danemark', SE: 'Suède', FI: 'Finlande', PL: 'Pologne', CZ: 'Tchéquie', SK: 'Slovaquie', SI: 'Slovénie', HU: 'Hongrie', RO: 'Roumanie', BG: 'Bulgarie', HR: 'Croatie', GR: 'Grèce', CY: 'Chypre', MT: 'Malte', EE: 'Estonie', LV: 'Lettonie', LT: 'Lituanie' };
  var HORS = { CH: 'Suisse', GB: 'Royaume-Uni', XX: 'Autre pays (hors UE)' };
  var ALL = Object.assign({}, UE, HORS);

  /* ================= Outils ================= */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function num(v) { var x = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? x : 0; }
  function r2(v) { return Math.round((v + 1e-9) * 100) / 100; }
  function eur(v) {
    var s = Math.abs(v).toFixed(2).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (v < -0.0049 ? '- ' : '') + s[0] + ',' + s[1] + ' €';
  }
  function fnum(v) { return String(r2(v)).replace('.', ','); }
  function pct(v) { return String(v).replace('.', ',') + ' %'; }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fdate(iso) { if (!iso) return ''; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function addDays(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600); }

  /* ================= Stockage ================= */
  var KEY = 'fg_data_v1', KAUTH = 'fg_auth_v1', KDRAFT = 'fg_draft_v1';
  function defSettings(p) {
    var P = PAYS_G[p || 'LU'];
    return {
      pays: p || 'LU', nom: '', forme: '', rue: '', cp: '', ville: '', tel: '', email: '', web: '',
      legal: {}, iban: '', bic: '', titulaire: '', logo: null, couleur: '#E53324',
      taux: 70, majo: 30, delai: 14, prefixe: 'FA', comm: P.comm, franchise: false,
      mPart: P.mPart, mPro: P.mPro, mFranchise: P.franchise,
      objet: 'Facture [numero] – [garage]',
      message: "Bonjour [client],\n\nVeuillez trouver ci-joint la facture [numero] d'un montant de [montant], à régler avant le [echeance].\n\nNous vous remercions de votre confiance.\n\nCordialement,\n[garage]"
    };
  }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.settings) return d; } catch (e) {}
    return { settings: defSettings('LU'), clients: [], counter: { year: new Date().getFullYear(), next: 1 }, last: null };
  }
  var DB = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { alert("Mémoire pleine : le logo est peut-être trop lourd."); } }
  function newDraft() { return { clientId: '', passage: emptyClient(), vehId: '', veh: { modele: '', immat: '', vin: '' }, km: '', datePrest: today(), lignes: [] }; }
  function emptyClient() { return { id: '', type: 'part', nom: '', rue: '', cp: '', ville: '', pays: DB.settings.pays || 'LU', email: '', tel: '', tva: '', vehicules: [] }; }
  var draft; try { draft = JSON.parse(localStorage.getItem(KDRAFT)); } catch (e) {} if (!draft) draft = newDraft();
  function saveDraft() { localStorage.setItem(KDRAFT, JSON.stringify(draft)); }

  /* ================= Accès ================= */
  var CFG = window.APP_CONFIG || { codes: [], suiviUrl: '' };
  function getAuth() {
    try {
      var a = JSON.parse(localStorage.getItem(KAUTH)); if (!a) return null;
      var c = CFG.codes.filter(function (x) { return x.empreinte === a.empreinte; })[0];
      if (!c) { localStorage.removeItem(KAUTH); return null; } // code supprimé
      return { nom: c.nom, admin: !!c.admin, empreinte: c.empreinte };
    } catch (e) { return null; }
  }
  function ping() {
    if (!CFG.suiviUrl) return;
    var a = getAuth(); if (!a) return;
    var k = 'fg_ping_' + today(); if (localStorage.getItem(k)) return;
    try {
      fetch(CFG.suiviUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ nom: a.nom }) })
        .then(function () { localStorage.setItem(k, '1'); }).catch(function () {});
    } catch (e) {}
  }

  /* ================= TVA : régime selon le client ================= */
  function clientOf(dr) {
    if (dr.clientId && dr.clientId !== 'passage') return DB.clients.filter(function (c) { return c.id === dr.clientId; })[0] || null;
    if (dr.clientId === 'passage') return dr.passage;
    return null;
  }
  function regime(cl) {
    var S = DB.settings, g = S.pays;
    if (S.franchise) return { mode: 'franchise', mention: S.mFranchise };
    if (!cl) return { mode: 'normal' };
    var cp = cl.pays || g;
    if (cl.type === 'pro' && cp !== g) {
      if (UE[cp]) {
        if (cl.tva) return { mode: 'al', mention: 'Autoliquidation – TVA due par le preneur (art. 196 de la directive 2006/112/CE). N° TVA du client : ' + cl.tva + '.' };
        return { mode: 'normal', avert: "Client professionnel de l'UE sans numéro de TVA : la TVA du garage est appliquée. Ajoute son numéro de TVA sur sa fiche pour facturer en autoliquidation." };
      }
      return { mode: 'hors', mention: 'TVA non applicable – prestation pour un preneur assujetti établi hors UE (art. 44 de la directive 2006/112/CE).' };
    }
    return { mode: 'normal' };
  }
  function eInvoiceWarning(cl, dateIso) {
    if (!cl || cl.type !== 'pro') return '';
    var g = DB.settings.pays; if ((cl.pays || g) !== g) return '';
    var d = dateIso || today();
    if (g === 'BE') return "Attention : entre entreprises belges, la facture électronique structurée (Peppol) est obligatoire depuis le 01/01/2026. Ce PDF seul ne suffit pas.";
    if (g === 'FR') return d >= '2027-09-01' ? "Attention : entre entreprises françaises, la facture électronique est obligatoire depuis le 01/09/2027. Ce PDF seul ne suffit pas." : "Info : entre entreprises françaises, la facture électronique deviendra obligatoire pour les PME le 01/09/2027.";
    if (g === 'DE') return d >= '2028-01-01' ? "Attention : entre entreprises allemandes, la facture électronique (E-Rechnung) est obligatoire depuis le 01/01/2028. Ce PDF seul ne suffit pas." : (d >= '2027-01-01' ? "Attention : en Allemagne, la facture électronique entre entreprises est obligatoire en 2027 si le chiffre d'affaires 2026 dépasse 800 000 € (pour toutes en 2028)." : "Info : en Allemagne, la facture électronique entre entreprises devient obligatoire à partir de 2027-2028.");
    return '';
  }

  /* ================= Calculs ================= */
  function puVente(l) {
    var a = num(l.achat), v = num(l.majVal);
    if (l.majMode === 'pct') return r2(a * (1 + v / 100));
    if (l.majMode === 'montant') return r2(a + v);
    if (l.majMode === 'prix') return r2(v);
    return r2(a);
  }
  function lineCalc(l, baseRemise) {
    var q = num(l.qte), pu = 0, cout = 0;
    if (l.kind === 'piece') { pu = puVente(l); cout = r2(q * num(l.achat)); }
    else if (l.kind === 'mo') { if (l.moMode === 'forfait') { q = 1; pu = num(l.pu); } else pu = num(l.taux); }
    else if (l.kind === 'service') pu = num(l.pu);
    else if (l.kind === 'remise') {
      q = 1; pu = l.remMode === 'pct' ? -r2(baseRemise * num(l.pu) / 100) : -Math.abs(num(l.pu));
    }
    var total = l.offert ? 0 : r2(q * pu);
    return { q: q, pu: pu, total: total, cout: cout };
  }
  function compute(dr) {
    var cl = clientOf(dr), reg = regime(cl), zero = reg.mode !== 'normal';
    var res = { pieces: 0, mo: 0, remise: 0, coutPieces: 0, bases: {}, lignes: {}, reg: reg };
    var avantRemise = 0;
    dr.lignes.forEach(function (l) {
      if (l.kind === 'remise') return;
      var c = lineCalc(l); res.lignes[l.id] = c;
      if (l.kind === 'piece') { res.pieces = r2(res.pieces + c.total); res.coutPieces = r2(res.coutPieces + c.cout); }
      else res.mo = r2(res.mo + c.total);
      avantRemise = r2(avantRemise + c.total);
    });
    dr.lignes.forEach(function (l) {
      if (l.kind !== 'remise') return;
      var c = lineCalc(l, avantRemise); res.lignes[l.id] = c; res.remise = r2(res.remise + c.total);
    });
    dr.lignes.forEach(function (l) {
      var rate = zero ? 0 : num(l.tva); var c = res.lignes[l.id];
      res.bases[rate] = r2((res.bases[rate] || 0) + c.total);
    });
    res.ht = r2(res.pieces + res.mo + res.remise);
    res.tvas = {}; res.tva = 0;
    Object.keys(res.bases).forEach(function (k) { var t = r2(res.bases[k] * num(k) / 100); res.tvas[k] = t; res.tva = r2(res.tva + t); });
    res.ttc = r2(res.ht + res.tva);
    res.marge = r2(res.ht - res.coutPieces);
    res.margePieces = r2(res.pieces - res.coutPieces);
    return res;
  }

  /* ================= Numérotation ================= */
  function peekNumero(dateIso) {
    var y = parseInt((dateIso || today()).slice(0, 4), 10), n = DB.counter.year === y ? DB.counter.next : 1;
    return { y: y, n: n, txt: (DB.settings.prefixe || 'FA') + '-' + y + '-' + ('000' + n).slice(-4) };
  }
  function commStruct(y, n) {
    var base = String(y) + ('000000' + n).slice(-6), chk = Number(BigInt(base) % 97n) || 97;
    return '+++' + base.slice(0, 3) + '/' + base.slice(3, 7) + '/' + base.slice(7) + ('0' + chk).slice(-2) + '+++';
  }

  /* ================= Préparation du PDF ================= */
  function qrMatrix(text) {
    try {
      var bin = unescape(encodeURIComponent(text));
      var q = new window.QRLib.QRCode(-1, window.QRLib.Level.M); q.addData(bin); q.make();
      var c = q.getModuleCount(), m = [];
      for (var r = 0; r < c; r++) { m.push([]); for (var k = 0; k < c; k++) m[r].push(q.isDark(r, k)); }
      return m;
    } catch (e) { return null; }
  }
  function buildPDFData(dr, numero, dateFact, y, n, opts) {
    var S = DB.settings, P = PAYS_G[S.pays], cl = clientOf(dr) || emptyClient(), R = compute(dr);
    var ech = addDays(dateFact, num(S.delai) || 0);
    var lignesG = [S.forme, S.rue, (S.cp + ' ' + S.ville).trim(), S.tel ? 'Tél. ' + S.tel : '', S.email].filter(Boolean);
    var infos = [['N° de facture', numero], ['Date de facture', fdate(dateFact)], ['Date de prestation', fdate(dr.datePrest)], ["Date d'échéance", fdate(ech)]];
    var cli = [cl.nom || '—', cl.rue, (cl.cp + ' ' + cl.ville).trim(), ALL[cl.pays] || ''].filter(Boolean);
    if (cl.type === 'pro' && cl.tva) cli.push('N° TVA : ' + cl.tva);
    var v = dr.vehId && dr.vehId !== 'autre' ? (cl.vehicules || []).filter(function (x) { return x.id === dr.vehId; })[0] : dr.veh;
    var veh = [];
    if (v && (v.modele || v.immat)) {
      veh = [['VÉHICULE', v.modele || '—'], ['IMMATRICULATION', v.immat || '—'], ['KILOMÉTRAGE', dr.km ? String(dr.km).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' km' : '—'], ['N° DE CHÂSSIS (VIN)', v.vin || '—']];
    }
    var zero = R.reg.mode !== 'normal';
    function L(l) {
      var c = R.lignes[l.id], o = { ref: l.ref || '', des: l.des || '', tva: zero ? '0 %' : pct(num(l.tva)), offert: !!l.offert };
      if (l.kind === 'remise') { o.des = (l.des || 'Remise') + (l.remMode === 'pct' ? ' (' + pct(num(l.pu)) + ')' : ''); o.italique = true; o.qte = ''; o.pu = ''; o.total = eur(c.total); return o; }
      var unit = l.kind === 'mo' && l.moMode !== 'forfait' ? 'h' : (l.unite || '');
      o.qte = fnum(c.q) + (unit ? ' ' + unit : ''); o.pu = l.offert ? '' : eur(c.pu); o.total = eur(c.total);
      return o;
    }
    var pcs = dr.lignes.filter(function (l) { return l.kind === 'piece'; }).map(L);
    var mos = dr.lignes.filter(function (l) { return l.kind === 'mo' || l.kind === 'service'; }).map(L);
    var rem = dr.lignes.filter(function (l) { return l.kind === 'remise'; }).map(L);
    var sections = [];
    if (pcs.length) sections.push({ titre: 'PIÈCES', lignes: pcs });
    if (mos.length) sections.push({ titre: "MAIN-D'ŒUVRE ET SERVICES", lignes: mos });
    if (rem.length) sections.push({ titre: '', lignes: rem });
    var tot = [];
    if (pcs.length) tot.push({ k: 'Pièces HT', v: eur(R.pieces) });
    if (mos.length) tot.push({ k: "Main-d'œuvre HT", v: eur(R.mo) });
    if (rem.length) tot.push({ k: 'Remise', v: eur(R.remise) });
    var keys = Object.keys(R.bases).sort(function (a, b) { return num(b) - num(a); });
    keys.forEach(function (k, i) { tot.push({ k: 'Base HT ' + pct(num(k)), v: eur(R.bases[k]), gras: true, sep: i === 0 }); });
    keys.forEach(function (k) { if (num(k) > 0) tot.push({ k: 'TVA ' + pct(num(k)), v: eur(R.tvas[k]) }); });
    var ref = S.comm ? commStruct(y, n) : numero;
    var ibanC = (S.iban || '').replace(/\s/g, '');
    var qr = null;
    if (ibanC && R.ttc > 0) {
      qr = qrMatrix(['BCD', '002', '1', 'SCT', (S.bic || '').replace(/\s/g, ''), (S.titulaire || (S.nom + ' ' + S.forme)).slice(0, 70), ibanC, 'EUR' + R.ttc.toFixed(2), '', '', ref.slice(0, 140), ''].join('\n'));
    }
    var mentions = [];
    if (R.reg.mention) mentions.push(R.reg.mention);
    var m = cl.type === 'pro' ? S.mPro : S.mPart; if (m) mentions.push(m);
    var legal = P.legal.map(function (f) { var val = (S.legal || {})[f[0]]; return val ? f[1] + ' ' + val : ''; }).filter(Boolean);
    var pied1 = [S.nom + (S.forme ? ' ' + S.forme : ''), S.rue, (S.cp + ' ' + S.ville).trim(), S.tel ? 'Tél. ' + S.tel : '', S.email, S.web].filter(Boolean).join(' · ');
    var pied2 = legal.concat(S.iban ? ['IBAN ' + S.iban] : [], S.bic ? ['BIC ' + S.bic] : []).join(' · ');
    var pied = [pied1]; if (pied2.length > 150) { var half = Math.ceil(legal.length / 2); pied.push(legal.slice(0, half).join(' · ')); pied.push(legal.slice(half).concat(S.iban ? ['IBAN ' + S.iban] : [], S.bic ? ['BIC ' + S.bic] : []).join(' · ')); } else if (pied2) pied.push(pied2);
    return {
      R: R, ech: ech, cl: cl,
      data: {
        couleur: S.couleur || '#E53324', logo: S.logo, titre: 'FACTURE', numero: numero, filigrane: opts && opts.brouillon ? 'BROUILLON – NON VALABLE' : (opts && opts.duplicata ? 'DUPLICATA' : ''),
        garage: { nom: S.nom || 'Mon garage', lignes: lignesG }, infos: infos, client: cli, vehicule: veh,
        sections: sections, totaux: tot, ttc: eur(R.ttc),
        paiement: { titre: 'Paiement par virement', sous: 'À régler avant le ' + fdate(ech), lignes: [['IBAN', S.iban || '—'], ['BIC', S.bic || '—'], ['Montant', eur(R.ttc)]], refLabel: S.comm ? 'Communication à indiquer' : 'Référence à indiquer', ref: ref, qr: qr },
        mentions: mentions, alerte: '', pied: pied
      }
    };
  }
  function fillTpl(t, ctx) { return String(t || '').replace(/\[(\w+)\]/g, function (m, k) { return ctx[k] != null ? ctx[k] : m; }); }

  /* ================= Rendu général ================= */
  var view = 'facture', editClientId = null, pendingPDF = null;
  function nav() {
    var a = getAuth();
    return '<nav class="tabs">' +
      tab('facture', 'Facture', '🧾') + tab('clients', 'Clients', '👤') + tab('reglages', 'Réglages', '⚙️') + (a && a.admin ? tab('admin', 'Admin', '🔑') : '') + '</nav>';
    function tab(v, l, i) { return '<button class="tab' + (view === v || (v === 'clients' && view === 'client') ? ' on' : '') + '" data-go="' + v + '"><span>' + i + '</span>' + l + '</button>'; }
  }
  function render() {
    var a = getAuth(), app = $('#app');
    if (!a) { app.innerHTML = loginView(); bindLogin(); return; }
    var body = view === 'facture' ? factureView() : view === 'validee' ? valideeView() : view === 'clients' ? clientsView() : view === 'client' ? clientEditView() : view === 'reglages' ? reglagesView() : view === 'admin' ? adminView() : '';
    app.innerHTML = '<main>' + body + '</main>' + nav();
    $$('[data-go]').forEach(function (b) { b.onclick = function () { view = b.dataset.go; render(); window.scrollTo(0, 0); }; });
    ({ facture: bindFacture, validee: bindValidee, clients: bindClients, client: bindClientEdit, reglages: bindReglages, admin: bindAdmin })[view]();
  }

  /* ================= Connexion ================= */
  function loginView() {
    return '<div class="login"><div class="logo-app">🧾</div><h1>Facturation Garage</h1>' +
      '<p class="muted">Entre ton code d\'accès pour continuer.</p>' +
      '<input id="code" type="password" placeholder="Code d\'accès" autocomplete="current-password">' +
      '<button class="btn primary big" id="go">Entrer</button><p id="err" class="err"></p>' +
      '<div class="privacy"><b>Confidentialité</b><br>Tes factures, clients, montants et réglages restent uniquement sur ton appareil. Le gestionnaire de l\'application ne voit que le nom associé à ton code d\'accès et les jours où l\'application est utilisée.</div></div>';
  }
  function bindLogin() {
    function go() {
      var e = window.empreinteCode($('#code').value);
      var c = CFG.codes.filter(function (x) { return x.empreinte === e; })[0];
      if (!c) { $('#err').textContent = 'Code incorrect.'; return; }
      localStorage.setItem(KAUTH, JSON.stringify({ empreinte: e }));
      if (c.admin) sessionStorage.setItem('fg_admin_code', $('#code').value.trim());
      ping(); view = DB.settings.nom ? 'facture' : 'reglages'; render();
    }
    $('#go').onclick = go; $('#code').onkeydown = function (ev) { if (ev.key === 'Enter') go(); };
  }

  /* ================= Écran facture ================= */
  function opt(v, l, sel) { return '<option value="' + h(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + h(l) + '</option>'; }
  function tvaSelect(l) {
    var rates = PAYS_G[DB.settings.pays].tva;
    return '<select data-l="' + l.id + '" data-f="tva">' + rates.map(function (r) { return opt(r, pct(r), l.tva); }).join('') + '</select>';
  }
  function lineCard(l) {
    var t = { piece: 'Pièce', mo: "Main-d'œuvre", service: 'Forfait / service', remise: 'Remise' }[l.kind];
    var f = function (field, label, ph, cls, mode) { return '<label class="' + (cls || '') + '">' + label + '<input data-l="' + l.id + '" data-f="' + field + '" value="' + h(l[field]) + '" placeholder="' + h(ph || '') + '"' + (mode ? ' inputmode="' + mode + '"' : '') + '></label>'; };
    var s = '<div class="line k-' + l.kind + '" data-id="' + l.id + '"><div class="lhead"><b>' + t + '</b><span class="ltot" id="lt-' + l.id + '"></span><button class="x" data-del="' + l.id + '">✕</button></div>';
    if (l.kind === 'piece') {
      s += '<div class="grid2">' + f('ref', 'Référence', 'Réf. fournisseur') + f('qte', 'Quantité', '1', '', 'decimal') + '</div>' +
        f('des', 'Désignation', 'Nom exact de la pièce', 'full') +
        '<div class="grid2">' + f('achat', "Prix d'achat HT", '0,00', '', 'decimal') + f('unite', 'Unité', 'ex. L (facultatif)') + '</div>' +
        '<div class="grid2"><label>Majoration<select data-l="' + l.id + '" data-f="majMode">' + opt('pct', 'En %', l.majMode) + opt('montant', 'Montant fixe €', l.majMode) + opt('prix', 'Prix de vente imposé', l.majMode) + opt('aucune', 'Aucune (prix coûtant)', l.majMode) + '</select></label>' +
        (l.majMode === 'aucune' ? '<span></span>' : f('majVal', l.majMode === 'pct' ? 'Majoration %' : l.majMode === 'montant' ? 'Majoration €' : 'Prix de vente HT', '', '', 'decimal')) + '</div>' +
        '<div class="sub" id="ls-' + l.id + '"></div>';
    } else if (l.kind === 'mo') {
      s += f('des', 'Désignation', 'Travail effectué', 'full') +
        '<div class="grid2"><label>Facturation<select data-l="' + l.id + '" data-f="moMode">' + opt('heures', 'Au temps passé', l.moMode) + opt('forfait', 'Forfait', l.moMode) + '</select></label>' +
        (l.moMode === 'forfait' ? f('pu', 'Montant HT', '0,00', '', 'decimal') : f('qte', 'Heures', '1', '', 'decimal')) + '</div>' +
        (l.moMode === 'forfait' ? '' : f('taux', 'Taux horaire HT', '', 'full', 'decimal'));
    } else if (l.kind === 'service') {
      s += '<div class="grid2">' + f('ref', 'Référence', 'facultatif') + f('qte', 'Quantité', '1', '', 'decimal') + '</div>' + f('des', 'Désignation', 'ex. Forfait vidange', 'full') + f('pu', 'Prix unitaire HT', '0,00', 'full', 'decimal');
    } else {
      s += f('des', 'Libellé', 'Remise commerciale', 'full') +
        '<div class="grid2"><label>Type<select data-l="' + l.id + '" data-f="remMode">' + opt('montant', 'Montant HT €', l.remMode) + opt('pct', '% du total', l.remMode) + '</select></label>' + f('pu', l.remMode === 'pct' ? 'Pourcentage' : 'Montant HT', '', '', 'decimal') + '</div>';
    }
    s += '<div class="lfoot">' + (l.kind !== 'remise' ? '<label class="chk"><input type="checkbox" data-l="' + l.id + '" data-f="offert"' + (l.offert ? ' checked' : '') + '> Offert</label>' : '<span></span>') + '<label class="tvasel">TVA ' + tvaSelect(l) + '</label></div></div>';
    return s;
  }
  function clientForm(c, prefix) {
    var f = function (k, l, ph, type) { return '<label>' + l + '<input data-c="' + prefix + '" data-k="' + k + '" value="' + h(c[k]) + '" placeholder="' + h(ph || '') + '"' + (type ? ' type="' + type + '"' : '') + '></label>'; };
    return '<div class="seg"><button data-c="' + prefix + '" data-type="part" class="' + (c.type === 'part' ? 'on' : '') + '">Particulier</button><button data-c="' + prefix + '" data-type="pro" class="' + (c.type === 'pro' ? 'on' : '') + '">Professionnel</button></div>' +
      f('nom', c.type === 'pro' ? 'Raison sociale' : 'Nom et prénom', c.type === 'pro' ? 'Société S.A.' : 'Monsieur Jean Dupont') + f('rue', 'Adresse', 'N°, rue') +
      '<div class="grid2">' + f('cp', 'Code postal', 'L-4401') + f('ville', 'Ville', '') + '</div>' +
      '<label>Pays<select data-c="' + prefix + '" data-k="pays">' + Object.keys(ALL).map(function (k) { return opt(k, ALL[k], c.pays); }).join('') + '</select></label>' +
      f('email', 'Adresse mail', 'client@exemple.lu', 'email') + f('tel', 'Téléphone', '', 'tel') +
      (c.type === 'pro' ? f('tva', 'N° TVA du client', 'LU12345678') : '');
  }
  function factureView() {
    var S = DB.settings, cl = clientOf(draft), R = compute(draft), pk = peekNumero(today());
    var s = '<header class="top"><h1>Nouvelle facture</h1><span class="pill">Prochain n° ' + h(pk.txt) + '</span></header>';
    if (!S.nom) s += '<div class="warn">Commence par remplir les <a href="#" data-go="reglages">réglages du garage</a>.</div>';
    if (DB.last) s += '<div class="card lastcard"><div><b>Dernière facture : ' + h(DB.last.numero) + '</b><br><span class="muted">' + h(DB.last.client) + ' · ' + h(DB.last.montant) + '</span></div><button class="btn small" id="openLast">Ouvrir</button></div>';
    // client
    s += '<section class="card"><h2>Client</h2><select id="cliSel">' + opt('', '— Choisir un client —', draft.clientId) + DB.clients.slice().sort(function (a, b) { return a.nom.localeCompare(b.nom); }).map(function (c) { return opt(c.id, c.nom + (c.ville ? ' – ' + c.ville : ''), draft.clientId); }).join('') + opt('passage', '+ Client de passage (non enregistré)', draft.clientId) + '</select>';
    if (draft.clientId === 'passage') s += '<div class="inner">' + clientForm(draft.passage, 'passage') + '<button class="btn small" id="savePassage">Enregistrer ce client</button></div>';
    else if (cl) s += '<p class="muted small">' + h([cl.rue, (cl.cp + ' ' + cl.ville).trim(), ALL[cl.pays]].filter(Boolean).join(', ')) + (cl.email ? '<br>' + h(cl.email) : '') + '</p>';
    s += '</section>';
    // véhicule
    var vehs = cl && cl.vehicules ? cl.vehicules : [];
    s += '<section class="card"><h2>Véhicule</h2>';
    if (vehs.length) s += '<select id="vehSel">' + vehs.map(function (v) { return opt(v.id, (v.immat || '') + ' – ' + (v.modele || ''), draft.vehId); }).join('') + opt('autre', '+ Autre véhicule', draft.vehId) + '</select>';
    if (!vehs.length || draft.vehId === 'autre') s += '<div class="grid2"><label>Marque et modèle<input data-v="modele" value="' + h(draft.veh.modele) + '" placeholder="Peugeot 308"></label><label>Immatriculation<input data-v="immat" value="' + h(draft.veh.immat) + '" placeholder="AB 1234"></label></div><label>N° de châssis (VIN)<input data-v="vin" value="' + h(draft.veh.vin) + '" placeholder="facultatif"></label>';
    s += '<div class="grid2"><label>Kilométrage<input id="km" inputmode="numeric" value="' + h(draft.km) + '" placeholder="87452"></label><label>Date de prestation<input id="dp" type="date" value="' + h(draft.datePrest) + '"></label></div></section>';
    // lignes
    s += '<section class="card"><h2>Lignes</h2><div id="lines">' + draft.lignes.map(lineCard).join('') + '</div>' +
      '<div class="addbar"><button class="btn" data-add="piece">+ Pièce</button><button class="btn" data-add="mo">+ Main-d\'œuvre</button><button class="btn" data-add="service">+ Forfait</button><button class="btn" data-add="remise">+ Remise</button></div></section>';
    // totaux
    s += '<div class="warn" id="manque"></div><section class="card" id="totaux"></section>';
    s += '<div class="actions"><button class="btn" id="preview">Aperçu PDF</button><button class="btn primary" id="valider">Valider la facture</button></div>' +
      '<button class="btn ghost full" id="reset">Effacer le brouillon</button>';
    return s;
  }
  function updateTotals() {
    var R = compute(draft), cl = clientOf(draft);
    draft.lignes.forEach(function (l) {
      var c = R.lignes[l.id], el = $('#lt-' + l.id); if (el) el.textContent = l.offert ? 'Offert' : eur(c.total);
      var sub = $('#ls-' + l.id);
      if (sub && l.kind === 'piece') sub.textContent = 'Prix de vente HT : ' + eur(puVente(l)) + ' · marge ' + eur(l.offert ? -c.cout : r2(c.total - c.cout));
    });
    var t = $('#totaux'); if (!t) return;
    var miss = manquants(), mz = $('#manque');
    if (mz) mz.innerHTML = miss.length ? '<b>Non rempli</b> (la facture peut quand même être générée) : ' + h(miss.join(', ')) + '.' : '';
    if (mz) mz.style.display = miss.length ? '' : 'none';
    var s = '<h2>Totaux</h2>';
    if (R.reg.mode === 'al') s += '<div class="info">Autoliquidation : TVA à 0 % (client pro dans un autre pays de l\'UE).</div>';
    if (R.reg.mode === 'hors') s += '<div class="info">Client pro hors UE : TVA non applicable.</div>';
    if (R.reg.mode === 'franchise') s += '<div class="info">Franchise de TVA activée dans les réglages.</div>';
    if (R.reg.avert) s += '<div class="warn">' + h(R.reg.avert) + '</div>';
    var ew = eInvoiceWarning(cl, draft.datePrest); if (ew) s += '<div class="warn">' + h(ew) + '</div>';
    s += row('Pièces HT', R.pieces) + row("Main-d'œuvre et services HT", R.mo) + (R.remise ? row('Remises', R.remise) : '') +
      row('Total HT', R.ht, 'b') + row('TVA', R.tva) + '<div class="tt"><span>Total TTC</span><span>' + eur(R.ttc) + '</span></div>' +
      '<div class="marge"><span>Ta marge (visible par toi seul)</span><b>' + eur(R.marge) + '</b><small>dont marge sur pièces ' + eur(R.margePieces) + '</small></div>';
    t.innerHTML = s;
    function row(k, v, c) { return '<div class="row ' + (c || '') + '"><span>' + k + '</span><span>' + eur(v) + '</span></div>'; }
  }
  function addLine(kind) {
    var S = DB.settings, std = DB.settings.franchise ? 0 : PAYS_G[S.pays].std;
    var l = { id: uid(), kind: kind, ref: '', des: '', qte: '1', unite: '', achat: '', majMode: 'pct', majVal: String(S.majo).replace('.', ','), moMode: 'heures', taux: String(S.taux).replace('.', ','), pu: '', remMode: 'montant', offert: false, tva: std };
    if (kind === 'mo') { l.des = ''; }
    if (kind === 'remise') l.des = 'Remise commerciale';
    draft.lignes.push(l); saveDraft();
  }
  function bindFacture() {
    $$('[data-go]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); view = b.dataset.go; render(); }; });
    var cs = $('#cliSel'); if (cs) cs.onchange = function () { draft.clientId = cs.value; draft.vehId = ''; var c = clientOf(draft); if (c && c.vehicules && c.vehicules.length && draft.clientId !== 'passage') draft.vehId = c.vehicules[0].id; saveDraft(); render(); };
    var vs = $('#vehSel'); if (vs) vs.onchange = function () { draft.vehId = vs.value; saveDraft(); render(); };
    $$('[data-v]').forEach(function (i) { i.oninput = function () { draft.veh[i.dataset.v] = i.value; saveDraft(); updateTotals(); }; });
    $('#km').oninput = function () { draft.km = this.value.replace(/\D/g, ''); saveDraft(); updateTotals(); };
    $('#dp').onchange = function () { draft.datePrest = this.value || today(); saveDraft(); updateTotals(); };
    bindClientForm('passage', function () { return draft.passage; }, function () { saveDraft(); updateTotals(); }, function () { saveDraft(); render(); });
    var sp = $('#savePassage'); if (sp) sp.onclick = function () {
      if (!draft.passage.nom) { toast('Indique au moins le nom du client.'); return; }
      var c = JSON.parse(JSON.stringify(draft.passage)); c.id = uid(); c.vehicules = [];
      if (draft.veh.immat || draft.veh.modele) { var v = Object.assign({ id: uid() }, draft.veh); c.vehicules.push(v); draft.vehId = v.id; }
      DB.clients.push(c); save(); draft.clientId = c.id; draft.passage = emptyClient(); saveDraft(); toast('Client enregistré'); render();
    };
    $$('[data-add]').forEach(function (b) { b.onclick = function () { addLine(b.dataset.add); render(); var ls = $$('.line'); if (ls.length) ls[ls.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' }); }; });
    $$('[data-del]').forEach(function (b) { b.onclick = function () { draft.lignes = draft.lignes.filter(function (l) { return l.id !== b.dataset.del; }); saveDraft(); render(); }; });
    $$('#lines [data-l]').forEach(function (i) {
      var ev = i.tagName === 'SELECT' || i.type === 'checkbox' ? 'onchange' : 'oninput';
      i[ev] = function () {
        var l = draft.lignes.filter(function (x) { return x.id === i.dataset.l; })[0]; if (!l) return;
        l[i.dataset.f] = i.type === 'checkbox' ? i.checked : i.value; saveDraft();
        if (i.tagName === 'SELECT' && (i.dataset.f === 'majMode' || i.dataset.f === 'moMode' || i.dataset.f === 'remMode')) render(); else updateTotals();
      };
    });
    $('#reset').onclick = function () { if (confirm('Effacer le brouillon en cours ?')) { draft = newDraft(); saveDraft(); render(); } };
    $('#preview').onclick = function () {
      var pk = peekNumero(today()); var b = buildPDFData(draft, pk.txt, today(), pk.y, pk.n, { brouillon: true });
      var bytes = window.FacturePDF.build(b.data);
      openPDF(bytes, 'Apercu ' + pk.txt + '.pdf');
    };
    $('#valider').onclick = valider;
    var ol = $('#openLast'); if (ol) ol.onclick = function () { view = 'validee'; render(); };
    updateTotals();
  }
  function bindClientForm(prefix, get, onInput, onRerender) {
    $$('[data-c="' + prefix + '"][data-k]').forEach(function (i) {
      var ev = i.tagName === 'SELECT' ? 'onchange' : 'oninput';
      i[ev] = function () { get()[i.dataset.k] = i.value; onInput(); };
    });
    $$('[data-c="' + prefix + '"][data-type]').forEach(function (b) { b.onclick = function () { get().type = b.dataset.type; onRerender(); }; });
  }
  function openPDF(bytes, name) {
    var blob = new Blob([bytes], { type: 'application/pdf' }), url = URL.createObjectURL(blob);
    var w = window.open(url, '_blank');
    if (!w) { var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  }

  /* ================= Validation ================= */
  function manquants() {
    var S = DB.settings, P = PAYS_G[S.pays], cl = clientOf(draft), m = [];
    if (!S.nom) m.push('nom du garage');
    if (!S.rue || !S.ville) m.push('adresse du garage');
    var opt = { capital: 1, hr: 1, gf: 1 };
    P.legal.forEach(function (f) { if (!opt[f[0]] && !(S.legal || {})[f[0]]) m.push(f[1] + ' du garage'); });
    if (!S.iban) m.push('IBAN');
    if (!cl) m.push('client');
    else {
      if (!cl.nom) m.push('nom du client');
      if (!cl.rue || !cl.ville) m.push('adresse du client');
      if (!cl.email) m.push('mail du client (pour l\'envoi)');
      if (cl.type === 'pro' && !cl.tva && (cl.pays || S.pays) !== S.pays) m.push('n° TVA du client');
    }
    var v = cl && draft.vehId && draft.vehId !== 'autre' ? (cl.vehicules || []).filter(function (x) { return x.id === draft.vehId; })[0] : draft.veh;
    if (!v || !v.immat) m.push('immatriculation');
    if (!draft.km) m.push('kilométrage');
    if (!draft.lignes.length) m.push('aucune ligne sur la facture');
    var nd = draft.lignes.filter(function (l) { return l.kind !== 'remise' && !l.des; }).length;
    if (nd) m.push(nd + ' ligne(s) sans désignation');
    return m;
  }
  function valider() {
    var S = DB.settings, miss = manquants();
    var dateF = today(), pk = peekNumero(dateF);
    if (!confirm((miss.length ? 'Non rempli : ' + miss.join(', ') + '.\n\n' : '') + 'Valider la facture' + (miss.length ? ' quand même' : '') + ' ?\n\nLe numéro ' + pk.txt + ' sera attribué définitivement.')) return;
    var b = buildPDFData(draft, pk.txt, dateF, pk.y, pk.n);
    var bytes = window.FacturePDF.build(b.data);
    DB.counter = { year: pk.y, next: pk.n + 1 };
    var ctx = { client: b.cl.nom, numero: pk.txt, montant: eur(b.R.ttc), echeance: fdate(b.ech), garage: S.nom };
    DB.last = { numero: pk.txt, client: b.cl.nom, email: b.cl.email || '', montant: eur(b.R.ttc), objet: fillTpl(S.objet, ctx), message: fillTpl(S.message, ctx), fichier: 'Facture ' + pk.txt + '.pdf', pdf: toB64(bytes) };
    save(); draft = newDraft(); saveDraft();
    view = 'validee'; render(); window.scrollTo(0, 0);
  }
  function toB64(u8) { var s = '', ch = 0x8000; for (var i = 0; i < u8.length; i += ch) s += String.fromCharCode.apply(null, u8.subarray(i, i + ch)); return btoa(s); }
  function fromB64(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function valideeView() {
    var L = DB.last; if (!L) { view = 'facture'; return factureView(); }
    return '<header class="top"><h1>Facture validée</h1></header><div class="card done"><div class="big-check">✓</div><h2>' + h(L.numero) + '</h2><p>' + h(L.client) + '<br><b>' + h(L.montant) + '</b></p></div>' +
      '<button class="btn primary big full" id="send">✉️ Envoyer au client</button>' +
      '<p class="muted small center">' + (L.email ? 'L\'adresse <b>' + h(L.email) + '</b> sera copiée : dans Mail, appuie dans « À » puis « Coller ».' : 'Pas d\'adresse mail sur la fiche client.') + '</p>' +
      '<button class="btn big full" id="savefile">📁 Enregistrer dans Fichiers</button>' +
      '<button class="btn full" id="view">Voir le PDF</button>' +
      '<details class="card"><summary>Voir le mail préparé</summary><p><b>Objet :</b> ' + h(L.objet) + '</p><pre>' + h(L.message) + '</pre><button class="btn small" id="copyMsg">Copier le message</button></details>' +
      '<button class="btn ghost full" id="newInv">Nouvelle facture</button>';
  }
  function lastFile() { return new File([fromB64(DB.last.pdf)], DB.last.fichier, { type: 'application/pdf' }); }
  function bindValidee() {
    var L = DB.last;
    $('#send').onclick = function () {
      var file = lastFile();
      if (L.email && navigator.clipboard) navigator.clipboard.writeText(L.email).catch(function () {});
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: L.objet, text: L.message }).catch(function () {});
      } else {
        download(file);
        location.href = 'mailto:' + encodeURIComponent(L.email) + '?subject=' + encodeURIComponent(L.objet) + '&body=' + encodeURIComponent(L.message + '\n\n(Pièce jointe : ' + L.fichier + ' — à joindre depuis Téléchargements)');
      }
    };
    $('#savefile').onclick = function () {
      var file = lastFile();
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(function () {});
      else download(file);
    };
    $('#view').onclick = function () { openPDF(fromB64(L.pdf), L.fichier); };
    $('#copyMsg').onclick = function () { navigator.clipboard.writeText(L.message).then(function () { toast('Message copié'); }); };
    $('#newInv').onclick = function () { view = 'facture'; render(); };
  }
  function download(file) { var a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); }

  /* ================= Clients ================= */
  var search = '';
  function clientsView() {
    var list = DB.clients.filter(function (c) {
      var q = search.toLowerCase(); if (!q) return true;
      return (c.nom + ' ' + c.ville + ' ' + c.email + ' ' + (c.vehicules || []).map(function (v) { return v.immat + ' ' + v.modele; }).join(' ')).toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return a.nom.localeCompare(b.nom); });
    return '<header class="top"><h1>Clients</h1><button class="btn small primary" id="addC">+ Nouveau</button></header>' +
      '<input id="q" placeholder="Rechercher (nom, plaque, ville…)" value="' + h(search) + '">' +
      (list.length ? list.map(function (c) { return '<button class="card clientrow" data-cid="' + c.id + '"><b>' + h(c.nom) + '</b><span class="muted small">' + h([c.ville, (c.vehicules || []).map(function (v) { return v.immat; }).filter(Boolean).join(', ')].filter(Boolean).join(' · ')) + '</span></button>'; }).join('') : '<p class="muted center">Aucun client pour le moment.</p>');
  }
  function bindClients() {
    $('#q').oninput = function () { search = this.value; var p = this.selectionStart; render(); var q = $('#q'); q.focus(); q.setSelectionRange(p, p); };
    $('#addC').onclick = function () { editClientId = 'new'; editBuf = emptyClient(); view = 'client'; render(); };
    $$('[data-cid]').forEach(function (b) { b.onclick = function () { editClientId = b.dataset.cid; editBuf = JSON.parse(JSON.stringify(DB.clients.filter(function (c) { return c.id === editClientId; })[0])); view = 'client'; render(); }; });
  }
  var editBuf = null;
  function clientEditView() {
    var c = editBuf;
    return '<header class="top"><button class="btn small ghost" id="back">← Retour</button><h1>' + (editClientId === 'new' ? 'Nouveau client' : 'Fiche client') + '</h1></header><section class="card">' + clientForm(c, 'edit') + '</section>' +
      '<section class="card"><h2>Véhicules</h2>' + (c.vehicules || []).map(function (v) {
        return '<div class="veh" data-vid="' + v.id + '"><div class="grid2"><label>Marque et modèle<input data-vf="modele" value="' + h(v.modele) + '"></label><label>Immatriculation<input data-vf="immat" value="' + h(v.immat) + '"></label></div><label>VIN<input data-vf="vin" value="' + h(v.vin) + '"></label><button class="btn small ghost" data-vdel="' + v.id + '">Supprimer ce véhicule</button></div>';
      }).join('') + '<button class="btn small" id="addV">+ Ajouter un véhicule</button></section>' +
      '<button class="btn primary big full" id="saveC">Enregistrer</button>' + (editClientId !== 'new' ? '<button class="btn ghost full danger" id="delC">Supprimer ce client</button>' : '');
  }
  function bindClientEdit() {
    $('#back').onclick = function () { view = 'clients'; render(); };
    bindClientForm('edit', function () { return editBuf; }, function () {}, function () { render(); });
    $$('.veh').forEach(function (d) {
      var v = editBuf.vehicules.filter(function (x) { return x.id === d.dataset.vid; })[0];
      $$('[data-vf]', d).forEach(function (i) { i.oninput = function () { v[i.dataset.vf] = i.value; }; });
    });
    $$('[data-vdel]').forEach(function (b) { b.onclick = function () { editBuf.vehicules = editBuf.vehicules.filter(function (v) { return v.id !== b.dataset.vdel; }); render(); }; });
    $('#addV').onclick = function () { editBuf.vehicules = editBuf.vehicules || []; editBuf.vehicules.push({ id: uid(), modele: '', immat: '', vin: '' }); render(); };
    $('#saveC').onclick = function () {
      if (!editBuf.nom) { toast('Indique le nom du client.'); return; }
      if (editClientId === 'new') { editBuf.id = uid(); DB.clients.push(editBuf); }
      else DB.clients = DB.clients.map(function (c) { return c.id === editClientId ? editBuf : c; });
      save(); toast('Client enregistré'); view = 'clients'; render();
    };
    var d = $('#delC'); if (d) d.onclick = function () { if (confirm('Supprimer ce client ?')) { DB.clients = DB.clients.filter(function (c) { return c.id !== editClientId; }); if (draft.clientId === editClientId) { draft.clientId = ''; saveDraft(); } save(); view = 'clients'; render(); } };
  }

  /* ================= Réglages ================= */
  function reglagesView() {
    var S = DB.settings, P = PAYS_G[S.pays];
    var f = function (k, l, ph, mode, type) { return '<label>' + l + '<input data-s="' + k + '" value="' + h(S[k]) + '" placeholder="' + h(ph || '') + '"' + (mode ? ' inputmode="' + mode + '"' : '') + (type ? ' type="' + type + '"' : '') + '></label>'; };
    var ta = function (k, l, rows) { return '<label>' + l + '<textarea data-s="' + k + '" rows="' + (rows || 3) + '">' + h(S[k]) + '</textarea></label>'; };
    var pk = peekNumero(today());
    return '<header class="top"><h1>Réglages</h1></header>' +
      '<section class="card"><h2>Pays du garage</h2><select id="paysG">' + Object.keys(PAYS_G).map(function (k) { return opt(k, PAYS_G[k].nom, S.pays); }).join('') + '</select><p class="muted small">Fixe les taux de TVA (' + P.tva.filter(Boolean).map(pct).join(', ') + ') et les mentions légales.</p></section>' +
      '<section class="card"><h2>Le garage</h2>' + f('nom', 'Nom commercial', 'Auto Avenue') + f('forme', 'Forme juridique', 'S.à r.l.') + f('rue', 'Adresse', '15, rue des Garages') +
      '<div class="grid2">' + f('cp', 'Code postal', 'L-4401') + f('ville', 'Ville', 'Belvaux') + '</div>' + f('tel', 'Téléphone', '', '', 'tel') + f('email', 'Mail', '', '', 'email') + f('web', 'Site internet', 'facultatif') + '</section>' +
      '<section class="card"><h2>Mentions légales (' + h(P.nom) + ')</h2>' + P.legal.map(function (x) { return '<label>' + h(x[1]) + '<input data-legal="' + x[0] + '" value="' + h((S.legal || {})[x[0]]) + '" placeholder="' + h(x[2]) + '"></label>'; }).join('') + '</section>' +
      '<section class="card"><h2>Logo</h2>' + (S.logo ? '<img class="logoprev" src="' + S.logo.data + '">' : '<p class="muted small">Aucun logo.</p>') + '<label class="btn small filebtn">Choisir une image<input type="file" accept="image/*" id="logoIn" hidden></label>' + (S.logo ? ' <button class="btn small ghost" id="logoDel">Retirer</button>' : '') +
      '<label>Couleur des factures<input type="color" data-s="couleur" value="' + h(S.couleur) + '"></label></section>' +
      '<section class="card"><h2>Banque</h2>' + f('iban', 'IBAN', 'LU00 0000 0000 0000 0000') + f('bic', 'BIC', 'BCEELULL') + f('titulaire', 'Titulaire du compte', 'si différent du nom du garage') + '</section>' +
      '<section class="card"><h2>Facturation</h2><div class="grid2">' + f('taux', 'Taux horaire HT (€)', '70', 'decimal') + f('majo', 'Majoration pièces par défaut (%)', '30', 'decimal') + '</div>' +
      '<div class="grid2">' + f('delai', 'Délai de paiement (jours)', '14', 'numeric') + f('prefixe', 'Préfixe des numéros', 'FA') + '</div>' +
      '<label>Prochain numéro de facture<input id="nextN" inputmode="numeric" value="' + pk.n + '"></label><p class="muted small">Prochaine facture : <b>' + h(pk.txt) + '</b>. Repart à 1 chaque 1er janvier. Ne modifie ce chiffre que pour reprendre la suite d\'un ancien carnet.</p>' +
      '<label class="chk"><input type="checkbox" data-sb="comm"' + (S.comm ? ' checked' : '') + '> Communication structurée +++…+++ (Luxembourg, Belgique)</label>' +
      '<label class="chk"><input type="checkbox" data-sb="franchise"' + (S.franchise ? ' checked' : '') + '> Franchise de TVA (petite entreprise, pas de TVA facturée)</label>' +
      ta('mPart', 'Mention en bas de facture – clients particuliers', 2) + ta('mPro', 'Mention en bas de facture – clients professionnels', 3) + (S.franchise ? ta('mFranchise', 'Mention de franchise de TVA', 2) : '') +
      '<p class="muted small">Les règles de TVA appliquées couvrent les cas courants (même pays, client pro UE, hors UE). En cas de doute, vérifie avec ton comptable.</p></section>' +
      '<section class="card"><h2>Mail au client</h2>' + f('objet', 'Objet', '') + ta('message', 'Message', 9) + '<p class="muted small">Remplacés automatiquement : [client] [numero] [montant] [echeance] [garage]</p></section>' +
      '<section class="card"><h2>Sauvegarde</h2><p class="muted small">Tes données sont uniquement sur cet appareil. Fais une sauvegarde régulièrement (Fichiers ou iCloud).</p><div class="actions"><button class="btn" id="exp">Sauvegarder</button><label class="btn filebtn">Restaurer<input type="file" accept=".json,application/json" id="imp" hidden></label></div></section>' +
      '<section class="card"><h2>Essai</h2><button class="btn" id="demo">Charger l\'exemple Auto Avenue</button><p class="muted small">Remplace les réglages par un garage fictif et ajoute un client d\'essai.</p></section>' +
      '<section class="card"><p class="muted small">Connecté : <b>' + h(getAuth().nom) + '</b></p><button class="btn ghost" id="logout">Se déconnecter</button></section>';
  }
  function bindReglages() {
    var S = DB.settings;
    $('#paysG').onchange = function () {
      var p = this.value, P = PAYS_G[p];
      if (!confirm('Passer en ' + P.nom + ' ?\nLes taux de TVA, les mentions et les champs légaux seront adaptés.')) { this.value = S.pays; return; }
      S.pays = p; S.comm = P.comm; S.mPart = P.mPart; S.mPro = P.mPro; S.mFranchise = P.franchise;
      draft.lignes.forEach(function (l) { if (P.tva.indexOf(num(l.tva)) < 0) l.tva = S.franchise ? 0 : P.std; }); saveDraft();
      save(); render();
    };
    $$('[data-s]').forEach(function (i) { var ev = i.type === 'color' ? 'onchange' : 'oninput'; i[ev] = function () { S[i.dataset.s] = ['taux', 'majo', 'delai'].indexOf(i.dataset.s) >= 0 ? num(i.value) : i.value; save(); }; });
    $$('[data-sb]').forEach(function (i) { i.onchange = function () { S[i.dataset.sb] = i.checked; save(); if (i.dataset.sb === 'franchise') render(); }; });
    $$('[data-legal]').forEach(function (i) { i.oninput = function () { S.legal = S.legal || {}; S.legal[i.dataset.legal] = i.value; save(); }; });
    $('#nextN').onchange = function () { var v = parseInt(this.value, 10); if (v > 0) { DB.counter = { year: new Date().getFullYear(), next: v }; save(); render(); } };
    $('#logoIn').onchange = function () { var file = this.files[0]; if (file) readLogo(file, function (l) { S.logo = l; save(); render(); }); };
    var ld = $('#logoDel'); if (ld) ld.onclick = function () { S.logo = null; save(); render(); };
    $('#exp').onclick = function () {
      var blob = new Blob([JSON.stringify({ app: 'facturation-garage', version: 1, date: new Date().toISOString(), data: DB })], { type: 'application/json' });
      var file = new File([blob], 'Sauvegarde factures ' + today() + '.json', { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(function () {}); else download(file);
    };
    $('#imp').onchange = function () {
      var file = this.files[0]; if (!file) return; var r = new FileReader();
      r.onload = function () {
        try { var o = JSON.parse(r.result); if (!o.data || !o.data.settings) throw 0; if (!confirm('Remplacer toutes les données de cet appareil par cette sauvegarde ?')) return; DB = o.data; save(); toast('Sauvegarde restaurée'); render(); }
        catch (e) { alert('Ce fichier n\'est pas une sauvegarde valide.'); }
      }; r.readAsText(file);
    };
    $('#demo').onclick = function () {
      if (!confirm('Charger l\'exemple ? Tes réglages actuels seront remplacés.')) return;
      var s = document.createElement('script'); s.src = 'exemple.js';
      s.onload = function () {
        var E = window.EXEMPLE; DB.settings = Object.assign(defSettings('LU'), E.settings);
        var c = E.client; c.id = uid(); c.vehicules.forEach(function (v) { v.id = uid(); });
        DB.clients.push(c); save(); draft = newDraft(); draft.clientId = c.id; draft.vehId = c.vehicules[0].id; draft.km = '87452';
        E.lignes.forEach(function (x) { addLine(x.kind); Object.assign(draft.lignes[draft.lignes.length - 1], x); }); saveDraft();
        toast('Exemple chargé'); view = 'facture'; render();
      };
      s.onerror = function () { alert('Exemple introuvable.'); }; document.body.appendChild(s);
    };
    $('#logout').onclick = function () { if (confirm('Se déconnecter ? Tes données restent sur l\'appareil.')) { localStorage.removeItem(KAUTH); sessionStorage.removeItem('fg_admin_code'); render(); } };
  }
  function readLogo(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 700, sc = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * sc), hh = Math.round(img.height * sc);
        var cv = document.createElement('canvas'); cv.width = w; cv.height = hh; var cx = cv.getContext('2d');
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, hh); cx.drawImage(img, 0, 0, w, hh);
        cb({ data: cv.toDataURL('image/jpeg', 0.9), w: w, h: hh });
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }

  /* ================= Admin ================= */
  function adminView() {
    return '<header class="top"><h1>Administration</h1></header>' +
      '<section class="card"><h2>Créer un code d\'accès</h2><label>Nom de la personne ou du garage<input id="aNom" placeholder="Garage Dupont"></label><label>Code choisi (6 caractères minimum)<input id="aCode" placeholder="ex. Dupont-4821"></label><button class="btn primary" id="aGen">Créer</button><div id="aOut"></div></section>' +
      '<section class="card"><h2>Codes actifs (' + CFG.codes.length + ')</h2>' + CFG.codes.map(function (c) { return '<div class="row"><span>' + h(c.nom) + '</span><span class="muted">' + (c.admin ? 'administrateur' : 'utilisateur') + '</span></div>'; }).join('') + '<p class="muted small">Pour couper un accès : supprime sa ligne dans le fichier config.js.</p></section>' +
      '<section class="card"><h2>Utilisation</h2>' + (CFG.suiviUrl ? '<button class="btn" id="aLoad">Actualiser</button><div id="aUse"></div>' : '<p class="muted small">Le suivi n\'est pas encore activé (Google Sheet à relier).</p>') + '</section>';
  }
  function bindAdmin() {
    $('#aGen').onclick = function () {
      var n = $('#aNom').value.trim().replace(/"/g, ''), c = $('#aCode').value.trim();
      if (!n || c.length < 6) { toast('Nom + code de 6 caractères minimum.'); return; }
      var line = '    { nom: "' + n + '", empreinte: "' + window.empreinteCode(c) + '" },';
      $('#aOut').innerHTML = '<p class="small">Ligne à coller dans <b>config.js</b>, sous les autres codes :</p><pre class="code">' + h(line) + '</pre><button class="btn small" id="aCopy">Copier la ligne</button><p class="muted small">Donne ensuite à la personne le lien de l\'application et son code : <b>' + h(c) + '</b></p>';
      $('#aCopy').onclick = function () { navigator.clipboard.writeText(line).then(function () { toast('Ligne copiée'); }); };
    };
    var b = $('#aLoad'); if (b) b.onclick = function () {
      var code = sessionStorage.getItem('fg_admin_code') || prompt('Ton code administrateur :') || '';
      $('#aUse').innerHTML = '<p class="muted small">Chargement…</p>';
      fetch(CFG.suiviUrl + '?cle=' + encodeURIComponent(code)).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) { $('#aUse').innerHTML = '<p class="err">' + h(j.erreur || 'Erreur') + '</p>'; return; }
        sessionStorage.setItem('fg_admin_code', code);
        $('#aUse').innerHTML = j.lignes.length ? j.lignes.map(function (l) { return '<div class="use"><b>' + h(l.nom) + '</b><span class="muted small">Dernière utilisation : ' + h(new Date(l.derniere).toLocaleDateString('fr-FR')) + ' · ' + h(l.ouvertures) + ' jour(s) d\'utilisation · depuis le ' + h(new Date(l.premiere).toLocaleDateString('fr-FR')) + '</span></div>'; }).join('') : '<p class="muted small">Personne n\'a encore utilisé l\'application.</p>';
      }).catch(function () { $('#aUse').innerHTML = '<p class="err">Impossible de joindre le Google Sheet.</p>'; });
    };
  }

  /* ================= Démarrage ================= */
  window.addEventListener('DOMContentLoaded', function () {
    render(); ping();
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () {});
  });
  window.__FG = { compute: compute, buildPDFData: buildPDFData, commStruct: commStruct, getDB: function () { return DB; }, getDraft: function () { return draft; } };
})();
