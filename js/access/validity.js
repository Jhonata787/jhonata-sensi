/* ACESSO · validade — funções puras (sem rede, sem storage). Preparação para o futuro sistema de KEY.
   Nada aqui decide se alguém pode ou não usar o app: só calcula e formata tempo. */
(function (root) {
  'use strict';
  var DAY = 86400000, HOUR = 3600000, MIN = 60000;
  var V = {
    /* expiresAt: ms epoch (vem do servidor no futuro). Retorna ms restantes (>= 0) ou null se não há data. */
    remaining: function (expiresAt, now) {
      if (!(expiresAt > 0)) return null;
      var left = expiresAt - (now == null ? Date.now() : now);
      return left > 0 ? left : 0;
    },
    isExpired: function (expiresAt, now) { var r = V.remaining(expiresAt, now); return r !== null && r === 0; },
    parts: function (ms) {
      if (ms == null) return null;
      return { d: Math.floor(ms / DAY), h: Math.floor(ms % DAY / HOUR), m: Math.floor(ms % HOUR / MIN) };
    },
    /* "3 dias e 4 h", "5 h 20 min", "menos de 1 min", "expirada" */
    format: function (ms) {
      if (ms == null) return 'sem data de validade';
      if (ms <= 0) return 'expirada';
      var p = V.parts(ms);
      if (p.d > 0) return p.d + (p.d === 1 ? ' dia' : ' dias') + (p.h ? ' e ' + p.h + ' h' : '');
      if (p.h > 0) return p.h + ' h' + (p.m ? ' ' + p.m + ' min' : '');
      if (p.m > 0) return p.m + ' min';
      return 'menos de 1 min';
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = V;
  var J = root.JS; if (J) { J.access = J.access || {}; J.access.validity = V; }
})(typeof window !== 'undefined' ? window : globalThis);
