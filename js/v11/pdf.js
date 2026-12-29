/* PDF da sensibilidade, gerado no próprio aparelho (funciona offline). Página A4, fontes padrão do PDF. */
(function (root) {
  'use strict';
  var J = root.JS; if (!J) return;
  function esc(s) {
    var o = '', i, c; s = String(s).replace(/→/g, '>').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); if (c > 255) c = 63; o += c === 40 || c === 41 || c === 92 ? '\\' + s[i] : c < 32 ? ' ' : c > 126 ? '\\' + ('00' + c.toString(8)).slice(-3) : s[i]; }
    return o;
  }
  /* d = { perfil, aparelho, data, campos: [[rótulo, valor]] } -> string (só bytes ASCII) */
  function montar(d) {
    var p = [];
    function ret(x, y, w, hh, cor) { p.push(cor + ' rg ' + x + ' ' + y + ' ' + w + ' ' + hh + ' re f'); }
    function txt(x, y, tam, cor, s, b) { p.push('BT /' + (b ? 'F2' : 'F1') + ' ' + tam + ' Tf ' + cor + ' rg ' + x + ' ' + y + ' Td (' + esc(s) + ') Tj ET'); }
    ret(0, 0, 595, 842, '0.027 0.039 0.071'); ret(0, 836, 298, 6, '0.133 0.827 0.933'); ret(298, 836, 297, 6, '0.545 0.361 0.965');
    txt(48, 780, 26, '1 1 1', 'JHÔNATA SENSI', true); txt(48, 760, 11, '0.133 0.827 0.933', 'Configuração de sensibilidade para Free Fire (escala 0 a 200)');
    [['Perfil', d.perfil], ['Aparelho', d.aparelho], ['Gerada em', d.data]].forEach(function (r, i) {
      var y = 712 - i * 30; txt(48, y, 10, '0.6 0.65 0.75', r[0].toUpperCase()); txt(160, y, 13, '1 1 1', String(r[1] || '-').slice(0, 58), true);
    });
    d.campos.forEach(function (c, i) {
      var y = 560 - i * 66, v = Math.max(0, Math.min(200, +c[1] || 0));
      ret(48, y, 499, 54, '0.063 0.086 0.145');
      txt(66, y + 30, 13, '1 1 1', c[0], true); txt(480, y + 20, 24, '1 1 1', String(c[1]), true);
      ret(66, y + 13, 380, 6, '0.15 0.19 0.28'); ret(66, y + 13, Math.round(380 * v / 200), 6, '0.133 0.827 0.933');
    });
    txt(48, 70, 10, '0.6 0.65 0.75', 'Valores são recomendações calculadas: não são oficiais do jogo e não garantem capa.');
    txt(48, 54, 10, '0.6 0.65 0.75', 'Teste no treino e ajuste de 3 em 3 pontos.');
    var stream = p.join('\n'), objs = [
      '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>',
      '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    var out = '%PDF-1.4\n', off = [];
    objs.forEach(function (o, i) { off.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var x = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(function (n) { return ('000000000' + n).slice(-10) + ' 00000 n \n'; }).join('');
    return out + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
  }
  J.pdf = {
    montar: montar,
    sensi: function (rec) {
      var v = rec.data.values, m = rec.data.meta || {};
      var txt = montar({ perfil: rec.name || rec.title, aparelho: (rec.data.device && rec.data.device.name) || m.device, data: new Date(rec.ts || Date.now()).toLocaleString('pt-BR'), campos: J.data.FIELDS.map(function (f) { return [f.l, v[f.k]]; }) });
      J.util.download('jhonata-sensi.pdf', new Blob([txt], { type: 'application/pdf' }), 'application/pdf');
      J.toast('PDF gerado', 'ok');
    }
  };
})(window);
