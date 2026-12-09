/* Moteur PDF minimal + modèle de facture. Fonctionne hors ligne, sans librairie externe. */
(function () {
  'use strict';
  var MM = 72 / 25.4, PW = 595.28, PH = 841.89;
  var CP = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F, 0x202F: 0x20, 0x00A0: 0x20 };
  function enc(s) {
    s = String(s == null ? '' : s); var o = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i), b;
      if (c < 128) b = c; else if (CP[c] !== undefined) b = CP[c]; else if (c >= 160 && c < 256) b = c; else b = 63;
      o += String.fromCharCode(b);
    }
    return o;
  }
  function esc(b) { return b.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
  function rgb(hex) { hex = hex.replace('#', ''); return [0, 2, 4].map(function (i) { return (parseInt(hex.substr(i, 2), 16) / 255).toFixed(3); }).join(' '); }
  function n(v) { return (Math.round(v * 100) / 100).toString(); }

  function Doc() { this.pages = []; this.images = []; this.cur = null; }
  Doc.prototype.addPage = function () { this.cur = []; this.pages.push(this.cur); return this; };
  Doc.prototype.w = function (str, font, size) {
    var t = enc(str), W = window.FONT_W[font || 'R'], s = 0;
    for (var i = 0; i < t.length; i++) s += W[t.charCodeAt(i)] || 500;
    return s * size / 1000 / MM; // en mm
  };
  Doc.prototype.fill = function (hex) { this.cur.push(rgb(hex) + ' rg'); return this; };
  Doc.prototype.stroke = function (hex, lw) { this.cur.push(rgb(hex) + ' RG ' + n((lw || 0.5)) + ' w'); return this; };
  Doc.prototype.rect = function (x, y, w, h) { // mm, depuis le haut
    this.cur.push(n(x * MM) + ' ' + n(PH - (y + h) * MM) + ' ' + n(w * MM) + ' ' + n(h * MM) + ' re f'); return this;
  };
  Doc.prototype.rrect = function (x, y, w, h, r) {
    var X = x * MM, Y = PH - (y + h) * MM, W = w * MM, H = h * MM, R = r * MM, k = 0.5523 * R, c = this.cur;
    c.push(n(X + R) + ' ' + n(Y) + ' m', n(X + W - R) + ' ' + n(Y) + ' l',
      n(X + W - R + k) + ' ' + n(Y) + ' ' + n(X + W) + ' ' + n(Y + R - k) + ' ' + n(X + W) + ' ' + n(Y + R) + ' c',
      n(X + W) + ' ' + n(Y + H - R) + ' l',
      n(X + W) + ' ' + n(Y + H - R + k) + ' ' + n(X + W - R + k) + ' ' + n(Y + H) + ' ' + n(X + W - R) + ' ' + n(Y + H) + ' c',
      n(X + R) + ' ' + n(Y + H) + ' l',
      n(X + R - k) + ' ' + n(Y + H) + ' ' + n(X) + ' ' + n(Y + H - R + k) + ' ' + n(X) + ' ' + n(Y + H - R) + ' c',
      n(X) + ' ' + n(Y + R) + ' l',
      n(X) + ' ' + n(Y + R - k) + ' ' + n(X + R - k) + ' ' + n(Y) + ' ' + n(X + R) + ' ' + n(Y) + ' c', 'f');
    return this;
  };
  Doc.prototype.line = function (x1, y1, x2, y2) { this.cur.push(n(x1 * MM) + ' ' + n(PH - y1 * MM) + ' m ' + n(x2 * MM) + ' ' + n(PH - y2 * MM) + ' l S'); return this; };
  Doc.prototype.text = function (str, x, y, o) { // y = ligne de base (mm depuis le haut)
    o = o || {}; var f = o.font || 'R', s = o.size || 9, fx = x;
    if (o.align === 'right') fx = x - this.w(str, f, s);
    else if (o.align === 'center') fx = x - this.w(str, f, s) / 2;
    var id = { R: 'F1', B: 'F2', I: 'F3' }[f];
    if (o.color) this.fill(o.color);
    this.cur.push('BT /' + id + ' ' + n(s) + ' Tf ' + n(fx * MM) + ' ' + n(PH - y * MM) + ' Td (' + esc(enc(str)) + ') Tj ET');
    return this;
  };
  Doc.prototype.wrap = function (str, font, size, maxw) {
    var words = String(str || '').split(/\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + ' ' + words[i] : words[i];
      if (this.w(t, font, size) <= maxw || !cur) cur = t; else { lines.push(cur); cur = words[i]; }
    }
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  };
  Doc.prototype.image = function (jpegBin, pw, ph, x, y, w, h) {
    var id = 'Im' + (this.images.length + 1);
    this.images.push({ id: id, data: jpegBin, w: pw, h: ph });
    this.cur.push('q ' + n(w * MM) + ' 0 0 ' + n(h * MM) + ' ' + n(x * MM) + ' ' + n(PH - (y + h) * MM) + ' cm /' + id + ' Do Q');
    return this;
  };
  Doc.prototype.output = function (title) {
    var objs = [], self = this;
    function add(s) { objs.push(s); return objs.length; }
    var cat = add(''), pagesId = add('');
    var f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    var f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    var f3 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');
    var xo = '';
    this.images.forEach(function (im) {
      var oid = add('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.data.length + ' >>\nstream\n' + im.data + '\nendstream');
      xo += '/' + im.id + ' ' + oid + ' 0 R ';
    });
    var res = '<< /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R /F3 ' + f3 + ' 0 R >> /XObject << ' + xo + '>> >>';
    var kids = [];
    this.pages.forEach(function (p) {
      var content = p.join('\n');
      var cid = add('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
      kids.push(add('<< /Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources ' + res + ' /Contents ' + cid + ' 0 R >>'));
    });
    objs[cat - 1] = '<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>';
    objs[pagesId - 1] = '<< /Type /Pages /Kids [' + kids.map(function (k) { return k + ' 0 R'; }).join(' ') + '] /Count ' + kids.length + ' >>';
    var info = add('<< /Title (' + esc(enc(title || '')) + ') /Producer (Facturation Garage) >>');
    var out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', offs = [];
    objs.forEach(function (o, i) { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    offs.forEach(function (o) { out += ('0000000000' + o).slice(-10) + ' 00000 n \n'; });
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    var u = new Uint8Array(out.length);
    for (var i = 0; i < out.length; i++) u[i] = out.charCodeAt(i) & 255;
    return u;
  };

  function dataUrlToBin(d) { var b = atob(d.split(',')[1]); return b; }

  /* ---------------- Modèle de facture ---------------- */
  var RED = '#E53324', INK = '#1A1A1A', GREY = '#6B6B6B', LIGHT = '#F4F4F4', LINE = '#DDDDDD', PINK = '#FDE3E0';

  function buildInvoice(d) {
    // d : objet préparé par l'application (textes déjà formatés)
    var doc = new Doc(); doc.addPage();
    var C = d.couleur || RED;
    // --- en-tête
    var gx = 15;
    if (d.logo) {
      var LH = 30, LW = Math.min(LH * d.logo.w / d.logo.h, 60);
      var lh = LW * d.logo.h / d.logo.w;
      doc.image(dataUrlToBin(d.logo.data), d.logo.w, d.logo.h, 15, 11 + (LH - lh) / 2, LW, lh);
      gx = 15 + LW + 6;
    }
    doc.text(d.garage.nom.toUpperCase(), gx, 19, { font: 'B', size: 13, color: INK });
    var gy = 24.5;
    d.garage.lignes.forEach(function (t) { doc.text(t, gx, gy, { size: 8.5, color: GREY }); gy += 4.2; });
    doc.text(d.titre, 195, 23, { font: 'B', size: 24, color: C, align: 'right' });
    doc.text('N° ' + d.numero, 195, 30, { font: 'B', size: 11, color: INK, align: 'right' });
    if (d.filigrane) doc.text(d.filigrane, 195, 36, { font: 'B', size: 10, color: C, align: 'right' });
    doc.stroke(C, 1.2).line(15, 49, 195, 49);

    // --- infos + client
    d.infos.forEach(function (kv, i) {
      doc.text(kv[0], 15, 58 + i * 5, { size: 8.5, color: GREY });
      doc.text(kv[1], 52, 58 + i * 5, { font: 'B', size: 9, color: INK });
    });
    doc.text('FACTURÉ À', 115, 56, { size: 7.5, color: GREY });
    d.client.forEach(function (t, i) {
      doc.text(t, 115, 62 + i * 4.8, { font: i === 0 ? 'B' : 'R', size: i === 0 ? 10.5 : 10, color: INK });
    });

    // --- véhicule
    var y = 87;
    if (d.vehicule && d.vehicule.length) {
      doc.fill(LIGHT).rect(15, y, 180, 14); doc.fill(C).rect(15, y, 1.4, 14);
      var xs = [20, 82, 118, 150];
      d.vehicule.forEach(function (kv, i) {
        doc.text(kv[0], xs[i], y + 5.5, { size: 6.8, color: GREY });
        doc.text(kv[1], xs[i], y + 10.5, { font: 'B', size: 9.5, color: INK });
      });
      y += 20;
    } else y = 92;

    // --- tableau
    var cols = { ref: 17, des: 40, qte: 136, pu: 156, tot: 178, tva: 193 };
    function header(ty) {
      doc.fill(INK).rect(15, ty, 180, 8);
      var hy = ty + 5.2, o = { font: 'B', size: 8, color: '#FFFFFF' };
      doc.text('RÉF.', cols.ref, hy, o); doc.text('DÉSIGNATION', cols.des, hy, o);
      doc.text('QTÉ', cols.qte, hy, { font: 'B', size: 8, color: '#FFFFFF', align: 'right' });
      doc.text('P.U. HT', cols.pu, hy, { font: 'B', size: 8, color: '#FFFFFF', align: 'right' });
      doc.text('TOTAL HT', cols.tot, hy, { font: 'B', size: 8, color: '#FFFFFF', align: 'right' });
      doc.text('TVA', cols.tva, hy, { font: 'B', size: 8, color: '#FFFFFF', align: 'right' });
      return ty + 8;
    }
    var page = 1;
    function footer() {
      doc.stroke(C, 0.8).line(15, 274, 195, 274);
      d.pied.forEach(function (t, i) { doc.text(t, 105, 278.5 + i * 4, { size: 7, color: GREY, align: 'center' }); });
    }
    function newPage(noHeader) {
      footer(); doc.addPage(); page++;
      doc.text(d.garage.nom.toUpperCase(), 15, 18, { font: 'B', size: 11, color: INK });
      doc.text(d.titre + ' N° ' + d.numero + ' (suite)', 195, 18, { font: 'B', size: 10, color: C, align: 'right' });
      doc.stroke(C, 1).line(15, 22, 195, 22);
      return noHeader ? 30 : header(27);
    }
    var row = header(y), LIMIT = 262, shade = false;
    d.sections.forEach(function (sec) {
      if (sec.titre) {
        if (row + 15 > LIMIT) row = newPage();
        row += 3; doc.text(sec.titre, cols.ref, row + 4, { font: 'B', size: 7.5, color: C }); row += 6; shade = false;
      } else {
        row += 2; doc.stroke(LINE, 0.6).line(15, row, 195, row);
      }
      sec.lignes.forEach(function (l) {
        var lines = doc.wrap(l.des, l.italique ? 'I' : 'R', 9, cols.qte - cols.des - 14);
        var h = 7 + (lines.length - 1) * 4;
        if (row + h > LIMIT) { row = newPage(); shade = false; }
        if (shade) doc.fill(LIGHT).rect(15, row, 180, h);
        var by = row + 4.6;
        doc.text(l.ref || '', cols.ref, by, { size: 7.5, color: GREY });
        lines.forEach(function (t, i) { doc.text(t, cols.des, by + i * 4, { font: l.italique ? 'I' : 'R', size: 9, color: INK }); });
        doc.text(l.qte || '', cols.qte, by, { size: 9, color: INK, align: 'right' });
        doc.text(l.pu || '', cols.pu, by, { size: 9, color: INK, align: 'right' });
        if (l.offert) doc.text('Offert', cols.tot, by, { font: 'B', size: 9, color: C, align: 'right' });
        else doc.text(l.total, cols.tot, by, { size: 9, color: INK, align: 'right' });
        doc.text(l.tva, cols.tva, by, { size: 9, color: INK, align: 'right' });
        row += h; shade = !shade;
      });
      if (!sec.titre) { doc.stroke(LINE, 0.6).line(15, row + 1, 195, row + 1); }
    });

    // --- bloc totaux + paiement
    var nTot = d.totaux.length;
    var totH = nTot * 5.5 + 16, payH = 44;
    var blockH = Math.max(totH, payH) + 8 + d.mentions.length * 4 + 4;
    if (row + 8 + blockH > 270) { row = newPage(true); }
    var tt = row + 8, tx0 = 125, tx1 = 195, ty = tt + 4;
    d.totaux.forEach(function (t) {
      if (t.sep) { doc.stroke(LINE, 0.6).line(tx0 + 3, ty - 3.5, tx1 - 3, ty - 3.5); ty += 1; }
      doc.text(t.k, tx0 + 3, ty, { font: t.gras ? 'B' : 'R', size: 9.5, color: INK });
      doc.text(t.v, tx1 - 3, ty, { font: t.gras ? 'B' : 'R', size: 9.5, color: INK, align: 'right' });
      ty += 5.5;
    });
    doc.fill(C).rect(tx0, ty - 1.5, tx1 - tx0, 10);
    doc.text('TOTAL TTC', tx0 + 3, ty + 5, { font: 'B', size: 11.5, color: '#FFFFFF' });
    doc.text(d.ttc, tx1 - 3, ty + 5, { font: 'B', size: 11.5, color: '#FFFFFF', align: 'right' });
    var totBottom = ty + 8.5;

    // paiement
    var p = d.paiement, px0 = 15, px1 = 117, pt = tt;
    doc.fill(LIGHT).rrect(px0, pt, px1 - px0, payH, 2);
    doc.text(p.titre, px0 + 5, pt + 7, { font: 'B', size: 10, color: INK });
    doc.text(p.sous, px0 + 5, pt + 12.5, { size: 8.5, color: GREY });
    p.lignes.forEach(function (kv, i) {
      doc.text(kv[0], px0 + 5, pt + 18.5 + i * 4.6, { size: 8.5, color: GREY });
      doc.text(kv[1], px0 + 20, pt + 18.5 + i * 4.6, { font: 'B', size: 8.5, color: INK });
    });
    if (p.ref) {
      doc.text(p.refLabel, px0 + 5, pt + 34, { size: 8, color: GREY });
      var rw = doc.w(p.ref, 'B', 9.5) + 4;
      doc.fill(PINK).rect(px0 + 4, pt + 35.4, rw, 5.2);
      doc.text(p.ref, px0 + 6, pt + 39, { font: 'B', size: 9.5, color: C });
    }
    if (p.qr) {
      var qs = 27, qx = px1 - qs - 4, qy = pt + 5, cnt = p.qr.length, m = qs / (cnt + 2);
      doc.fill('#FFFFFF').rrect(qx - 1, qy - 1, qs + 2, qs + 2, 1.5);
      doc.fill('#000000');
      for (var r = 0; r < cnt; r++) for (var c = 0; c < cnt; c++) if (p.qr[r][c]) doc.rect(qx + m * (c + 1), qy + m * (r + 1), m + 0.02, m + 0.02);
      doc.text('Scanner et payer', qx + qs / 2, pt + 37, { font: 'B', size: 7.5, color: INK, align: 'center' });
      doc.text('avec votre appli bancaire', qx + qs / 2, pt + 40, { size: 6.5, color: GREY, align: 'center' });
    }
    var my = Math.max(pt + payH, totBottom) + 7;
    d.mentions.forEach(function (t) {
      doc.wrap(t, 'R', 7.5, 180).forEach(function (l) { doc.text(l, 15, my, { size: 7.5, color: GREY }); my += 3.8; });
    });
    if (d.alerte) doc.text(d.alerte, 15, my + 1, { font: 'B', size: 7.5, color: C });
    footer();
    // numéros de page
    var total = doc.pages.length;
    doc.pages.forEach(function (pg, i) {
      doc.cur = pg; doc.text('Page ' + (i + 1) + '/' + total, 195, 291, { size: 6.8, color: GREY, align: 'right' });
    });
    return doc.output(d.titre + ' ' + d.numero);
  }

  window.FacturePDF = { build: buildInvoice, Doc: Doc };
})();
