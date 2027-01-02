/* ACESSO · cliente do servidor KEY MANAGER — único ponto de rede do sistema de KEY.
   O app NUNCA valida KEY: manda o texto digitado ao servidor e mostra o que ele responder. */
(function (root) {
  'use strict';
  var J = root.JS; if (!J) return;
  var A = J.access = J.access || {};
  A.DEFAULT_ENDPOINT = 'https://jhonata-sensi-key-manager.jhonata-sensi.workers.dev/api/app'; /* servidor oficial de KEYs; o que for salvo em Minha KEY tem prioridade */
  A.config = { timeoutMs: 12000 };
  A.endpoint = function () { var c = A.state.cfg(); if (c.off) return ''; var e = c.endpoint || A.DEFAULT_ENDPOINT || ''; return /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)/i.test(e + '/') ? e : ''; };
  A.configured = function () { return !!A.endpoint(); };
  /* identificador de instalação: aleatório, gerado uma vez e guardado neste aparelho (o servidor só guarda o hash) */
  A.installId = function () {
    var id = J.store.get('access.install', ''); if (typeof id === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(id)) return id;
    var a = new Uint8Array(24), x = ''; id = '';
    if (root.crypto && root.crypto.getRandomValues) root.crypto.getRandomValues(a); else for (var i = 0; i < 24; i++) a[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < a.length; j++) x += (a[j] < 16 ? '0' : '') + a[j].toString(16);
    id = 'i' + x; J.store.set('access.install', id); return id;
  };
  function fail(code, extra) { return Promise.resolve(Object.assign({ ok: false, code: code }, extra || {})); }
  function req(method, path, body, authed) {
    var base = A.endpoint(); if (!base) return fail('not_configured');
    var h = { 'Content-Type': 'application/json', 'X-Install-Id': A.installId() };
    if (authed) { var a = A.state.acct(); if (!a) return fail('account_lost'); h.Authorization = 'Bearer ' + a.id + '.' + a.secret; }
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, t = ctl ? setTimeout(function () { ctl.abort(); }, A.config.timeoutMs) : 0;
    return fetch(base + path, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (t) clearTimeout(t); return r.json().then(function (j) { return { http: r.status, json: j || {} }; }, function () { return { http: r.status, json: {} }; }); },
        function () { if (t) clearTimeout(t); return { net: true }; })
      .then(function (x) {
        if (x.net) return { ok: false, code: 'offline' };
        if (x.http === 401 && authed && x.json.code === 'unlinked') return { ok: false, code: 'unlinked', http: 401, json: x.json };
        if (x.http === 403 && x.json.code === 'devices') return { ok: false, code: 'devices', http: 403, json: x.json, message: x.json.error };
        if (x.http === 401 && authed) return { ok: false, code: 'account_lost', http: 401, json: x.json };
        if (x.http === 429) return { ok: false, code: 'rate', http: 429, json: x.json };
        if (x.http >= 500) return { ok: false, code: 'error', http: x.http, json: x.json };
        return { ok: x.http >= 200 && x.http < 300, code: x.http >= 200 && x.http < 300 ? 'ok' : 'error', http: x.http, json: x.json };
      });
  }
  A.client = {
    /* cria a conta no servidor (uma vez por instalação). Devolve o código de recuperação, que só existe agora. */
    register: function (nick) {
      return req('POST', '/register', { nickname: nick || '', device: (J.deviceName && J.deviceName()) || '', ver: J.VERSION }, false).then(function (r) {
        if (!r.ok || !r.json.accountId) return r.ok ? { ok: false, code: 'error' } : r;
        A.state.setAcct({ id: r.json.accountId, secret: r.json.secret, rec: r.json.recovery, nick: nick || '' });
        return { ok: true, code: 'registered', accountId: r.json.accountId, recovery: r.json.recovery };
      });
    },
    recover: function (id, code) {
      return req('POST', '/recover', { accountId: String(id || '').trim().toUpperCase(), recovery: String(code || '').trim() }, false).then(function (r) {
        if (r.code === 'devices') return r;
        if (r.http === 401) return { ok: false, code: 'bad_recovery', message: (r.json && r.json.error) || 'ID ou código incorretos.' };
        if (!r.ok || !r.json.secret) return r.ok ? { ok: false, code: 'error' } : r;
        A.state.setAcct({ id: r.json.accountId, secret: r.json.secret, rec: r.json.recovery, nick: '' });
        if (r.json.access) A.state.setFromServer(r.json.access);
        return { ok: true, code: 'recovered', accountId: r.json.accountId };
      });
    },
    status: function () {
      return req('POST', '/status', { ver: J.VERSION, device: (J.deviceName && J.deviceName()) || '' }, true).then(function (r) {
        if (r.ok && r.json.access) { r.state = A.state.setFromServer(r.json.access); r.code = 'ok'; }
        return r;
      });
    },
    /* ativar: o servidor decide (invalid | used | expired | revoked | activated | renewed | already_active) */
    activate: function (key) {
      key = String(key || '').trim(); if (!key) return fail('invalid');
      return req('POST', '/activate', { key: key }, true).then(function (r) {
        if (r.json && r.json.access) A.state.setFromServer(r.json.access);
        if (r.http === 200 && r.json && r.json.code) return { ok: !!r.json.ok, code: r.json.code };
        return r;
      });
    },
    rotateRecovery: function () { return req('POST', '/recovery', {}, true).then(function (r) { if (r.ok && r.json.recovery) { var a = A.state.acct(); if (a) { a.rec = r.json.recovery; A.state.setAcct(a); } return { ok: true, recovery: r.json.recovery }; } return r; }); },
    vipSensi: function (body) {
      return req('POST', '/vip/sensi', body, true).then(function (r) { if (r.http === 403 && r.json && r.json.code === 'not_vip') r.code = 'not_vip'; return r; });
    },
    prices: function () { return req('GET', '/prices', undefined, true); },
    avatar: function () { return req('GET', '/avatar', undefined, true); },
    pushStats: function (s) { return req('PUT', '/stats', s, true); },
    saveData: function (obj) { return req('PUT', '/data', obj, true); },
    loadData: function () { return req('GET', '/data', undefined, true); }
  };

  /* progresso do jogador na conta (para reinstalar / trocar de aparelho) */
  function hashStr(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  A.sync = {
    snapshot: function () { var E = J.engine; return E.backupBuild(null, J.store.dump(), {}); },
    push: function (force) {
      if (!A.configured() || !A.state.acct()) return fail('not_configured');
      var snap = A.sync.snapshot(), txt = JSON.stringify(snap), sig = hashStr(JSON.stringify(snap.data));
      if (!force && J.store.get('access.sync', {}).sig === sig) return fail('unchanged');
      if (txt.length > 1.9 * 1024 * 1024) return fail('too_big');
      return A.client.saveData(snap).then(function (r) { if (r.ok) { J.store.set('access.sync', { sig: sig, at: Date.now() }); return { ok: true, code: 'saved', bytes: r.json.bytes }; } return r; });
    },
    pull: function (mode) {
      return A.client.loadData().then(function (r) {
        if (!r.ok) return r;
        if (!r.json.data) return { ok: false, code: 'no_data' };
        var v = J.engine.backupValidate(JSON.stringify(r.json.data)); if (!v.ok) return { ok: false, code: 'bad_data', errors: v.errors };
        var changed = J.engine.backupApply(v.data, mode || 'merge', J.store);
        if (J.settings && J.settings.apply) J.settings.apply();
        return { ok: true, code: 'restored', changed: changed, at: r.json.updatedAt };
      });
    }
  };

  /* consulta ao abrir o app e ao voltar para ele: atualiza o status; se falhar por rede, mantém o último status conhecido */
  A.refresh = function () {
    if (!A.configured() || !A.state.acct()) return Promise.resolve({ ok: false, code: A.configured() ? 'account_lost' : 'not_configured' });
    return A.client.status().then(function (r) {
      /* aparelho desvinculado (ou sem vaga): perde o acesso aqui; a tela de ativação explica o motivo */
      if (r.code === 'unlinked' || r.code === 'devices') { J.store.set('access.block', r.code); A.state.clear(); A.state.clearAcct(); if (A.profile) A.profile.clear(); }
      else if (r.ok) J.store.remove('access.block');
      return r;
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
