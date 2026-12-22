/* QR CODE — gerador próprio (modo byte, correção M, versões 1 a 10). Sem DOM: roda também em Node.
 * Uso: JS.qr.make('texto') -> { size, get(x,y) } ou JS.qr.toCanvas(canvas, 'texto', pxPorModulo)
 * Limite: 213 bytes (UTF-8) na versão 10. Passando disso, make() devolve null (o chamador avisa).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var J = (root.JS = root.JS || {});

  /* versão -> [total de palavras-código, palavras EC por bloco, [blocos grupo 1, dados g1], [blocos grupo 2, dados g2]] (nível M) */
  var TAB = {
    1: [26, 10, [1, 16], [0, 0]], 2: [44, 16, [1, 28], [0, 0]], 3: [70, 26, [1, 44], [0, 0]], 4: [100, 18, [2, 32], [0, 0]],
    5: [134, 24, [2, 43], [0, 0]], 6: [172, 16, [4, 27], [0, 0]], 7: [196, 18, [4, 31], [0, 0]], 8: [242, 22, [2, 38], [2, 39]],
    9: [292, 22, [3, 36], [2, 37]], 10: [346, 26, [4, 43], [1, 44]]
  };
  var ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
  var REMAINDER = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0 };

  /* aritmética de Galois GF(256), polinômio 0x11D */
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  function gmul(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function genPoly(n) {
    var p = [1];
    for (var i = 0; i < n; i++) {
      var q = new Array(p.length + 1); for (var k = 0; k < q.length; k++) q[k] = 0;
      for (var j = 0; j < p.length; j++) { q[j] ^= p[j]; q[j + 1] ^= gmul(p[j], EXP[i]); }
      p = q;
    }
    return p;
  }
  function rsEncode(data, n) {
    var g = genPoly(n), res = data.concat(new Array(n).fill(0));
    for (var i = 0; i < data.length; i++) {
      var c = res[i];
      if (c) for (var j = 0; j < g.length; j++) res[i + j] ^= gmul(g[j], c);
    }
    return res.slice(data.length);
  }

  function utf8(s) {
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) { c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00); }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }

  function pickVersion(n) {
    for (var v = 1; v <= 10; v++) {
      var t = TAB[v], cap = t[2][0] * t[2][1] + t[3][0] * t[3][1];
      var lenBits = v <= 9 ? 8 : 16;
      if (Math.ceil((4 + lenBits + n * 8) / 8) <= cap) return v;
    }
    return 0;
  }

  function buildCodewords(bytes, v) {
    var t = TAB[v], cap = t[2][0] * t[2][1] + t[3][0] * t[3][1], bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); }
    put(4, 4); put(bytes.length, v <= 9 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    for (var k = 0; k < 4 && bits.length < cap * 8; k++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    for (var pad = 0; data.length < cap; pad++) data.push(pad % 2 ? 0x11 : 0xec);
    /* blocos */
    var blocks = [], pos = 0, g, n;
    for (g = 2; g <= 3; g++) for (n = 0; n < t[g][0]; n++) { blocks.push(data.slice(pos, pos + t[g][1])); pos += t[g][1]; }
    var ecs = blocks.map(function (b) { return rsEncode(b, t[1]); });
    var out = [], maxD = Math.max(t[2][1], t[3][1]);
    for (i = 0; i < maxD; i++) blocks.forEach(function (b) { if (i < b.length) out.push(b[i]); });
    for (i = 0; i < t[1]; i++) ecs.forEach(function (e) { out.push(e[i]); });
    return out;
  }

  function bch(val, poly, bitsLen) {
    var d = val << bitsLen, len = poly.toString(2).length;
    while (d.toString(2).length >= len) d ^= poly << (d.toString(2).length - len);
    return (val << bitsLen) | d;
  }

  function makeMatrix(v, codewords) {
    var size = 17 + 4 * v, m = [], fn = [], r, c;
    for (r = 0; r < size; r++) { m.push(new Array(size).fill(0)); fn.push(new Array(size).fill(false)); }
    function set(x, y, val) { m[y][x] = val ? 1 : 0; fn[y][x] = true; }
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= size || y >= size) continue;
        var d = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, d !== 4 && d !== 2);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    var al = ALIGN[v];
    al.forEach(function (ay) {
      al.forEach(function (ax) {
        if ((ax === 6 && ay === 6) || (ax === 6 && ay === size - 7) || (ax === size - 7 && ay === 6)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });
    for (var i = 8; i < size - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    set(8, size - 8, 1); /* módulo escuro fixo */
    /* reserva das áreas de formato e versão */
    for (i = 0; i < 9; i++) { fn[8][i] = true; fn[i][8] = true; }
    for (i = 0; i < 8; i++) { fn[8][size - 1 - i] = true; fn[size - 1 - i][8] = true; }
    if (v >= 7) {
      var vi = bch(v, 0x1f25, 12);
      for (i = 0; i < 18; i++) {
        var bit = (vi >> i) & 1, a = size - 11 + (i % 3), b = Math.floor(i / 3);
        set(a, b, bit); set(b, a, bit);
      }
    }
    /* dados em zigue-zague */
    var bits = [];
    codewords.forEach(function (cw) { for (var k = 7; k >= 0; k--) bits.push((cw >> k) & 1); });
    for (i = 0; i < REMAINDER[v]; i++) bits.push(0);
    var idx = 0, up = true;
    for (var x = size - 1; x > 0; x -= 2) {
      if (x === 6) x--;
      for (var n = 0; n < size; n++) {
        var y = up ? size - 1 - n : n;
        for (var dx2 = 0; dx2 < 2; dx2++) {
          var xx = x - dx2;
          if (fn[y][xx]) continue;
          m[y][xx] = idx < bits.length ? bits[idx++] : 0;
        }
      }
      up = !up;
    }
    return { m: m, fn: fn, size: size };
  }

  var MASKS = [
    function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x, y) { return x % 3 === 0; },
    function (x, y) { return (x + y) % 3 === 0; }, function (x, y) { return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0; },
    function (x, y) { return ((x * y) % 2) + ((x * y) % 3) === 0; }, function (x, y) { return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; },
    function (x, y) { return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; }
  ];

  function applyMask(obj, k, v) {
    var size = obj.size, out = obj.m.map(function (row) { return row.slice(); }), x, y;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (!obj.fn[y][x] && MASKS[k](x, y)) out[y][x] ^= 1;
    /* formato: nível M = 00 */
    var fmt = bch((0 << 3) | k, 0x537, 10) ^ 0x5412, i;
    function bit(n) { return (fmt >> n) & 1; }
    for (i = 0; i <= 5; i++) out[i][8] = bit(i);
    out[7][8] = bit(6); out[8][8] = bit(7); out[8][7] = bit(8);
    for (i = 9; i < 15; i++) out[8][14 - i] = bit(i);
    for (i = 0; i < 8; i++) out[8][size - 1 - i] = bit(i);
    for (i = 8; i < 15; i++) out[size - 15 + i][8] = bit(i);
    out[size - 8][8] = 1;
    return out;
  }
  function penalty(m) {
    var size = m.length, p = 0, x, y, run, i;
    for (y = 0; y < size; y++) {
      run = 1;
      for (x = 1; x < size; x++) { if (m[y][x] === m[y][x - 1]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; }
    }
    for (x = 0; x < size; x++) {
      run = 1;
      for (y = 1; y < size; y++) { if (m[y][x] === m[y - 1][x]) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; }
    }
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) { var s = m[y][x]; if (s === m[y][x + 1] && s === m[y + 1][x] && s === m[y + 1][x + 1]) p += 3; }
    var pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = pat.slice().reverse();
    function match(get, n) {
      var q = 0;
      for (var a = 0; a + 11 <= n; a++) {
        var ok1 = true, ok2 = true;
        for (var b = 0; b < 11; b++) { var vb = get(a + b); if (vb !== pat[b]) ok1 = false; if (vb !== pat2[b]) ok2 = false; }
        if (ok1) q += 40; if (ok2) q += 40;
      }
      return q;
    }
    for (y = 0; y < size; y++) p += match(function (i2) { return m[y][i2]; }, size);
    for (x = 0; x < size; x++) p += match(function (i2) { return m[i2][x]; }, size);
    var dark = 0; for (y = 0; y < size; y++) for (x = 0; x < size; x++) dark += m[y][x];
    p += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
    return p;
  }

  J.qr = {
    maxBytes: 213,
    make: function (text) {
      var bytes = utf8(String(text)), v = pickVersion(bytes.length);
      if (!v) return null;
      var obj = makeMatrix(v, buildCodewords(bytes, v)), best = null, bp = Infinity;
      for (var k = 0; k < 8; k++) { var mm = applyMask(obj, k, v), pe = penalty(mm); if (pe < bp) { bp = pe; best = mm; } }
      return { size: obj.size, version: v, bytes: bytes.length, rows: best, get: function (x, y) { return best[y][x] === 1; } };
    },
    /* desenha com 4 módulos de margem; devolve false se o texto não cabe */
    toCanvas: function (canvas, text, px, dark, light) {
      var q = J.qr.make(text); if (!q) return false;
      px = px || 6; var n = q.size + 8, ctx = canvas.getContext('2d');
      canvas.width = canvas.height = n * px;
      ctx.fillStyle = light || '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = dark || '#000000';
      for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) if (q.get(x, y)) ctx.fillRect((x + 4) * px, (y + 4) * px, px, px);
      return true;
    }
  };
  if (typeof module !== 'undefined') module.exports = J.qr;
})();
