/* ACESSO · perfil do usuário — nome e foto vêm do servidor (definidos pelo administrador); estatísticas são contagens reais deste aparelho.
   O app só guarda uma cópia para mostrar; quem manda é o servidor. */
(function (root) {
  'use strict';
  var J = root.JS; if (!J) return;
  var A = J.access = J.access || {}, K = 'access.profile', DAY = 86400000;
  function load() { var p = J.store.get(K, null); return p && typeof p === 'object' ? p : { name: '', ver: 0, avatar: '' }; }
  function dayKey(t) { var d = new Date(t), m = d.getMonth() + 1, x = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (x < 10 ? '0' : '') + x; }
  A.profile = {
    get: function () { return load(); },
    clear: function () { J.store.remove(K); J.store.remove('access.stats.sig'); A.profile.paint(); },
    /* p = { name, hasAvatar, ver } vindo do servidor */
    fromServer: function (p) {
      if (!p || typeof p !== 'object') return; var c = load(), name = typeof p.name === 'string' ? p.name.slice(0, 40) : '';
      var next = { name: name, ver: +p.ver || 0, avatar: p.hasAvatar ? c.avatar || '' : '' };
      J.store.set(K, next); A.profile.paint();
      if (p.hasAvatar && (c.ver !== next.ver || !next.avatar) && A.client && A.client.avatar) A.client.avatar().then(function (r) {
        if (r.ok && r.json && typeof r.json.avatar === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(r.json.avatar)) { var n = load(); n.avatar = r.json.avatar; n.ver = +r.json.ver || next.ver; J.store.set(K, n); A.profile.paint(); if (J.bus) J.bus.emit('access:profile'); }
      });
    },
    /* bolinha no topo: aparece quando há conta com acesso válido */
    paint: function () {
      var el = document.getElementById('tb-ava'); if (!el) return;
      var show = A.configured && A.configured() && A.state.acct() && A.state.effective() === 'valid'; el.hidden = !show; if (!show) return;
      var p = load(); J.empty(el);
      if (p.avatar) el.appendChild(J.h('img', { src: p.avatar, alt: '', width: 34, height: 34 }));
      else el.appendChild(document.createTextNode(((p.name || (A.state.acct() || {}).nick || 'J').trim()[0] || 'J').toUpperCase()));
      el.setAttribute('aria-label', 'Meu perfil' + (p.name ? ' · ' + p.name : ''));
    }
  };
  /* estatísticas reais: tudo calculado dos registros deste aparelho; nada é inventado */
  A.stats = {
    collect: function () {
      var saved = J.saved.all(), sensi = saved.filter(function (i) { return i.type === 'sensi'; }), act = {}, since = Date.now() - 30 * DAY;
      J.history.all().concat(saved).forEach(function (r) { if (r.ts && r.ts >= since) { var k = dayKey(r.ts); act[k] = (act[k] || 0) + 1; } });
      var days = Object.keys(act).sort().reverse().slice(0, 30).map(function (k) { return { day: k, n: act[k] }; });
      return { saved: sensi.length, generations: J.stats.all().gen || 0, profiles: saved.length - sensi.length, favorites: saved.filter(function (x) { return x.fav; }).length, joinedAt: J.store.get('app.first', 0) || 0, activity: days };
    },
    push: function (force) {
      if (!A.configured() || !A.state.acct()) return Promise.resolve({ ok: false });
      var s = A.stats.collect(), sig = JSON.stringify(s); if (!force && J.store.get('access.stats.sig', '') === sig) return Promise.resolve({ ok: false, code: 'unchanged' });
      return A.client.pushStats(s).then(function (r) { if (r.ok) J.store.set('access.stats.sig', sig); return r; });
    }
  };
  if (J.bus) { J.bus.on('access:changed', function () { A.profile.paint(); }); J.bus.on('ready', function () { A.profile.paint(); }); }
  document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { A.profile.paint(); }, 0); });
})(typeof window !== 'undefined' ? window : globalThis);
