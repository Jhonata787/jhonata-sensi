/* REGEDIT — identificação do aparelho, 10 cartões, páginas por categoria, perfis, reset total e guia de autorização.
 * O app GERA e COPIA comandos. Quem executa é o usuário (ADB, Brevent/Shizuku ou terminal com permissão shell).
 * Nada é dado como "aplicado" só porque foi copiado.
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, R = J.reg;
  var UI = (J.regUI = {});
  var TAG = { settings: 'settings', cmd: 'cmd', am: 'am', pm: 'pm', wm: 'wm', leitura: 'leitura' };
  var COPIED = 'Copiado. Agora cole no ADB ou no Brevent: o app não executa nada sozinho.';

  function getParams(id) { return J.store.get('regedit.params', {})[id] || {}; }
  function putParams(id, p) { var all = J.store.get('regedit.params', {}); all[id] = p; J.store.set('regedit.params', all); }
  function confirmed() { var st = E.lastState(), ok = J.store.get('regedit.ok', null); return !!(st && ok && ok.id === st.id); }
  function setConfirmed(st) { J.store.set('regedit.ok', { id: st.id, ts: Date.now() }); }
  function readLines(plans) {
    var out = [], seen = {};
    plans.forEach(function (p) { if (p.ok) p.settings.forEach(function (s) { var c = 'settings get ' + s[0] + ' ' + s[1]; if (!seen[c]) { seen[c] = 1; out.push(c); } }); });
    return out;
  }

  /* ------------------------------------------------------------ parâmetros */
  function pkgControl(q, cur, set) {
    var known = R.FF.map(function (f) { return f.id; }), custom = known.indexOf(cur) < 0;
    var wrap = h('div', { class: 'stack tight' });
    var opts = R.FF.map(function (f) { return { v: f.id, l: f.n }; }).concat([{ v: '__other', l: 'Outro app' }]);
    wrap.appendChild(U.chipRow(opts, custom ? '__other' : cur, function (v) { set(q.k, v === '__other' ? '' : v); }));
    if (custom) {
      wrap.appendChild(h('input', { class: 'in', type: 'text', placeholder: 'com.exemplo.app', value: cur || '', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Pacote do app',
        onChange: function (e) {
          var v = e.target.value.trim();
          if (v && !R.validPkg(v)) { J.toast('Pacote inválido ou do sistema. Por segurança o app não aceita.', 'warn', 3400); return; }
          set(q.k, v);
        } }));
    }
    return wrap;
  }
  function appsControl(q, params, set) {
    var sel = params.apps || [], list = R.APPS.slice();
    sel.forEach(function (id) { if (!list.some(function (a) { return a.id === id; })) list.push({ id: id, n: id }); });
    var wrap = h('div', { class: 'stack tight' }), grid = h('div', { class: 'apps' });
    list.forEach(function (a) {
      var on = sel.indexOf(a.id) > -1;
      grid.appendChild(h('label', { class: 'appk' + (on ? ' on' : '') },
        h('input', { type: 'checkbox', checked: on, 'aria-label': a.n, onChange: function (e) {
          var s = (params.apps || []).slice(), i = s.indexOf(a.id);
          if (e.target.checked && i < 0) s.push(a.id); if (!e.target.checked && i > -1) s.splice(i, 1);
          set('apps', s);
        } }), h('span', null, h('b', null, a.n), h('small', null, a.id))));
    });
    wrap.appendChild(grid);
    var inp = h('input', { class: 'in', type: 'text', placeholder: 'Outro app: com.exemplo.app', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Outro pacote' });
    wrap.appendChild(h('div', { class: 'row' }, h('div', { class: 'grow' }, inp), U.btn('Adicionar', { kind: 'ghost', sm: true, icon: 'plus', onClick: function () {
      var v = inp.value.trim(); if (!v) return;
      if (!R.validPkg(v)) { J.toast('Pacote inválido ou do sistema. Por segurança o app não aceita.', 'warn', 3400); return; }
      var s = (params.apps || []).slice(); if (s.indexOf(v) < 0) s.push(v); set('apps', s);
    } })));
    wrap.appendChild(h('p', { class: 'note dim' }, 'Apps do sistema e do fabricante ficam bloqueados nesta lista, por segurança.'));
    return wrap;
  }
  UI.paramControls = function (item, params, ctx, onChange) {
    var box = h('div', { class: 'stack tight pc' });
    function set(k, v) { params[k] = v; onChange(); draw(); }
    function draw() {
      J.empty(box);
      (item.params || []).forEach(function (q) {
        var cur = params[q.k], node, hint = q.help;
        if (q.type === 'chips') node = U.chipRow(q.opts.map(function (o) { return { v: o[0], l: o[1] }; }), cur, function (v) { set(q.k, v); });
        else if (q.type === 'hz') {
          node = U.chipRow(ctx.hzOpts.map(function (n) { return { v: n, l: n + ' Hz' }; }), +cur || ctx.hz, function (v) { set(q.k, +v); });
          hint = ctx.hz > 60 ? 'O maior valor é o máximo real da sua tela (' + ctx.hz + ' Hz). Não existe taxa acima disso.' : 'Sua tela é de 60 Hz: não existe taxa maior para forçar.';
        } else if (q.type === 'number') {
          node = h('input', { class: 'in', type: 'number', inputmode: 'numeric', value: cur || '', 'aria-label': q.label, onChange: function (e) { set(q.k, Math.round(+e.target.value) || 0); } });
        } else if (q.type === 'pkg') node = pkgControl(q, cur, set);
        else if (q.type === 'apps') node = appsControl(q, params, set);
        if (node) box.appendChild(U.field(q.label, node, hint));
      });
    }
    draw();
    return box;
  };

  /* ------------------------------------------------------- bloco ATIVAR/DESATIVAR */
  UI.runner = function (o) {
    var dir = 'apply', view = 'code';
    var root = h('div', { class: 'runner' });
    var bOn = h('button', { type: 'button', class: 'rb on', onClick: function () { dir = 'apply'; paint(); } }, h('b', null, o.readonly ? 'LER VALORES' : 'ATIVAR'), h('small', null, o.readonly ? 'só leitura' : 'aplicar'));
    var bOff = h('button', { type: 'button', class: 'rb', onClick: function () { dir = 'undo'; paint(); } }, h('b', null, 'DESATIVAR'), h('small', null, 'desfazer'));
    root.appendChild(h('div', { class: 'rb-row' + (o.readonly ? ' one' : '') }, bOn, o.readonly ? null : bOff));
    var term = U.term({ lines: [], label: '' });
    var expl = h('p', { class: 'note' }), notes = h('ul', { class: 'bul rnotes' });
    root.appendChild(term.el); root.appendChild(expl); root.appendChild(notes);
    var copyBtns = {};
    function cb(label, mode, icon) {
      var b = U.btn(label, { icon: icon || 'copy', onClick: function () { doCopy(mode, b); } }); copyBtns[mode] = b; return b;
    }
    root.appendChild(h('div', { class: 'copy-grid' }, cb('Copiar código', 'code'), cb('Copiar para Brevent', 'brevent'), cb('Copiar ADB (PC)', 'adb'), cb('Copiar linha única', 'one')));
    var more = h('div', { class: 'row wrap' },
      U.btn('ADB (PC) em linha única', { kind: 'ghost', sm: true, icon: 'copy', onClick: function () { doCopy('adb1', null); } }),
      o.readonly ? null : U.btn('Copiar leitura (conferir)', { kind: 'ghost', sm: true, icon: 'search', onClick: function () {
        var lines = readLines(o.plans(false));
        if (!lines.length) { J.toast('Este item não tem uma chave para conferir.', 'warn'); return; }
        J.copy(lines.join('\n'), 'Comandos de leitura copiados. Cole e compare com o esperado.');
      } }));
    root.appendChild(more);
    function saveItem() {
      var c = current(); if (!hasCmd(c.units)) return null;
      var dl = dir === 'apply' ? (o.readonly ? 'LEITURA' : 'ATIVAR') : 'DESATIVAR', txt = R.text(c.units, 'code', o.title, dl), st0 = E.lastState();
      return { type: o.saveType || 'brevent', key: J.hash(txt), title: o.title + ' · ' + dl, sub: (st0 ? st0.name : ''), data: { units: c.units, title: o.title, dl: dl } };
    }
    var star = U.star(saveItem);
    more.appendChild(h('span', { class: 'grow' })); more.appendChild(star.el);
    root.appendChild(h('p', { class: 'note dim' }, J.icon('shield', 's'), ' Precisa de permissão shell (ADB, Brevent ou Shizuku). ', h('a', { class: 'lnk', href: '#/regedit-adb' }, 'Como autorizar')));
    if (o.markKey) {
      var sw = U.switchRow('Marquei como aplicado', 'Lembrete seu. O app não consegue conferir se o comando foi executado.', !!R.marks()[o.markKey], function (v) { R.setMark(o.markKey, o.markParams ? o.markParams() : {}, v); });
      root.appendChild(sw);
    }

    function current() {
      var plans = o.plans(dir === 'undo'), ok = plans.filter(function (p) { return p.ok; }), bad = plans.filter(function (p) { return !p.ok; });
      return { plans: ok, bad: bad, units: R.units(ok, dir) };
    }
    function hasCmd(units) { return units.some(function (u) { return u.c; }); }
    function doCopy(mode, btn) {
      var c = current();
      if (!hasCmd(c.units)) { J.toast('Não há comando para copiar neste modo.', 'warn'); return; }
      view = mode; paint();
      J.copy(R.text(c.units, mode, o.title, dir === 'apply' ? (o.readonly ? 'LEITURA' : 'ATIVAR') : 'DESATIVAR'), COPIED).then(function (ok) { if (ok && btn) J.flash(btn); });
    }
    function paint() {
      bOn.classList.toggle('on', dir === 'apply'); bOff.classList.toggle('on', dir === 'undo');
      var c = current(), cmds = hasCmd(c.units), lines;
      if (cmds) lines = R.format(c.units, view, o.title, dir === 'apply' ? (o.readonly ? 'LEITURA' : 'ATIVAR') : 'DESATIVAR');
      else if (!c.plans.length && c.bad.length) lines = ['# Indisponível: ' + c.bad[0].reason];
      else if (dir === 'undo') {
        var why = c.plans.map(function (p) { return p.oneShotNote || (p.noUndo ? 'Somente leitura: não há o que desfazer.' : ''); }).filter(Boolean);
        lines = ['# ' + (why[0] || 'Nada a desfazer neste item.')];
      } else lines = ['# Marque as opções acima para gerar o comando.'];
      term.set(lines, cmds ? R.termLabel(view, o.tag) : 'sem comando');
      Object.keys(copyBtns).forEach(function (k) { copyBtns[k].disabled = !cmds; });
      if (typeof star !== 'undefined') star.paint();
      expl.textContent = dir === 'apply' ? (o.explainApply || '') : (o.explainUndo || 'Restaura o valor que estava guardado no backup do celular. Sem backup, nada é alterado e o terminal avisa.');
      J.empty(notes);
      var all = [];
      c.plans.forEach(function (p) { (p.notes || []).forEach(function (n) { all.push(n); }); });
      c.bad.forEach(function (p) { if (c.plans.length) all.push('Pulado: ' + p.item.name + ' — ' + p.reason); });
      all.forEach(function (n) { notes.appendChild(h('li', null, n)); });
      notes.classList.toggle('hide', !all.length);
    }
    paint();
    return { el: root, refresh: paint };
  };

  /* ------------------------------------------------------------ cartão de item */
  UI.itemCard = function (item, ctx, opts) {
    opts = opts || {};
    var params = Object.assign(R.defaults(item, ctx), getParams(item.id));
    (item.params || []).forEach(function (q) { if (q.type === 'hz' && (!params[q.k] || params[q.k] > ctx.hz)) params[q.k] = ctx.hz; });
    var sup = R.support(item, ctx);
    var card = h('article', { class: 'rc brk' + (sup.ok ? '' : ' off'), id: 'item-' + item.id });
    var rk = R.RISK[R.riskOf(item, params)] || R.RISK.limited;
    card.appendChild(h('header', { class: 'rc-h' }, h('span', { class: 'rc-tag' }, TAG[item.tag] || item.tag), h('h3', { class: 'rc-t' }, opts.title || item.name)));
    card.appendChild(h('div', { class: 'dp-specs' },
      h('span', { class: 'badge ' + rk[1] }, rk[0]),
      item.verified === 'doc' ? h('span', { class: 'badge ok' }, 'Documentação oficial') : h('span', { class: 'badge lim' }, 'Padrão do Android'),
      item.readonly ? h('span', { class: 'badge' }, 'Só lê') : null,
      sup.limited ? h('span', { class: 'badge warn' }, 'Android não informado') : null,
      ctx.android ? h('span', { class: 'badge' }, 'Android ' + Math.max(item.min || 8, R.MIN_ANDROID) + '+') : null));
    card.appendChild(h('p', { class: 'rc-d' }, item.desc));
    card.appendChild(h('p', { class: 'rc-do' }, item.does));
    if (item.honest) card.appendChild(U.callout('warn', 'info', item.honest));
    if (!sup.ok) {
      card.appendChild(U.callout('red', 'warn', h('b', null, 'Não suportado neste aparelho. '), sup.reason));
      if (item.manual) card.appendChild(U.fold('Pelo menu do sistema', h('p', { class: 'note' }, item.manual)));
      return card;
    }
    if (item.manual) card.appendChild(U.fold('Sem comando: pelo menu do sistema', h('p', { class: 'note' }, item.manual)));
    var run = UI.runner({
      title: item.name, tag: TAG[item.tag] || item.tag, readonly: item.readonly, markKey: item.readonly ? null : item.id, markParams: function () { return params; },
      explainApply: item.does + (item.oneShot ? ' É uma ação pontual.' : ''),
      explainUndo: item.noUndo ? 'Só leitura: nada a desfazer.' : (item.oneShot ? 'Ação pontual: não há o que desfazer. Abra os apps normalmente para voltar a usá-los.' : null),
      plans: function (undo) { return [R.build(item, params, ctx, undo ? { undo: true } : null)]; }
    });
    if ((item.params || []).length) card.appendChild(UI.paramControls(item, params, ctx, function () { putParams(item.id, params); run.refresh(); }));
    card.appendChild(run.el);
    return card;
  };

  /* ------------------------------------------------------------------- perfil */
  UI.profileBlock = function (o) {
    var key = 'regedit.prof.' + o.id, state = J.store.get(key, { entries: {} }), ctx = o.ctx;
    var rows = o.entries.map(function (en, i) {
      var k = en.id + ':' + i, s = (state.entries || {})[k] || {}, item = R.items[en.id], sup = R.support(item, ctx);
      var p = Object.assign(R.defaults(item, ctx), en.p || {}, s.p || {});
      (item.params || []).forEach(function (q) { if (q.type === 'hz' && (!p[q.k] || p[q.k] > ctx.hz)) p[q.k] = ctx.hz; });
      return { k: k, en: en, item: item, sup: sup, on: sup.ok && (s.on == null ? !!en.on : !!s.on), params: p };
    });
    function save() { var st = { entries: {} }; rows.forEach(function (r) { st.entries[r.k] = { on: r.on, p: r.params }; }); J.store.set(key, st); }
    var host = h('div', { class: 'stack' }), list = h('div', { class: 'stack tight' });
    var run;
    rows.forEach(function (r) {
      var sw = h('button', { type: 'button', class: 'sw', role: 'switch', 'aria-checked': r.on ? 'true' : 'false', 'aria-label': r.item.name, disabled: !r.sup.ok,
        onClick: function () { r.on = !r.on; sw.setAttribute('aria-checked', r.on ? 'true' : 'false'); save(); run.refresh(); } });
      var rk = R.RISK[R.riskOf(r.item, r.params)] || R.RISK.limited;
      var row = h('div', { class: 'erow' + (r.sup.ok ? '' : ' off') },
        h('div', { class: 'row' },
          h('div', { class: 'grow' }, h('b', null, r.item.name), h('small', null, r.en.why || r.item.short),
            h('div', { class: 'dp-specs mt1' }, h('span', { class: 'badge ' + rk[1] }, rk[0]), r.item.verified === 'doc' ? h('span', { class: 'badge ok' }, 'Doc. oficial') : h('span', { class: 'badge lim' }, 'Padrão Android'))),
          sw));
      if (!r.sup.ok) row.appendChild(h('p', { class: 'note warn-t' }, J.icon('warn', 's'), ' Não suportado: ' + r.sup.reason));
      else if ((r.item.params || []).length) row.appendChild(U.fold('Opções deste item', UI.paramControls(r.item, r.params, ctx, function () { save(); run.refresh(); })));
      list.appendChild(row);
    });
    host.appendChild(list);
    run = UI.runner({
      title: o.title, tag: 'perfil', markKey: 'prof:' + o.id, markParams: function () { return {}; },
      explainApply: 'Aplica, na ordem, só os itens ligados acima. Antes de cada mudança, o valor original é guardado no backup do celular.',
      explainUndo: 'Restaura os itens ligados acima a partir do backup do celular. Sem backup, nada é alterado e o terminal avisa. Ações pontuais não são desfeitas.',
      plans: function (undo) { return rows.filter(function (r) { return r.on && r.sup.ok; }).map(function (r) { return R.build(r.item, r.params, ctx, undo ? { undo: true } : null); }); }
    });
    host.appendChild(run.el);
    return host;
  };

  /* --------------------------------------------------------- identificação */
  function checklist(st) {
    var det = st && st.det, rows = [
      ['Marca e modelo', st && st.id && st.source !== 'generic' ? ((st.brand ? st.brand + ' ' : '') + st.name) : null, true],
      ['Versão do Android', st && st.android ? 'Android ' + st.android : null, true],
      ['Processador', st ? (st.cpu || st.cpuFamily || (det && det.gpuSoc ? 'pista pela GPU: ' + det.gpuSoc : '')) || null : null, false],
      ['Memória RAM', st && st.ram ? st.ram + ' GB' : null, false],
      ['GPU', st && st.gpu ? st.gpu : null, false],
      ['Resolução da tela', st && st.resLabel ? st.resLabel : null, false],
      ['Taxa de atualização', st ? st.hz + ' Hz' + (st.maxHz && st.maxHz !== st.hz ? ' (máx. ' + st.maxHz + ' Hz)' : '') : null, true],
      ['Informações de desempenho', det && det.at ? 'medido: ' + (det.hz ? det.hz + ' Hz' : 'Hz n/d') + ' · ' + (det.cores || '?') + ' núcleos · ~' + (det.memory || '?') + ' GB (aprox.)' : null, false]
    ];
    var ul = h('ul', { class: 'chkl' });
    rows.forEach(function (r) {
      ul.appendChild(h('li', { class: r[1] ? 'ok' : (r[2] ? 'must' : '') }, J.icon(r[1] ? 'check' : 'warn', 's'), h('span', { class: 'cl' }, r[0]), h('span', { class: 'cv' }, r[1] || (r[2] ? 'não informado' : 'não informado (opcional)'))));
    });
    return ul;
  }
  function modeBanner(st) {
    var ctx = R.ctx(st), m = R.mode(ctx);
    if (m === 'ios') return U.callout('red', 'warn', h('b', null, 'iPhone: o Regedit não se aplica. '), 'Brevent e ADB são do Android. Use o gerador de sensibilidade e o botão de tiro.');
    if (m === 'restricted') return U.callout('warn', 'warn', h('b', null, 'Modo restrito. '), 'Sem a versão do Android, o app libera só comandos confirmados na documentação oficial e compatíveis com qualquer versão. Informe o Android para liberar o restante.');
    return U.callout('', 'check', h('b', null, 'Identificação completa para o Regedit. '), 'Os comandos serão filtrados pela sua versão do Android (' + st.android + ') e pela sua tela (' + st.hz + ' Hz).');
  }

  function gate(page, onDone) {
    J.append(page, U.head('Regedit · identificação', ['Qual é o seu ', h('em', null, 'aparelho?')],
      'Os comandos mudam de aparelho para aparelho e de versão para versão do Android. Antes de mostrar qualquer código, preciso saber qual é o seu.'));
    page.appendChild(U.callout('', 'info', 'Dá para ', h('b', null, 'detectar automaticamente'), ' o que o navegador informa (modelo, tela, GPU, Hz medido). O que ele não informa você completa à mão. Nada é inventado.'));
    var info = h('div', { class: 'mt2' }), mode = h('div', { class: 'mt2' }), go = h('div', { class: 'mt3' });
    var cur = E.lastState();
    page.appendChild(U.sec('01', 'Aparelho'));
    var host = h('div'); page.appendChild(host);
    function paintInfo(st) {
      J.empty(info); J.empty(mode); J.empty(go);
      info.appendChild(U.sec('02', 'O que o app já sabe'));
      info.appendChild(checklist(st));
      if (!st) { go.appendChild(U.btn('Escolha o aparelho acima', { block: true, disabled: true })); return; }
      mode.appendChild(modeBanner(st));
      if (R.ctx(st).ios) return;
      go.appendChild(U.btn('Usar este aparelho no Regedit', { icon: 'check', block: true, onClick: function () { setConfirmed(st); onDone(); } }));
      go.appendChild(h('p', { class: 'note dim mt1 center-t' }, 'Você pode trocar de aparelho depois, na barra do topo do Regedit.'));
    }
    page.appendChild(info); page.appendChild(mode); page.appendChild(go);
    var pk = U.devicePicker(host, { extended: true, value: cur, onChange: function (s) { cur = s; paintInfo(s); } });
    paintInfo(cur);
  }

  /* ------------------------------------------------------------------- páginas */
  UI.confirmed = confirmed; UI.gate = gate; UI.hzExplainer = function () { return hzExplainer(); };
  function needDevice(page) {
    if (confirmed()) return false;
    J.router.go('regedit', true);
    return true;
  }
  function devBar(page) {
    var wrap = h('div', { class: 'mt2' });
    page.appendChild(wrap);
    U.deviceBar(wrap, { extended: true, onChange: function () { var st = E.lastState(); if (st) setConfirmed(st); J.router.render(); } });
  }
  function ctxNow() { return R.ctx(E.lastState()); }

  var CARD_ROUTE = { fluidez: 'regedit-cat?c=fluidez', ffperf: 'regedit-cat?c=ffperf', mira: 'regedit-cat?c=mira', toque: 'regedit-cat?c=toque', sistema: 'regedit-cat?c=sistema',
    animacoes: 'regedit-cat?c=animacoes', segundo: 'regedit-cat?c=segundo', 'perfil-rank': 'regedit-perfil?p=rank', 'perfil-x1': 'regedit-perfil?p=x1', reset: 'regedit-reset' };

  J.router.add('regedit', {
    title: 'Regedit', parent: 'menu', tab: 'menu',
    render: function (page) {
      if (!confirmed()) { gate(page, function () { J.router.go('regedit', true); }); return; }
      var ctx = ctxNow(), st = E.lastState();
      J.append(page, U.head('Regedit', ['Comandos para o ', h('em', null, ctx.name)],
        'Escolha o que ajustar. Cada cartão abre a própria página, com ATIVAR, DESATIVAR e o código pronto para copiar.'));
      devBar(page);
      page.appendChild(h('div', { class: 'mt2' }, modeBanner(st)));
      page.appendChild(h('div', { class: 'mt1' }, U.callout('warn', 'shield', h('b', null, 'O app copia, não executa. '), 'Quem aplica é você, no ADB ou no Brevent. "Copiado" não significa "aplicado". ', h('a', { class: 'lnk', href: '#/regedit-adb' }, 'Como autorizar'))));
      if (R.ctx(st).ios) return;
      page.appendChild(U.sec('01', 'Categorias'));
      var marks = R.marks(), grid = h('div', { class: 'rgrid' });
      R.CATS.forEach(function (c, i) {
        var n = 0;
        Object.keys(R.items).forEach(function (id) { if (R.items[id].cat === c.id && marks[id]) n++; });
        if (c.profile && marks['prof:' + c.profile]) n++;
        grid.appendChild(h('a', { class: 'rcard', href: '#/' + CARD_ROUTE[c.id] },
          h('span', { class: 'rcn' }, String(i + 1).padStart(2, '0')), h('span', { class: 'rci' }, J.icon(c.icon)),
          h('b', null, c.n), h('small', null, c.d),
          n ? h('span', { class: 'badge ok rcb' }, n + ' marcado' + (n > 1 ? 's' : '')) : null));
      });
      page.appendChild(grid);
      page.appendChild(U.sec('02', 'Notas para a sua marca'));
      var nb = h('ul', { class: 'bul' }); R.brandNotes(ctx).forEach(function (t) { nb.appendChild(h('li', null, t)); }); page.appendChild(nb);
    }
  });

  /* ---- páginas de categoria ---- */
  function hzExplainer() {
    var box = h('div', { class: 'stack tight' });
    R.HZ_FPS.forEach(function (r) { box.appendChild(h('div', null, h('b', null, r[0] + ': '), h('span', { class: 'note' }, r[1]))); });
    return U.fold('Hz não é FPS: entenda a diferença', box);
  }
  function profileEntriesOf(pid, ctx) { return R.profiles[pid].entries(ctx); }

  J.router.add('regedit-cat', {
    title: 'Regedit', parent: 'regedit', tab: 'menu',
    render: function (page, rc) {
      if (needDevice(page)) return;
      var id = rc.query.c, cat = R.CATS.filter(function (c) { return c.id === id; })[0];
      if (!cat) { J.router.go('regedit', true); return; }
      var ctx = ctxNow();
      document.getElementById('page-title').textContent = cat.n;
      J.append(page, U.head('Regedit · ' + String(R.CATS.indexOf(cat) + 1).padStart(2, '0'), cat.n, cat.d));
      devBar(page);
      if (ctx.ios) { page.appendChild(h('div', { class: 'mt2' }, modeBanner(E.lastState()))); return; }

      if (id === 'ffperf') {
        page.appendChild(U.callout('warn', 'info', 'Estes perfis ajustam o ', h('b', null, 'aparelho'), ' para jogar. Eles não mudam a mira nem a sensibilidade do Free Fire: para isso use o gerador de sensibilidade.'));
        page.appendChild(U.sec('01', 'Escolha um perfil'));
        R.PROFILE_ORDER.forEach(function (pid) {
          var pf = R.profiles[pid];
          page.appendChild(h('a', { class: 'item mt1', href: '#/regedit-perfil?p=' + pid },
            h('span', { class: 'ii' }, J.icon(pf.icon)), h('span', null, h('b', null, pf.name), h('small', null, pf.resumo)), J.icon('chevron', 's')));
        });
        return;
      }

      if (id === 'fluidez') {
        page.appendChild(U.sec('01', 'Forçar máxima taxa de atualização'));
        page.appendChild(h('div', { class: 'hzbox' }, h('span', { class: 'hzn' }, String(ctx.hz)), h('span', { class: 'hzu' }, 'Hz'), h('span', { class: 'note' }, 'é o máximo real da tela do ' + ctx.name + ' (de acordo com a ficha escolhida).')));
        page.appendChild(h('div', { class: 'mt1' }, hzExplainer()));
        page.appendChild(h('div', { class: 'mt2' }, UI.itemCard(R.items['hz-max'], ctx, { title: 'Forçar máxima taxa de atualização' })));
        page.appendChild(h('div', { class: 'mt2' }, UI.itemCard(R.items['hz-read'], ctx)));
      }
      if (id === 'fluidez' || id === 'mira') {
        var pid = id === 'fluidez' ? 'fluidez' : 'mira', pf = R.profiles[pid];
        page.appendChild(U.sec(id === 'fluidez' ? '02' : '01', 'Pacote: ' + pf.name));
        page.appendChild(h('p', { class: 'note mb1' }, pf.resumo));
        page.appendChild(UI.profileBlock({ id: pid, title: pf.name, entries: profileEntriesOf(pid, ctx), ctx: ctx }));
      }
      if (id === 'mira') {
        page.appendChild(U.sec('02', 'DPI e resolução'));
        var ppi = '';
        var mm = /(\d{3,4})\s*[×x]\s*(\d{3,4})/.exec(ctx.resLabel || '');
        if (mm && ctx.inch) ppi = Math.round(Math.sqrt(mm[1] * mm[1] + mm[2] * mm[2]) / ctx.inch);
        page.appendChild(h('div', { class: 'panel' }, U.kv([
          ['Resolução', ctx.resLabel || 'não informada'], ['Tela', ctx.inch ? String(ctx.inch).replace('.', ',') + '"' : '?'],
          ['Densidade física', ppi ? '≈ ' + ppi + ' pixels por polegada (cálculo: diagonal em pixels ÷ polegadas)' : 'informe a resolução na ficha para calcular']
        ]), h('p', { class: 'note mt1' }, 'O DPI do Android é escolhido pelo fabricante e quase nunca é igual a esse número. Leia o seu com o item abaixo antes de mexer em qualquer coisa. Se mexer, fique perto do nativo (±5% já é perceptível).')));
        page.appendChild(h('div', { class: 'mt2' }, UI.itemCard(R.items['dpi-read'], ctx)));
        page.appendChild(h('div', { class: 'mt2' }, UI.itemCard(R.items['dpi-set'], ctx)));
        page.appendChild(U.sec('03', 'Sensibilidade e mira'));
        page.appendChild(U.callout('', 'crosshair', 'A precisão da mira vem de ', h('b', null, 'sensibilidade, treino e botão de tiro'), ', não de comando. Use as ferramentas do app para o seu ', h('b', null, ctx.name), ':'));
        page.appendChild(h('div', { class: 'row wrap mt1' }, U.link('#/sensi?modo=ranked', 'Sensibilidade'), U.link('#/hud', 'Botão de tiro'), U.link('#/fullred', 'Full Vermelho')));
        page.appendChild(U.sec('04', 'Tela'));
        page.appendChild(h('ul', { class: 'bul' },
          h('li', null, 'Mantenha a taxa de atualização ', h('b', null, 'fixa'), ' em ' + ctx.hz + ' Hz enquanto joga, para o movimento da mira ser sempre igual.'),
          h('li', null, 'Limpe a tela e tire película que atrapalhe o deslize do dedo.'),
          h('li', null, 'Se o aparelho esquentar, a taxa e o desempenho caem sozinhos: uma taxa menor e estável mira melhor que uma alta que oscila.')));
        return;
      }
      if (id === 'fluidez') return;

      var items = Object.keys(R.items).map(function (k) { return R.items[k]; }).filter(function (it) { return it.cat === id; });
      page.appendChild(U.sec('01', cat.n));
      items.forEach(function (it, i) { page.appendChild(h('div', { class: i ? 'mt2' : '' }, UI.itemCard(it, ctx))); });
    }
  });

  /* ---- perfil ---- */
  J.router.add('regedit-perfil', {
    title: 'Perfil', parent: 'regedit', tab: 'menu',
    render: function (page, rc) {
      if (needDevice(page)) return;
      var pid = rc.query.p, pf = R.profiles[pid];
      if (!pf) { J.router.go('regedit', true); return; }
      var ctx = ctxNow();
      document.getElementById('page-title').textContent = pf.name;
      J.append(page, U.head('Regedit · ' + pf.kicker, ['Perfil ', h('em', null, pf.name)], pf.resumo));
      devBar(page);
      if (ctx.ios) { page.appendChild(h('div', { class: 'mt2' }, modeBanner(E.lastState()))); return; }
      var w = pf.warn ? pf.warn(ctx) : '';
      if (w) page.appendChild(h('div', { class: 'mt2' }, U.callout('red', 'warn', w)));
      page.appendChild(h('div', { class: 'mt2' }, U.callout('', 'chip', 'Perfil montado para o seu ', h('b', null, ctx.name), ' (nível ' + ctx.tier + ' de 5, ' + ctx.hz + ' Hz' + (ctx.android ? ', Android ' + ctx.android : '') + '). Ligue ou desligue cada item.')));
      page.appendChild(U.sec('01', 'Itens do perfil'));
      page.appendChild(UI.profileBlock({ id: pid, title: 'Perfil ' + pf.name, entries: pf.entries(ctx), ctx: ctx }));
      page.appendChild(U.sec('02', 'Hz não é FPS'));
      page.appendChild(hzExplainer());
      page.appendChild(h('p', { class: 'note dim mt2' }, 'Este perfil não promete mais FPS nem mira mais precisa. Ele só ajusta o aparelho; o resultado depende do jogo, do calor e do seu aparelho.'));
    }
  });

  /* ---- reset total ---- */
  J.router.add('regedit-reset', {
    title: 'Reset total', parent: 'regedit', tab: 'menu',
    render: function (page) {
      if (needDevice(page)) return;
      var ctx = ctxNow();
      J.append(page, U.head('Regedit · 10', ['Reset ', h('em', null, 'total')], 'Volta ao que era antes: restaura somente o que o Jhônata Sensi alterou, usando o backup que o próprio comando gravou no celular.'));
      devBar(page);
      if (ctx.ios) { page.appendChild(h('div', { class: 'mt2' }, modeBanner(E.lastState()))); return; }
      page.appendChild(U.sec('01', 'Como funciona'));
      page.appendChild(h('ul', { class: 'bul' },
        h('li', null, 'Cada ATIVAR guarda o valor original em ', h('b', null, R.BACKUP), ' antes de mudar qualquer chave (uma vez só por chave).'),
        h('li', null, 'O reset lê esse arquivo e restaura item por item: chaves de configuração, modo de jogo, restrições de segundo plano e DPI.'),
        h('li', null, 'Depois de restaurar, apaga o arquivo de backup.'),
        h('li', null, 'Se o arquivo não existir, o comando avisa e não altera nada.'),
        h('li', null, h('b', null, 'Não desfaz '), 'ações pontuais: apps encerrados, caches limpos e compilações. Elas não mudam nenhuma configuração.')));
      page.appendChild(U.callout('warn', 'warn', h('b', null, 'Só alcança o que passou pelo backup. '), 'Se você aplicou algum comando por fora do app, o reset não sabe dele. Se o arquivo de backup foi apagado, o reset e o DESATIVAR avisam e não alteram nada: nesse caso use o caminho manual do item (Configurações do Android).'));
      page.appendChild(U.sec('02', 'Passo opcional: ver o backup'));
      var bk = UI.runner({ title: 'Ver backup', tag: 'leitura', readonly: true, explainApply: 'Mostra as linhas que o app guardou. S = configuração, G = modo de jogo, A = segundo plano, D = DPI.',
        plans: function () { return [{ ok: true, item: { name: 'Ver backup' }, settings: [], marks: [], unmarks: [], apply: ['cat ' + R.BACKUP], undo: [], notes: [], noUndo: true }]; } });
      page.appendChild(bk.el);
      page.appendChild(U.sec('03', 'Executar o reset total'));
      page.appendChild(resetRunner());
      page.appendChild(U.sec('04', 'Depois do reset'));
      var marked = Object.keys(R.marks());
      page.appendChild(h('p', { class: 'note' }, marked.length ? 'Você marcou ' + marked.length + ' item(ns) como aplicado(s). Depois de rodar o reset, limpe as marcas:' : 'Nenhum item está marcado como aplicado.'));
      if (marked.length) page.appendChild(h('div', { class: 'mt1' }, U.btn('Limpar marcas de "aplicado"', { kind: 'ghost', icon: 'trash', onClick: function () { R.clearMarks(); J.toast('Marcas limpas', 'ok'); J.router.render(); } })));
    }
  });
  /* runner específico do reset (usa as unidades fixas do motor) */
  function resetRunner() {
    var view = 'code', root = h('div', { class: 'runner' });
    var term = U.term({ lines: [], label: '' }), copyBtns = {};
    function units() { return R.resetUnits(); }
    function paint() { term.set(R.format(units(), view, 'Reset total', 'RESTAURAR'), R.termLabel(view, 'reset')); }
    function doCopy(mode, btn) { view = mode; paint(); J.copy(R.text(units(), mode, 'Reset total', 'RESTAURAR'), COPIED).then(function (ok) { if (ok && btn) J.flash(btn); }); }
    function cb(label, mode) { var b = U.btn(label, { icon: 'copy', onClick: function () { doCopy(mode, b); } }); return b; }
    root.appendChild(h('div', { class: 'rb-row one' }, h('button', { type: 'button', class: 'rb on' }, h('b', null, 'RESTAURAR TUDO'), h('small', null, 'volta ao que era antes'))));
    root.appendChild(term.el);
    root.appendChild(h('p', { class: 'note' }, 'Lê o backup, restaura cada item e apaga o arquivo. Sem backup, nada é alterado.'));
    root.appendChild(h('div', { class: 'copy-grid' }, cb('Copiar código', 'code'), cb('Copiar para Brevent', 'brevent'), cb('Copiar ADB (PC)', 'adb'), cb('Copiar linha única', 'one')));
    root.appendChild(h('div', { class: 'row wrap' }, U.btn('ADB (PC) em linha única', { kind: 'ghost', sm: true, icon: 'copy', onClick: function () { doCopy('adb1', null); } })));
    root.appendChild(h('p', { class: 'note dim' }, J.icon('shield', 's'), ' Precisa de permissão shell. ', h('a', { class: 'lnk', href: '#/regedit-adb' }, 'Como autorizar')));
    paint();
    return root;
  }

  /* ---- guia de autorização ---- */
  J.router.add('regedit-adb', {
    title: 'Autorização', parent: 'regedit', tab: 'menu',
    render: function (page) {
      J.append(page, U.head('Regedit · guia', ['ADB e ', h('em', null, 'Brevent')], 'Para qualquer comando valer, algo precisa executá-lo com permissão de shell. O Jhônata Sensi não faz isso por você: ele só gera e copia.'));
      page.appendChild(U.callout('red', 'shield', h('b', null, 'Honestidade: '), 'um site instalado como app não tem permissão para mudar configurações do Android. Por isso o código sai daqui e roda em outra ferramenta, a que você autorizar.'));

      page.appendChild(U.sec('01', 'Opção A · ADB pelo computador'));
      page.appendChild(h('ol', { class: 'steps' },
        h('li', null, 'No celular: ', h('b', null, 'Configurações → Sobre o telefone'), ', toque 7 vezes em "Número da versão" para liberar as Opções do desenvolvedor.'),
        h('li', null, 'Em ', h('b', null, 'Opções do desenvolvedor'), ', ative ', h('b', null, 'Depuração USB'), '.'),
        h('li', null, 'No computador, instale as "platform-tools" do Android (que trazem o ', h('b', null, 'adb'), ') e ligue o cabo.'),
        h('li', null, 'Confirme no celular a janela "Permitir depuração USB?" (marque "Sempre permitir").'),
        h('li', null, 'No terminal do computador, rode ', h('b', null, 'adb devices'), '. O aparelho deve aparecer como ', h('b', null, 'device'), ' (se aparecer "unauthorized", falta autorizar no celular).'),
        h('li', null, 'Use o botão ', h('b', null, 'COPIAR ADB (PC)'), ' e cole no terminal do computador.')));
      page.appendChild(h('p', { class: 'note dim mt1' }, 'Android 11 ou mais novo também permite depuração por Wi-Fi (Opções do desenvolvedor → Depuração sem fio), usando "adb pair" e "adb connect" com o endereço e o código mostrados no celular.'));

      page.appendChild(U.sec('02', 'Opção B · terminal no próprio celular'));
      page.appendChild(h('p', { class: 'note' }, 'Apps como o ', h('b', null, 'Brevent'), ' e o ', h('b', null, 'Shizuku'), ' usam a depuração do Android para dar permissão de shell sem computador, depois de ativados uma vez. O próprio app mostra, na tela dele, o passo de ativação da versão que você instalou: siga esse.'));
      page.appendChild(h('ul', { class: 'bul mt1' },
        h('li', null, 'O botão ', h('b', null, 'COPIAR PARA BREVENT'), ' copia comandos de shell comuns, uma linha por comando, sem "adb shell".'),
        h('li', null, 'Eu ', h('b', null, 'não confirmei'), ' se o Brevent tem um campo para colar comandos livres. Se o seu não tiver, use o ADB do computador ou um terminal com permissão shell (por exemplo, o ', h('b', null, 'rish'), ' do Shizuku).'),
        h('li', null, 'O app não consegue saber se o comando rodou. Use "Copiar leitura (conferir)" para ver os valores depois.')));

      page.appendChild(U.sec('03', 'Cuidados'));
      page.appendChild(h('ul', { class: 'bul' },
        h('li', null, 'Cole só códigos que você entende. Os daqui mostram, linha a linha, o que fazem.'),
        h('li', null, 'Nada aqui apaga dados, desativa serviços do sistema, mexe nos arquivos do Free Fire ou exige root.'),
        h('li', null, 'Se algo ficar estranho: DESATIVAR no item ou RESET TOTAL. Reiniciar o celular também limpa ajustes temporários de interface.'),
        h('li', null, 'Os comandos de backup precisam de Android 8 ou superior.')));
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/regedit', 'Voltar ao Regedit'), U.link('#/regedit-reset', 'Reset total')));
    }
  });
})();
