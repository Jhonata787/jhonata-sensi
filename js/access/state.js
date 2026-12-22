/* ACESSO · estado — o que este aparelho sabe sobre a ativação. Guarda só o que o SERVIDOR respondeu.
   Não contém nenhuma KEY fixa e não valida nada: a validação real será feita no servidor (ver docs/KEY-INTEGRACAO.md).
   Armazenamento: chave `access.state` em J.store (entra no backup como qualquer dado do app só quando a tela de KEY existir). */
(function (root) {
  'use strict';
  var J = root.JS; if (!J) return;
  var K = 'access.state', STATUS = ['inactive', 'valid', 'expired', 'revoked'];
  function blank() { return { status: 'inactive', expiresAt: 0, checkedAt: 0, keyHint: '', token: '' }; }
  var A = J.access = J.access || {};
  A.state = {
    STATUS: STATUS,
    get: function () {
      var s = J.store.get(K, null); if (!s || typeof s !== 'object') return blank();
      var o = blank(); if (STATUS.indexOf(s.status) >= 0) o.status = s.status;
      o.expiresAt = +s.expiresAt > 0 ? +s.expiresAt : 0; o.checkedAt = +s.checkedAt > 0 ? +s.checkedAt : 0;
      o.keyHint = typeof s.keyHint === 'string' ? s.keyHint.slice(0, 12) : ''; o.token = typeof s.token === 'string' ? s.token.slice(0, 2048) : '';
      return o;
    },
    /* resposta já validada pelo servidor → grava. Nunca chamar com dado digitado pelo usuário. */
    setFromServer: function (r) {
      var o = blank(); if (r && STATUS.indexOf(r.status) >= 0) o.status = r.status;
      o.expiresAt = r && +r.expiresAt > 0 ? +r.expiresAt : 0; o.checkedAt = Date.now();
      o.keyHint = r && typeof r.keyHint === 'string' ? r.keyHint.slice(0, 12) : ''; o.token = r && typeof r.token === 'string' ? r.token : '';
      J.store.set(K, o); if (J.bus && J.bus.emit) J.bus.emit('access:changed', o); return o;
    },
    clear: function () { J.store.remove(K); if (J.bus && J.bus.emit) J.bus.emit('access:changed', blank()); },
    /* status efetivo agora: um 'valid' cuja data passou vira 'expired' sem precisar do servidor */
    effective: function (now) {
      var s = A.state.get();
      if (s.status === 'valid' && A.validity && A.validity.isExpired(s.expiresAt, now)) return 'expired';
      return s.status;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
