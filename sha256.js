/* SHA-256 (implémentation compacte, sans dépendance) */
window.sha256 = function (ascii) {
  function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
  var str = unescape(encodeURIComponent(ascii));
  var K = [], H = [], i, j, isC = {};
  for (var c = 2, cnt = 0; cnt < 64; c++) {
    if (!isC[c]) {
      for (i = 0; i < 313; i += c) isC[i] = c;
      if (cnt < 8) H[cnt] = (Math.pow(c, .5) * 4294967296) | 0;
      K[cnt++] = (Math.pow(c, 1 / 3) * 4294967296) | 0;
    }
  }
  var words = [], bl = str.length * 8;
  str += '\x80';
  while (str.length % 64 - 56) str += '\x00';
  for (i = 0; i < str.length; i++) words[i >> 2] |= str.charCodeAt(i) << ((3 - i) % 4) * 8;
  words[words.length] = ((bl / 4294967296) | 0);
  words[words.length] = (bl | 0);
  for (j = 0; j < words.length;) {
    var w = words.slice(j, j += 16), old = H.slice(0, 8);
    for (i = 0; i < 64; i++) {
      var w15 = w[i - 15], w2 = w[i - 2], a = H[0], e = H[4];
      var t1 = H[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & H[5]) ^ ((~e) & H[6])) + K[i] +
        (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
      var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & H[1]) ^ (a & H[2]) ^ (H[1] & H[2]));
      H = [(t1 + t2) | 0].concat(H); H[4] = (H[4] + t1) | 0; H.length = 8;
    }
    for (i = 0; i < 8; i++) H[i] = (H[i] + old[i]) | 0;
  }
  var out = '';
  for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (H[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
  return out;
};
window.empreinteCode = function (code) { return window.sha256('fg1|' + String(code).trim()); };
