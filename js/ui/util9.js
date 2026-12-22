/* UTILIDADES 9.0 compartilhadas pelas telas novas: datas, download de arquivo, lista de sensibilidades e seletores. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, D = J.data;

  J.util = {
    clone: function (o) { return JSON.parse(JSON.stringify(o)); },
    sgn: function (n) { return n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '±0'; },
    dateTxt: function (ts) {
      try { var d = new Date(ts); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
    },
    stamp: function () { var d = new Date(); function p(n) { return (n < 10 ? '0' : '') + n; } return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); },
    /* baixa um arquivo; devolve false se o navegador não deixar (ex.: dentro de outra página) */
    download: function (name, blobOrText, type) {
      try {
        if (window.top !== window.self) return false;
        var blob = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], { type: type || 'application/json' });
        var a = h('a', { href: URL.createObjectURL(blob), download: name });
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 600);
        return true;
      } catch (e) { return false; }
    },
    /* sensibilidades do usuário (salvas + histórico), sem repetição */
    recs: function () {
      var seen = {}, out = [];
      J.saved.all().concat(J.history.all()).forEach(function (r) {
        if (r.type !== 'sensi' || !r.data || !r.data.values || seen[r.key]) return;
        seen[r.key] = 1; out.push(r);
      });
      return out;
    },
    nameOf: function (r) { return r.name || r.title; },
    vals: function (v) { var o = {}; D.FIELDS.forEach(function (f) { o[f.k] = J.clamp(Math.round(+v[f.k] || 0), 0, 200); }); return o; },
    valGrid: function (values, cls) {
      var g = h('div', { class: 'rec-v' + (cls ? ' ' + cls : '') });
      D.FIELDS.forEach(function (f) { g.appendChild(h('div', null, h('small', null, f.l), h('b', null, String(values[f.k])))); });
      return g;
    },
    /* <select> com as sensibilidades; onPick recebe o registro */
    recSelect: function (list, key, onPick, label) {
      var sel = h('select', { class: 'sel', 'aria-label': label || 'Sensibilidade', onChange: function (e) { onPick(list.filter(function (r) { return r.key === e.target.value; })[0]); } });
      list.forEach(function (r) { sel.appendChild(h('option', { value: r.key, selected: r.key === key }, J.util.nameOf(r) + ' · ' + J.timeAgo(r.ts))); });
      return sel;
    },
    saveSensi: function (values, title, sub, base, meta) {
      var m = Object.assign({ game: D.GAME, scale: 200, device: '', hz: 0, ram: 0, modeLabel: '', purposeLabel: '', styleLabel: '' }, base && base.data && base.data.meta ? J.util.clone(base.data.meta) : {}, meta || {});
      m.scale = 200;
      var it = { type: 'sensi', key: J.hash(JSON.stringify(values) + title + Date.now()), title: title, sub: sub || '',
        data: { input: base && base.data && base.data.input ? J.util.clone(base.data.input) : null, device: base && base.data && base.data.device ? J.util.clone(base.data.device) : { name: m.device || 'Aparelho' }, values: J.util.vals(values), meta: m } };
      J.saved.add(it); J.history.add(it);
      return it;
    },
    needSensi: function (page, text) {
      page.appendChild(h('div', { class: 'empty' }, h('b', null, 'Nenhuma sensibilidade ainda'), text || 'Gere uma sensibilidade primeiro. Ela aparece aqui automaticamente.',
        h('div', { class: 'mt2' }, U.link('#/sensi', 'Gerar sensibilidade', 'btn sm'))));
    },
    /* estrelas 1–5 clicáveis */
    stars: function (value, onPick) {
      var box = h('div', { class: 'stars', role: 'group', 'aria-label': 'Nota de 1 a 5' });
      for (var i = 1; i <= 5; i++) (function (n) {
        box.appendChild(h('button', { type: 'button', class: 'stb' + (n <= value ? ' on' : ''), 'aria-label': n + ' de 5', 'aria-pressed': n <= value ? 'true' : 'false', onClick: function () { onPick(n); } }, J.icon('star', 's')));
      })(i);
      return box;
    },
    /* campo de texto simples */
    input: function (o) {
      return h('input', { class: 'in', type: o.type || 'text', maxlength: o.max || 60, value: o.value || '', placeholder: o.ph || '', 'aria-label': o.label, onInput: o.onInput, onChange: o.onChange });
    }
  };
})();
