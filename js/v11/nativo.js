/* APK: downloads (backup, imagem, PDF) viram arquivo na pasta Downloads; o app conta como instalado. */
(function () {
  'use strict';
  var J = window.JS, N = window.JSNativo; if (!N) return;
  window.JS_NO_SW = true; /* no APK os arquivos já vêm embutidos */
  J.isStandalone = function () { return true; };
  var clique = HTMLAnchorElement.prototype.click;
  function salvar(a) {
    var nome = a.getAttribute('download') || 'jhonata-sensi';
    fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) {
      var f = new FileReader();
      f.onload = function () { N.salvarArquivo(nome, b.type || 'application/octet-stream', String(f.result).split(',')[1] || ''); };
      f.readAsDataURL(b);
    }).catch(function () { J.toast('Não consegui salvar o arquivo', 'warn'); });
  }
  HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download') && /^(blob|data):/.test(this.href)) return salvar(this); return clique.call(this); };
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[download]'); if (a && /^(blob|data):/.test(a.href)) { e.preventDefault(); salvar(a); } }, true);
})();
