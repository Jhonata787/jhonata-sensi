/* ACESSO · cliente do servidor — ÚNICO ponto de comunicação com o futuro serviço de KEYs.
   Hoje não há servidor: toda chamada responde NOT_CONFIGURED e nada sai do aparelho.
   Para integrar depois: defina `JS.access.config.endpoint` (https) e adicione o domínio em `connect-src` do index.html.
   Contrato esperado do servidor: docs/KEY-INTEGRACAO.md. */
(function (root) {
  'use strict';
  var J = root.JS; if (!J) return;
  var A = J.access = J.access || {};
  A.config = { endpoint: '', timeoutMs: 10000 };
  function fail(code, extra) { var e = { ok: false, code: code }; if (extra) for (var k in extra) e[k] = extra[k]; return Promise.resolve(e); }
  function call(path, body) {
    var base = String(A.config.endpoint || '').replace(/\/+$/, '');
    if (!/^https:\/\//i.test(base)) return fail('not_configured');
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, t = ctl ? setTimeout(function () { ctl.abort(); }, A.config.timeoutMs) : 0;
    return fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (t) clearTimeout(t); return r.json().then(function (j) { return { http: r.status, json: j }; }, function () { return { http: r.status, json: null }; }); })
      .then(function (x) {
        if (x.http >= 500 || !x.json) return { ok: false, code: 'error' };
        var s = x.json.status;
        if (x.http === 200 && (s === 'valid' || s === 'expired' || s === 'revoked')) return { ok: s === 'valid', code: s, data: x.json };
        return { ok: false, code: x.json.code === 'invalid' || x.http === 404 ? 'invalid' : 'error' };
      }, function () { if (t) clearTimeout(t); return { ok: false, code: 'offline' }; });
  }
  A.client = {
    /* ativar: o servidor recebe a KEY digitada e devolve status + validade. A KEY não é guardada pelo app. */
    activate: function (key) { key = String(key || '').trim(); if (!key) return fail('invalid'); return call('/v1/activate', { key: key, app: 'jhonata-sensi', ver: J.VERSION }); },
    /* consultar validade da KEY já ativada (o servidor reconhece pelo token devolvido na ativação) */
    check: function () { var s = A.state.get(); if (!s.token) return fail('invalid'); return call('/v1/check', { token: s.token, app: 'jhonata-sensi', ver: J.VERSION }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
