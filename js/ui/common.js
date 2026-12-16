/* PEÇAS DE INTERFACE COMPARTILHADAS — cabeçalhos, botões, controles, bloco de terminal. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui;

  U.head = function (kicker, title, lead) {
    return [
      h('div', { class: 'kicker' }, h('b', null, '■ '), kicker),
      h('h2', { class: 'h-page' }, title),
      lead ? h('p', { class: 'lead' }, lead) : null
    ];
  };
  U.sec = function (n, title, right) {
    return h('div', { class: 'h-sec' }, n ? h('span', { class: 'n' }, n) : null, h('h2', null, title), right || null);
  };
  U.callout = function (kind, icon) {
    var rest = Array.prototype.slice.call(arguments, 2);
    return h('div', { class: 'callout' + (kind ? ' ' + kind : '') }, J.icon(icon || 'info'), h('div', null, rest));
  };

  /* botão: primário (recortado) ou contorno */
  U.btn = function (label, o) {
    o = o || {};
    var cls = (o.kind === 'ghost' ? 'ghost' : 'btn') + (o.sm ? ' sm' : '') + (o.block ? ' block' : '') + (o.cls ? ' ' + o.cls : '');
    var b = h('button', { type: 'button', class: cls, title: o.title, 'aria-label': o.aria || null, onClick: o.onClick },
      o.icon ? J.icon(o.icon, 's') : null, h('span', { class: 't' }, label));
    if (o.disabled) b.disabled = true;
    return b;
  };
  /* botão que copia o texto devolvido por getText() */
  U.copyBtn = function (label, getText, o) {
    o = o || {};
    var b = U.btn(label, Object.assign({ icon: 'copy' }, o, {
      onClick: function () {
        var t = typeof getText === 'function' ? getText() : getText;
        if (!t) { J.toast('Nada para copiar ainda', 'warn'); return; }
        J.copy(t, o.msg || 'Copiado').then(function (ok) { if (ok) J.flash(b); });
      }
    }));
    return b;
  };
  U.seg = function (opts, value, pick, wrap) {
    var el = h('div', { class: 'seg' + (wrap ? ' wrap' : ''), role: 'group' });
    opts.forEach(function (o) {
      var on = String(o.v) === String(value);
      el.appendChild(h('button', { type: 'button', class: on ? 'on' : '', 'aria-pressed': on ? 'true' : 'false', onClick: function () { pick(o.v); } }, o.l));
    });
    return el;
  };
  U.switchRow = function (label, desc, on, change) {
    var sw = h('button', { type: 'button', class: 'sw', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label,
      onClick: function () { var v = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', v ? 'true' : 'false'); change(v); } });
    return h('div', { class: 'row swrow' }, h('div', { class: 'grow' }, h('b', null, label), desc ? h('p', { class: 'note' }, desc) : null), sw);
  };
  /* controle deslizante com rótulo e valor; devolve {el,set,get} */
  U.range = function (o) {
    var val = h('b', { class: 'mono rv' }), inp = h('input', { class: 'rng', type: 'range', min: o.min, max: o.max, step: o.step || 1, value: o.value, 'aria-label': o.label });
    function show() { val.textContent = o.fmt ? o.fmt(+inp.value) : inp.value; }
    var paint = J.bindRange(inp, function (v) { show(); if (o.onInput) o.onInput(v); });
    show();
    var el = h('div', { class: 'rangef' }, h('div', { class: 'row between' }, h('label', { class: 'lbl' }, o.label), val), inp);
    return { el: el, input: inp, get: function () { return +inp.value; }, set: function (v) { inp.value = v; paint(); show(); } };
  };
  /* estrela de favorito: getItem() devolve {type,key,title,sub,data} */
  U.star = function (getItem) {
    var b = h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Salvar nos favoritos', title: 'Salvar nos favoritos' }, J.icon('star'));
    function paint() {
      var it = getItem(), on = it && J.saved.has(it.type, it.key || J.hash(JSON.stringify(it.data)));
      b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Remover dos favoritos' : 'Salvar nos favoritos');
    }
    b.addEventListener('click', function () {
      var it = getItem(); if (!it) return;
      var now = J.saved.toggle(it);
      J.toast(now ? 'Salvo em Meus salvos' : 'Removido dos salvos', now ? 'ok' : '');
      J.vibe(10); paint();
    });
    paint();
    return { el: b, paint: paint };
  };

  /* ---------------- bloco de terminal ---------------- */
  function tokens(line) {
    if (/^\s*#/.test(line)) return [['c', line]];
    var out = [], re = /('[^']*'|"[^"]*")|(\badb shell\b|\badb devices\b)|(^|[\s;|(])(settings|cmd|am|pm|wm|dumpsys|getprop|grep|sed|sh|echo|mv|rm|head|if|then|else|fi)(?=\s|$)|(-?\b\d+(?:\.\d+)?\b)|(\b(?:global|system|secure|performance|standard|battery)\b)/g, last = 0, m;
    while ((m = re.exec(line))) {
      if (m.index > last) out.push(['', line.slice(last, m.index)]);
      if (m[1]) out.push(['s', m[1]]);
      else if (m[2]) out.push(['a', m[2]]);
      else if (m[4]) { if (m[3]) out.push(['', m[3]]); out.push(['k', m[4]]); }
      else if (m[5]) out.push(['n', m[5]]);
      else if (m[6]) out.push(['v', m[6]]);
      last = m.index + m[0].length;
    }
    if (last < line.length) out.push(['', line.slice(last)]);
    return out;
  }
  U.term = function (o) {
    o = o || {};
    var label = h('span', { class: 'term-l' }), body = h('div', { class: 'term-b', tabindex: '0', role: 'region', 'aria-label': 'Código do comando' });
    var el = h('div', { class: 'term' },
      h('div', { class: 'term-h' }, h('i'), h('i'), h('i'), label),
      body);
    function set(lines, lbl) {
      label.textContent = lbl || o.label || 'shell';
      J.empty(body);
      lines.forEach(function (ln, i) {
        var row = h('div', { class: 'tl' }, h('span', { class: 'tn', 'aria-hidden': 'true' }, String(i + 1)));
        var code = h('span', { class: 'tc' });
        tokens(ln).forEach(function (t) { code.appendChild(t[0] ? h('span', { class: 't-' + t[0] }, t[1]) : document.createTextNode(t[1])); });
        if (!ln) code.appendChild(document.createTextNode(' '));
        row.appendChild(code); body.appendChild(row);
      });
    }
    set(o.lines || [], o.label);
    return { el: el, set: set };
  };

  /* pequena lista chave/valor */
  U.kv = function (rows) {
    var el = h('dl', { class: 'kv' });
    rows.forEach(function (r) { if (!r) return; el.appendChild(h('dt', null, r[0])); el.appendChild(h('dd', null, r[1])); });
    return el;
  };
  /* "abre/fecha" simples */
  U.fold = function (title, content, open) {
    var d = h('details', { class: 'fold' }); if (open) d.open = true;
    d.appendChild(h('summary', null, h('span', null, title), J.icon('chevron', 's')));
    d.appendChild(h('div', { class: 'fold-b' }, content));
    return d;
  };
  U.link = function (href, label, cls) { return h('a', { class: cls || 'ghost sm', href: href }, label); };
})();
