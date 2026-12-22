/* ACESSO · guarda — ponto único que perguntará "esta função está liberada?".
   ENFORCE = false: NENHUMA função do app é bloqueada nesta versão. Quando o sistema de KEY existir, a regra entra aqui
   (e só aqui), sem mexer nas telas. */
(function (root) {
  'use strict';
  var J = root.JS; if (!J) return;
  var A = J.access = J.access || {};
  A.guard = {
    ENFORCE: false,
    can: function (feature) { if (!A.guard.ENFORCE) return true; return A.state.effective() === 'valid'; },
    /* usado pelas telas: devolve {ok} e, se bloqueado, a mensagem a exibir */
    check: function (feature) { var ok = A.guard.can(feature); return ok ? { ok: true } : { ok: false, message: A.messages.get(A.state.effective() === 'inactive' ? 'inactive' : A.state.effective()) }; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
