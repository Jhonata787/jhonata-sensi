/* ACESSO · estado — o que este aparelho sabe, SEMPRE copiado de uma resposta do servidor. Nada aqui valida KEY.
   Chaves: access.cfg (endereço do servidor), access.acct (ID da conta + segredo do aparelho), access.state (último status). */
(function (root) {
  'use strict';
  var J = root.JS; if (!J) return;
  var KS = 'access.state', KA = 'access.acct', KC = 'access.cfg', STATUS = ['inactive', 'valid', 'expired', 'revoked'];
  var A = J.access = J.access || {};
  function blank() { return { status: 'inactive', permanent: false, plan: null, tier: 'normal', expiresAt: 0, activatedAt: 0, daysLeft: null, keyHint: '', checkedAt: 0, offset: 0, history: [], accountId: '', devices: { used: 0, max: 1 } }; }
  var MAP = { active: 'valid', expired: 'expired', revoked: 'revoked', none: 'inactive' };
  A.state = {
    STATUS: STATUS,
    get: function () {
      var s = J.store.get(KS, null); if (!s || typeof s !== 'object') return blank();
      var o = blank(); if (STATUS.indexOf(s.status) >= 0) o.status = s.status;
      o.tier = s.tier === 'vip' ? 'vip' : 'normal'; o.permanent = !!s.permanent; o.plan = s.plan == null ? null : s.plan;
      ['expiresAt', 'activatedAt', 'checkedAt'].forEach(function (k) { o[k] = +s[k] > 0 ? +s[k] : 0; });
      o.offset = isFinite(+s.offset) ? +s.offset : 0; o.daysLeft = s.daysLeft == null ? null : +s.daysLeft;
      o.keyHint = typeof s.keyHint === 'string' ? s.keyHint.slice(0, 8) : ''; o.accountId = typeof s.accountId === 'string' ? s.accountId.slice(0, 20) : '';
      o.history = Array.isArray(s.history) ? s.history.slice(0, 30) : [];
      if (s.devices && +s.devices.max > 0) o.devices = { used: +s.devices.used || 0, max: +s.devices.max };
      return o;
    },
    /* resposta de /status ou /activate do servidor ({access:{...}}) → grava */
    setFromServer: function (acc) {
      var o = blank(); if (!acc || typeof acc !== 'object') return o;
      o.status = MAP[acc.status] || 'inactive'; o.tier = acc.tier === 'vip' ? 'vip' : 'normal'; o.permanent = !!acc.permanent; o.plan = acc.plan == null ? null : acc.plan;
      o.expiresAt = +acc.expiresAt > 0 ? +acc.expiresAt : 0; o.activatedAt = +acc.activatedAt > 0 ? +acc.activatedAt : 0;
      o.daysLeft = acc.daysLeft == null ? null : +acc.daysLeft; o.keyHint = String(acc.keyHint || '').slice(0, 8); o.accountId = String(acc.accountId || '').slice(0, 20);
      o.history = Array.isArray(acc.history) ? acc.history.slice(0, 30) : []; o.checkedAt = Date.now(); o.offset = +acc.serverTime > 0 ? +acc.serverTime - Date.now() : 0;
      if (acc.devices && +acc.devices.max > 0) o.devices = { used: +acc.devices.used || 0, max: +acc.devices.max };
      J.store.set(KS, o); if (A.profile && acc.profile) A.profile.fromServer(acc.profile); if (J.bus && J.bus.emit) J.bus.emit('access:changed', o); return o;
    },
    clear: function () { J.store.remove(KS); if (J.bus && J.bus.emit) J.bus.emit('access:changed', blank()); },
    /* hora do servidor (corrige relógio errado do aparelho) */
    now: function () { return Date.now() + A.state.get().offset; },
    /* status efetivo agora: 'valid' cuja data passou vira 'expired' mesmo sem internet */
    effective: function () {
      var s = A.state.get();
      if (s.status === 'valid' && !s.permanent && A.validity && A.validity.isExpired(s.expiresAt, A.state.now())) return 'expired';
      return s.status;
    },
    /* VIP = último status do servidor diz vip E o acesso ainda vale */
    isVip: function () { return !!(A.configured && A.configured()) && A.state.effective() === 'valid' && A.state.get().tier === 'vip'; },
    cfg: function () { var c = J.store.get(KC, null); return c && typeof c.endpoint === 'string' ? c : { endpoint: '' }; },
    setEndpoint: function (u) { u = String(u || '').trim().replace(/\/+$/, ''); J.store.set(KC, { endpoint: u }); return u; },
    acct: function () { var a = J.store.get(KA, null); return a && typeof a.id === 'string' && typeof a.secret === 'string' ? a : null; },
    setAcct: function (a) { J.store.set(KA, a); },
    clearAcct: function () { J.store.remove(KA); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
