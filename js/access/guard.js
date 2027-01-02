/* ACESSO · guarda — "esta função está liberada?". Só bloqueia quando há servidor configurado:
   sem servidor, nada é bloqueado (ninguém fica trancado para fora de um sistema que não existe). */
(function (root) {
  'use strict';
  var J = root.JS; if (!J) return;
  var A = J.access = J.access || {};
  var OPEN = ['ativar', 'minha-key', 'atualizar', 'backup', 'config', 'sobre', 'privacidade', 'ajuda', 'instalar', 'novidades', 'assistente', 'chamada', 'vip'];
  A.guard = {
    enforce: function () { return A.configured && A.configured(); },
    can: function () { if (!A.guard.enforce()) return true; return A.state.effective() === 'valid'; },
    allowsRoute: function (path) { return A.guard.can() || OPEN.indexOf(path) >= 0; },
    check: function () { var ok = A.guard.can(); return ok ? { ok: true } : { ok: false, message: A.messages.get(A.state.effective() === 'inactive' ? 'inactive' : A.state.effective()) }; }
  };
  /* roteador: rota bloqueada → tela de ativação (guarda o destino para voltar depois) */
  if (J.router && !J.router._accessWrapped) {
    var R = J.router, orig = R.render; R._accessWrapped = true;
    R.render = function () {
      var ctx = R.parse();
      if (!A.guard.allowsRoute(ctx.path)) { var t = '#/ativar?next=' + encodeURIComponent(ctx.path); try { history.replaceState(null, '', t); } catch (e) { location.hash = t; return; } ctx = R.parse(); }
      return orig.apply(R, arguments);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
