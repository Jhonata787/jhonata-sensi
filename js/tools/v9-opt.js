/* OTIMIZAÇÃO 9.0 — Brevent 9.0, Desempenho, FPS e estabilidade, Saúde do aparelho e Conexão.
 *
 * Regra de ouro: o navegador NÃO executa comandos do Android. A central gera o script (a partir do motor
 * verificado do Regedit), você roda no Brevent/ADB, e cola a saída aqui quando quiser ver o resultado lido.
 * Nada é "executado" por este app e nenhum resultado é inventado: sem leitura colada, o estado fica "sem leitura".
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data, R = J.reg, UI = J.regUI, X = J.util, P = E.parse;

  function B9() { var b = J.store.get('brev9', null) || {}; b.sel = b.sel || {}; b.params = b.params || {}; b.status = b.status || {}; b.reads = b.reads || {}; b.cat = b.cat || 'mem'; return b; }
  function putB(b) { J.store.set('brev9', b); }
  var STATUS = { script: ['Script gerado', 'lim'], feito: ['Marcado como executado por você', 'ok'], lido: ['Leitura recebida', 'ok'], erro: ['Erro', 'red'] };
  function ctxNow() { return R.ctx(E.lastState() || E.defaultState()); }
  function mbTxt(n) { return n == null ? 'indisponível' : (n >= 1024 ? (Math.round(n / 102.4) / 10).toString().replace('.', ',') + ' GB' : n + ' MB'); }

  /* ---------------------------------------------------------------- script na tela */
  function scriptPanel(host, title, units, dirLabel, onDone) {
    J.empty(host);
    var cmds = units.filter(function (u) { return u.c; });
    if (!cmds.length) { host.appendChild(U.callout('warn', 'warn', 'Não há comando para copiar neste caso.')); return; }
    var view = 'code', term = U.term({ lines: [], label: '' }), box = h('section', { class: 'panel brk stack' });
    function paint() { term.set(R.format(units, view, title, dirLabel), R.termLabel(view, 'Brevent 9.0')); }
    box.appendChild(h('div', { class: 'kicker' }, h('b', null, '■ '), title + ' · ' + dirLabel + ' · ' + cmds.length + (cmds.length === 1 ? ' comando' : ' comandos')));
    box.appendChild(U.callout('', 'shield', h('b', null, 'O app não executa isto. '), 'Copie e rode no Brevent, no ADB ou em um terminal com permissão de shell. ', U.link('#/regedit-adb', 'Como autorizar', 'lnk')));
    box.appendChild(term.el);
    var grid = h('div', { class: 'copy-grid' });
    [['Copiar código', 'code'], ['Copiar para Brevent', 'brevent'], ['Copiar ADB (PC)', 'adb'], ['Copiar linha única', 'one']].forEach(function (m) {
      var b = U.btn(m[0], { icon: 'copy', onClick: function () { view = m[1]; paint(); J.copy(R.text(units, m[1], title, dirLabel), 'Copiado. Cole no Brevent ou no ADB.').then(function (ok) { if (ok) { J.flash(b); J.stats.inc('script'); } }); } });
      grid.appendChild(b);
    });
    box.appendChild(grid);
    var star = U.star(function () { var t = R.text(units, 'code', title, dirLabel); return { type: 'brevent', key: J.hash(t), title: title + ' · ' + dirLabel, sub: 'Brevent 9.0', data: { units: units, title: title, dl: dirLabel } }; });
    box.appendChild(h('div', { class: 'row between wrap' }, onDone ? U.btn('Marquei como executado', { kind: 'ghost', sm: true, icon: 'check', onClick: onDone }) : h('span'), star.el));
    host.appendChild(box); paint();
    if (box.scrollIntoView) box.scrollIntoView({ behavior: J.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------------------------------------------------------------- leitores de saída */
  var READERS = {
    'sys-battery': function (txt) {
      var b = P.battery(txt); if (!b) return null;
      var tl = E.tempLevel(b.tempC), n = h('div', { class: 'stack tight' });
      n.appendChild(U.kv([['Nível', b.level != null ? b.level + '%' : '-'], ['Temperatura', b.tempC != null ? String(b.tempC).replace('.', ',') + ' °C' : 'não informada'], ['Estado', b.status || '-'], ['Saúde', b.health || '-'], ['Carregando', b.ac || b.usb || b.wireless ? 'sim' : 'não']]));
      if (tl) n.appendChild(U.callout(tl.k === 'hot' || tl.k === 'warm' ? 'warn' : '', tl.k === 'ok' ? 'check' : 'warn', h('b', null, tl.l + '. '), tl.t));
      return { node: n, data: b };
    },
    'sys-meminfo': function (txt) {
      var m = P.meminfo(txt); if (!m) return null;
      var n = h('div', { class: 'stack tight' }), c = E.classifyProcs(m.procs);
      n.appendChild(U.kv([['RAM total', mbTxt(m.totalMb)], ['RAM livre', mbTxt(m.freeMb)], ['RAM usada', mbTxt(m.usedMb)], ['Processos lidos', String(m.procs.length)]]));
      if (c.candidates.length) {
        n.appendChild(h('p', { class: 'note' }, h('b', null, 'Candidatos a encerrar: '), 'apps comuns que costumam ficar abertos. Marque os que quer fechar antes de jogar.'));
        var picked = {}; c.candidates.slice(0, 12).forEach(function (p) { picked[p.name.replace(/:.*$/, '')] = true; });
        var list = h('div', { class: 'stack tight' });
        c.candidates.slice(0, 12).forEach(function (p) {
          var nm = p.name.replace(/:.*$/, '');
          list.appendChild(h('label', { class: 'row chk' }, h('input', { type: 'checkbox', checked: true, onChange: function (e) { picked[nm] = e.target.checked; } }), h('span', { class: 'grow' }, nm), h('b', { class: 'mono' }, p.mb + ' MB')));
        });
        n.appendChild(list);
        n.appendChild(U.btn('Usar na operação "Encerrar apps"', { sm: true, icon: 'check', onClick: function () {
          var b = B9(), apps = Object.keys(picked).filter(function (k) { return picked[k] && R.validPkg(k); });
          b.params['bg-stop'] = Object.assign(b.params['bg-stop'] || {}, { apps: apps }); b.sel['bg-stop'] = apps.length > 0; putB(b); J.toast(apps.length + ' app(s) escolhido(s)', 'ok'); J.router.render();
        } }));
      } else n.appendChild(h('p', { class: 'note' }, 'Nenhum app comum de segundo plano apareceu na lista. Nada a sugerir.'));
      if (c.protectedList.length) n.appendChild(h('p', { class: 'note dim' }, c.protectedList.length + ' processo(s) do sistema, chamadas ou conectividade foram ignorados de propósito: o app nunca sugere encerrá-los.'));
      return { node: n, data: m };
    },
    'sys-mem': function (txt) {
      if (/No process found/i.test(txt)) return { node: U.callout('warn', 'info', 'O Android disse que o app não está rodando. Abra o Free Fire e repita a leitura.'), data: null };
      var m = String(txt).match(/TOTAL(?:\s+PSS)?:?\s+(\d{3,})/i); if (!m) return null;
      var mb = Math.round(parseInt(m[1], 10) / 1024);
      return { node: h('div', { class: 'stack tight' }, U.kv([['Memória do app (PSS)', mbTxt(mb)]]), h('p', { class: 'note dim' }, 'PSS é a memória atribuída ao app neste momento. Varia durante a partida.')), data: { mb: mb } };
    },
    'sys-thermal': function (txt) {
      var s = String(txt).match(/Thermal Status:\s*(\d+)/i), T = [], re = /mValue=([\d.]+),\s*mType=\d+,\s*mName=([^,}]+)/g, m;
      while ((m = re.exec(txt))) T.push([m[2].trim(), parseFloat(m[1])]);
      if (!s && !T.length) return null;
      var NAMES = ['normal', 'leve', 'moderado', 'severo', 'crítico', 'emergência', 'desligamento'], n = h('div', { class: 'stack tight' });
      var rows = []; if (s) rows.push(['Estado térmico', NAMES[+s[1]] || s[1]]);
      T.slice(0, 6).forEach(function (t) { rows.push([t[0], String(t[1]).replace('.', ',') + ' °C']); });
      n.appendChild(U.kv(rows));
      if (s && +s[1] >= 2) n.appendChild(U.callout('warn', 'warn', 'O Android informa limitação por calor. Pare um pouco, tire a capinha e evite jogar carregando.'));
      return { node: n, data: { status: s ? +s[1] : null, temps: T } };
    },
    'sys-diag': function (txt) {
      var parts = [], w = P.wm(txt), b = P.battery(txt), mm = P.procMem(txt), lines = String(txt).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      var rows = [];
      var android = lines.filter(function (x) { return /^\d{1,2}(\.\d+)?$/.test(x); })[0], model = lines.filter(function (x) { return /^[A-Za-z0-9][A-Za-z0-9 _+.-]{2,30}$/.test(x) && !/^\d+$/.test(x) && !/^(Physical|Override|Mem|Battery)/i.test(x); })[0];
      if (model) rows.push(['Modelo', model]); if (android) rows.push(['Android', android]);
      if (w) { if (w.w) rows.push(['Tela', w.w + '×' + w.h + ' px']); if (w.dpi) rows.push(['Densidade (DPI)', String(w.dpi)]); }
      if (mm) rows.push(['Memória total', mbTxt(mm.totalMb)]); if (b) { rows.push(['Bateria', b.level + '%']); if (b.tempC != null) rows.push(['Temperatura', String(b.tempC).replace('.', ',') + ' °C']); }
      if (!rows.length) return null; parts = rows;
      var n = h('div', { class: 'stack tight' }, U.kv(parts)); if (w && w.dpi) n.appendChild(U.btn('Salvar este DPI na Central de DPI', { kind: 'ghost', sm: true, onClick: function () { if (J.dpiCfg.set(w.dpi)) J.toast('DPI ' + w.dpi + ' salvo', 'ok'); else J.toast('DPI fora da faixa do app', 'warn'); } }));
      return { node: n, data: { rows: rows } };
    }
  };

  /* =========================================================== BREVENT 9.0 */
  J.router.add('brevent', {
    title: 'Brevent 9.0', parent: 'c-otimizar', tab: 'c-otimizar',
    render: function (page) {
      var b = B9(), ctx = ctxNow();
      J.append(page, U.head('Central de operações', ['Brevent ', h('em', null, '9.0')], 'Escolha operações por categoria, veja o que cada uma faz, confirme e gere o script. Dá para restaurar depois.'));
      var bar = h('div', { class: 'mt2' }); page.appendChild(bar); U.deviceBar(bar, { extended: true, onChange: function () { J.router.render(); } });
      if (R.mode(ctx) === 'restricted') page.appendChild(h('div', { class: 'mt1' }, U.callout('warn', 'warn', h('b', null, 'Android não informado. '), 'Operações que dependem da versão ficam bloqueadas. Informe o Android na barra acima.')));
      page.appendChild(h('div', { class: 'mt1' }, U.callout('', 'shield', h('b', null, 'O navegador não executa comandos do Android. '), 'O app prepara o script (mesmo motor verificado do Regedit); você roda no Brevent ou no ADB e, se quiser ver o resultado lido, cola a saída aqui. Nada é inventado e o app não promete FPS.')));

      var railHost = h('div', { class: 'mt2' }), list = h('div', { class: 'stack mt1' }), out = h('div', { class: 'stack mt2', 'aria-live': 'polite' }), bottom = h('div', { class: 'stack mt2' });
      page.appendChild(railHost); page.appendChild(list); page.appendChild(bottom); page.appendChild(out);

      function itemOf(op) { return R.items[op.id]; }
      function drawRail() {
        J.empty(railHost); var r = h('div', { class: 'rail' });
        D.BREV9_CATS.forEach(function (c) {
          var n = D.BREV9.filter(function (o) { return o.cats.indexOf(c.id) > -1 && itemOf(o) && b.sel[o.id]; }).length;
          r.appendChild(h('button', { type: 'button', class: 'chip' + (b.cat === c.id ? ' on' : ''), onClick: function () { b.cat = c.id; putB(b); drawRail(); drawList(); } }, J.icon(c.icon, 's'), c.l, n ? h('small', null, n + ' ✓') : null));
        });
        railHost.appendChild(r);
        var cat = D.BREV9_CATS.filter(function (c) { return c.id === b.cat; })[0]; railHost.appendChild(h('p', { class: 'note' }, cat.d));
      }
      function badge(id) { var s = b.status[id]; return s ? h('span', { class: 'badge ' + STATUS[s.s][1] }, STATUS[s.s][0]) : h('span', { class: 'badge' }, 'Sem leitura'); }
      function drawList() {
        J.empty(list);
        D.BREV9.filter(function (o) { return o.cats.indexOf(b.cat) > -1 && itemOf(o); }).forEach(function (op) { list.appendChild(opCard(op, itemOf(op))); });
      }
      function opCard(op, it) {
        var sup = R.support(it, ctx), params = Object.assign(R.defaults(it, ctx), b.params[op.id] || {}), rk = R.RISK[R.riskOf(it, params)] || R.RISK.limited;
        (it.params || []).forEach(function (q) { if (q.type === 'hz' && (!params[q.k] || params[q.k] > ctx.hz)) params[q.k] = ctx.hz; });
        var card = h('article', { class: 'op' + (sup.ok ? '' : ' off') + (b.sel[op.id] ? ' on' : ''), id: 'op-' + op.id });
        var chk = h('button', { type: 'button', class: 'sw', role: 'switch', 'aria-checked': b.sel[op.id] && sup.ok ? 'true' : 'false', 'aria-label': 'Incluir ' + it.name + ' na execução', onClick: function () {
          if (!sup.ok) { J.toast('Bloqueada neste aparelho: ' + sup.reason, 'warn', 3600); return; }
          b.sel[op.id] = !b.sel[op.id]; putB(b); chk.setAttribute('aria-checked', b.sel[op.id] ? 'true' : 'false'); card.classList.toggle('on', !!b.sel[op.id]); drawRail();
        } });
        card.appendChild(h('div', { class: 'op-h' }, h('div', { class: 'grow' }, h('h3', { class: 'op-t' }, it.name), h('div', { class: 'dp-specs mt1' }, h('span', { class: 'badge ' + rk[1] }, rk[0]), it.readonly ? h('span', { class: 'badge' }, 'Só lê') : null,
          ctx.android ? h('span', { class: 'badge' }, 'Android ' + Math.max(it.min || 8, R.MIN_ANDROID) + '+') : h('span', { class: 'badge warn' }, 'Android não informado'), sup.ok ? null : h('span', { class: 'badge red' }, 'Bloqueada'), badge(op.id))), chk));
        card.appendChild(U.kv([['Objetivo', op.goal], ['Efeito esperado', op.effect], ['Permissão', op.perms], ['Compatibilidade', sup.ok ? (sup.limited ? 'Pode funcionar; informe o Android para confirmar.' : 'Compatível com o seu Android.') : sup.reason]]));
        if (it.honest) card.appendChild(h('p', { class: 'note' }, J.icon('info', 's'), ' ', it.honest));
        if (sup.ok && (it.params || []).length) card.appendChild(UI.paramControls(it, params, ctx, function () { b.params[op.id] = params; putB(b); }));
        var rd = READERS[op.id];
        if (rd && sup.ok) card.appendChild(U.fold('Colar a saída e ver o resultado', readerBox(op, it, params, rd), false));
        else if (sup.ok && !it.readonly) card.appendChild(h('div', { class: 'row wrap' }, U.btn('Marcar como executado', { kind: 'ghost', sm: true, icon: 'check', onClick: function () { b.status[op.id] = { s: 'feito', ts: Date.now() }; putB(b); drawList(); } })));
        return card;
      }
      function readerBox(op, it, params, rd) {
        var box = h('div', { class: 'stack' }), ta = h('textarea', { class: 'in ta', rows: 5, placeholder: 'Cole aqui a saída completa do comando', 'aria-label': 'Saída do comando' }), res = h('div', { class: 'stack', 'aria-live': 'polite' });
        box.appendChild(h('p', { class: 'note' }, '1. Gere o comando de leitura abaixo e rode no Brevent ou no ADB. 2. Cole a saída e toque em Interpretar.'));
        var plan = R.build(it, params, ctx), units = plan.ok ? R.units([plan], 'apply') : [];
        box.appendChild(h('div', { class: 'row wrap' }, U.btn('Gerar comando de leitura', { kind: 'ghost', sm: true, icon: 'terminal', onClick: function () {
          if (!plan.ok) { b.status[op.id] = { s: 'erro', ts: Date.now(), why: plan.reason }; putB(b); J.toast(plan.reason || 'Complete os campos da operação', 'warn', 3600); return; }
          b.status[op.id] = { s: 'script', ts: Date.now() }; putB(b); scriptPanel(out, it.name, units, 'LEITURA');
        } })));
        box.appendChild(ta);
        box.appendChild(U.btn('Interpretar', { sm: true, icon: 'search', onClick: function () {
          J.empty(res); if (!ta.value.trim()) { J.toast('Cole a saída primeiro', 'warn'); return; }
          var r = null; try { r = rd(ta.value); } catch (e) { console.error(e); }
          if (!r) { b.status[op.id] = { s: 'erro', ts: Date.now() }; putB(b); res.appendChild(U.callout('red', 'warn', h('b', null, 'Não consegui ler essa saída. '), 'Cole o resultado completo do comando, sem cortar. Se o aparelho respondeu "permission denied" ou "not found", o comando não rodou.')); return; }
          b.status[op.id] = { s: 'lido', ts: Date.now() };
          if (op.id === 'sys-meminfo' && r.data && r.data.usedMb != null) { var arr = b.reads.mem || []; arr.unshift({ ts: Date.now(), usedMb: r.data.usedMb, freeMb: r.data.freeMb, totalMb: r.data.totalMb }); b.reads.mem = arr.slice(0, 6); }
          putB(b); res.appendChild(h('div', { class: 'panel stack brk' }, h('div', { class: 'kicker' }, h('b', null, '■ '), 'Resultado lido da sua saída'), r.node));
          if (op.id === 'sys-meminfo') memCompare(res);
        } }));
        box.appendChild(res);
        return box;
      }
      function memCompare(host) {
        var arr = (b.reads.mem || []); if (arr.length < 2) { host.appendChild(h('p', { class: 'note dim' }, 'Faça outra leitura depois de encerrar os apps para ver a diferença medida por você.')); return; }
        var a = arr[1], c = arr[0], d = c.usedMb - a.usedMb;
        host.appendChild(U.callout('', 'gauge', h('b', null, 'Duas leituras suas: '), 'antes ' + mbTxt(a.usedMb) + ' usados, depois ' + mbTxt(c.usedMb) + ' usados (' + (d === 0 ? 'sem diferença' : (d < 0 ? 'menos ' : 'mais ') + mbTxt(Math.abs(d))) + '). A RAM varia sozinha; é uma medida, não uma garantia.'));
      }

      /* ------------------------------------------------ executar / restaurar */
      function selected() {
        var plans = [], skipped = [];
        D.BREV9.forEach(function (op) {
          var it = itemOf(op); if (!it || !b.sel[op.id]) return;
          var params = Object.assign(R.defaults(it, ctx), b.params[op.id] || {}), pl = R.build(it, params, ctx);
          if (pl.ok) plans.push({ op: op, plan: pl }); else skipped.push({ op: op, name: it.name, why: pl.reason || 'incompleta' });
        });
        return { plans: plans, skipped: skipped };
      }
      function exec() {
        var s = selected();
        if (!s.plans.length) { J.toast(s.skipped.length ? 'As operações marcadas precisam de ajuste: ' + s.skipped[0].why : 'Marque pelo menos uma operação compatível', 'warn', 3800); s.skipped.forEach(function (k) { b.status[k.op.id] = { s: 'erro', ts: Date.now(), why: k.why }; }); putB(b); drawList(); return; }
        var body = h('div', { class: 'stack' }, h('p', { class: 'note' }, 'O app vai gerar um script com ' + s.plans.length + (s.plans.length === 1 ? ' operação' : ' operações') + '. Nada é executado agora: quem executa é você, no Brevent ou no ADB.'),
          h('ul', { class: 'bul' }, s.plans.map(function (x) { var rk = R.RISK[x.plan.risk] || R.RISK.limited; return h('li', null, h('b', null, x.plan.item.name), ' · ' + rk[0] + ' — ' + x.op.effect); })));
        if (s.skipped.length) body.appendChild(U.callout('warn', 'warn', 'Ficam de fora: ' + s.skipped.map(function (k) { return k.name + ' (' + k.why + ')'; }).join('; ')));
        body.appendChild(h('p', { class: 'note dim' }, 'Antes de mudar uma configuração, o script guarda o valor original no próprio celular. Em Restaurar você volta ao que estava.'));
        J.sheet({ title: 'Executar otimização?', body: body, actions: [{ label: 'Cancelar' }, { label: 'Gerar script', kind: 'primary', onClick: function () {
          var plans = s.plans.map(function (x) { return x.plan; }), units = R.units(plans, 'apply');
          s.plans.forEach(function (x) { b.status[x.op.id] = { s: 'script', ts: Date.now() }; }); s.skipped.forEach(function (k) { b.status[k.op.id] = { s: 'erro', ts: Date.now(), why: k.why }; }); putB(b);
          scriptPanel(out, 'Otimização Brevent 9.0', units, 'EXECUTAR', function () { s.plans.forEach(function (x) { b.status[x.op.id] = { s: 'feito', ts: Date.now() }; }); putB(b); J.toast('Marcado como executado. É um lembrete seu: o app não confere.', 'ok', 3400); drawList(); });
          drawList();
        } }] });
      }
      function restoreSel() {
        var s = selected(); var undo = [];
        D.BREV9.forEach(function (op) { var it = itemOf(op); if (!it || !b.sel[op.id] || it.readonly) return; var pl = R.build(it, Object.assign(R.defaults(it, ctx), b.params[op.id] || {}), ctx, { undo: true }); if (pl.ok) undo.push(pl); });
        if (!undo.length) { J.toast('Marque as operações que quer restaurar (as de leitura não têm o que restaurar)', 'warn', 3600); return; }
        J.confirm('Restaurar as operações marcadas?', 'O script devolve cada configuração ao valor que o celular tinha antes (se o backup existir). Sem backup, nada é alterado e o terminal avisa.', 'Gerar restauração').then(function (ok) {
          if (!ok) return; scriptPanel(out, 'Restauração Brevent 9.0', R.units(undo, 'undo'), 'RESTAURAR', function () { undo.forEach(function (p) { b.status[p.item.id] = { s: 'feito', ts: Date.now(), restored: true }; }); putB(b); drawList(); });
        });
      }
      function resetAll() {
        J.confirm('Reset total?', 'Gera um script que restaura TUDO que o Jhônata Sensi guardou no backup do celular e apaga o arquivo de backup. Só mexe no que o app alterou.', 'Gerar reset', true).then(function (ok) { if (ok) scriptPanel(out, 'Reset total', R.resetUnits(), 'RESET TOTAL'); });
      }
      bottom.appendChild(U.btn('EXECUTAR OTIMIZAÇÃO', { icon: 'bolt', block: true, onClick: exec }));
      bottom.appendChild(h('div', { class: 'row wrap' }, U.btn('Restaurar marcadas', { kind: 'ghost', icon: 'refresh', onClick: restoreSel }), U.btn('Reset total', { kind: 'ghost', icon: 'refresh', onClick: resetAll }),
        U.btn('Desmarcar tudo', { kind: 'ghost', icon: 'trash', onClick: function () { b.sel = {}; putB(b); drawRail(); drawList(); } })));
      bottom.appendChild(h('p', { class: 'note dim' }, 'Executar gera o script só das operações marcadas e compatíveis com o seu aparelho. O app nunca promete FPS, e nenhuma operação apaga dados, mexe em apps do sistema ou nos arquivos do jogo.'));

      /* ------------------------------------------------ auditoria */
      var ab = h('div', { class: 'stack tight' }), TONE = { ok: ['Mantido', 'ok'], lib: ['Só na biblioteca', 'lim'], fora: ['Fora da central', 'red'] };
      D.BREV9_AUDIT.forEach(function (a) { var it = R.items[a[0]], t = TONE[a[1]]; ab.appendChild(h('div', { class: 'audit' }, h('div', { class: 'row between' }, h('b', null, it ? it.name : a[0]), h('span', { class: 'badge ' + t[1] }, t[0])), h('p', { class: 'note' }, a[2]))); });
      page.appendChild(h('div', { class: 'mt3' }, U.sec('', 'Auditoria dos comandos'), h('p', { class: 'note' }, 'Cada comando da versão anterior foi revisado. Nenhum foi mantido só por já existir.'), U.fold('Ver a auditoria completa (' + D.BREV9_AUDIT.length + ')', ab, false)));
      page.appendChild(h('div', { class: 'row wrap mt2' }, U.link('#/brevent-lib', 'Biblioteca completa'), U.link('#/regedit', 'Regedit'), U.link('#/ajuda?t=brevent', 'Tutorial')));
      drawRail(); drawList();
    }
  });

  /* =========================================================== MEDIDOR DE FLUIDEZ (navegador) */
  J.perf = {
    /* mede os quadros do navegador por ms milissegundos. Isto NÃO é o FPS do Free Fire. */
    measure: function (ms) {
      return new Promise(function (res) {
        var last = 0, ds = [], t0 = 0, id;
        function f(t) {
          if (!t0) t0 = t; if (last) ds.push(t - last); last = t;
          if (t - t0 < (ms || 3000)) id = requestAnimationFrame(f);
          else {
            ds = ds.slice(2); if (ds.length < 10) return res(null);
            var s = ds.slice().sort(function (a, b) { return a - b; }), med = s[Math.floor(s.length / 2)], p95 = s[Math.floor(s.length * 0.95)], jank = ds.filter(function (d) { return d > med * 1.5; }).length;
            res({ ts: Date.now(), frames: ds.length, medMs: Math.round(med * 10) / 10, p95Ms: Math.round(p95 * 10) / 10, hz: Math.round(1000 / med), jank: Math.round(jank / ds.length * 1000) / 10 });
          }
        }
        id = requestAnimationFrame(f); setTimeout(function () { cancelAnimationFrame(id); }, (ms || 3000) + 2500);
      });
    },
    store: function () { var p = J.store.get('perf9', null) || {}; p.tests = p.tests || []; p.fps = p.fps || []; return p; }
  };
  function battery() { return navigator.getBattery ? navigator.getBattery().then(function (b) { return { level: Math.round(b.level * 100), charging: !!b.charging }; }, function () { return null; }) : Promise.resolve(null); }
  function badgeSrc(k) { var M = { m: ['medido', 'ok'], e: ['estimado', 'warn'], i: ['indisponível', ''] }[k]; return h('span', { class: 'badge ' + M[1] }, M[0]); }

  /* =========================================================== DESEMPENHO 9.0 */
  var PROFILES = {
    equil: { l: 'Equilibrado', d: 'Bom para partidas longas: fluidez estável sem esquentar demais.', ops: ['sys-mem', 'bg-killall', 'anim-all'], game: 'Gráficos no nível padrão e taxa de quadros média ou alta, conforme o aparelho aguenta.' },
    desemp: { l: 'Desempenho', d: 'Prioriza resposta. Pode esquentar mais e gastar mais bateria.', ops: ['sys-meminfo', 'bg-stop', 'anim-all', 'hz-max', 'game-mode'], game: 'Taxa de quadros alta, se o aparelho sustentar sem aquecer. Gráficos mais leves ajudam a manter a taxa.' },
    econ: { l: 'Economia', d: 'Prioriza bateria e temperatura. Menos fluidez.', ops: ['touch-haptic', 'touch-timeout', 'sys-battery'], game: 'Gráficos mais leves e taxa de quadros média, jogando sem carregar.' }
  };
  J.router.add('desempenho', {
    title: 'Desempenho', parent: 'c-otimizar', tab: 'c-otimizar',
    render: function (page) {
      J.append(page, U.head('Seu aparelho', ['Desempenho ', h('em', null, '9.0')], 'O que o navegador consegue medir agora, o que é estimado e o que não dá para saber daqui. Cada dado vem marcado.'));
      var st = E.lastState() || null, S = J.perf.store(), scr = J.detect.screen();
      var panel = h('div', { class: 'panel stack' }), info = h('div'), res = h('div', { class: 'stack mt2', 'aria-live': 'polite' });
      page.appendChild(U.sec('01', 'Medições')); page.appendChild(panel);
      function row(l, v, src) { return h('div', { class: 'row between mrow2' }, h('span', null, l), h('span', { class: 'row' }, h('b', { class: 'mono' }, v), badgeSrc(src))); }
      var rows = [['Núcleos de processamento', navigator.hardwareConcurrency ? String(navigator.hardwareConcurrency) : 'indisponível', navigator.hardwareConcurrency ? 'm' : 'i'],
        ['Memória (aproximada pelo navegador)', navigator.deviceMemory ? '~' + navigator.deviceMemory + ' GB' : 'indisponível', navigator.deviceMemory ? 'm' : 'i'],
        ['Resolução da tela', scr.label + ' px', 'm'], ['Densidade de pixels', 'x' + scr.dpr, 'm']];
      if (st) { rows.push(['Taxa de atualização (base do app)', st.hz + ' Hz', 'e']); rows.push(['Classe de desempenho', 'nível ' + E.profile(st).id.tier + ' de 5', 'e']); if (st.ram) rows.push(['RAM do modelo', st.ram + ' GB', 'e']); }
      rows.forEach(function (r) { panel.appendChild(row(r[0], r[1], r[2])); });
      var batRow = h('div', { class: 'row between mrow2' }, h('span', null, 'Bateria'), h('span', { class: 'row' }, h('b', { class: 'mono' }, '…'), badgeSrc('i'))); panel.appendChild(batRow);
      var curBat = null; battery().then(function (bt) { curBat = bt; J.empty(batRow); batRow.appendChild(h('span', null, 'Bateria')); batRow.appendChild(h('span', { class: 'row' }, h('b', { class: 'mono' }, bt ? bt.level + '%' + (bt.charging ? ' · carregando' : '') : 'indisponível'), badgeSrc(bt ? 'm' : 'i'))); });
      panel.appendChild(row('Temperatura', 'indisponível', 'i')); panel.appendChild(h('p', { class: 'note dim' }, 'O navegador não lê a temperatura. Em Saúde do aparelho você cola a saída de um comando e vê o valor real.'));

      page.appendChild(U.sec('02', 'Teste de fluidez'));
      var tb = U.btn('Medir fluidez (3 segundos)', { icon: 'gauge', block: true, onClick: function () {
        tb.disabled = true; tb.querySelector('.t').textContent = 'Medindo… não toque na tela';
        J.perf.measure(3000).then(function (r) {
          tb.disabled = false; tb.querySelector('.t').textContent = 'Medir de novo';
          if (!r) { J.toast('Não consegui medir: a aba perdeu o foco. Tente de novo.', 'warn', 3400); return; }
          var P2 = J.perf.store(); P2.tests.unshift(r); P2.tests = P2.tests.slice(0, 8); J.store.set('perf9', P2); S = P2; show(r);
        });
      } });
      page.appendChild(tb); page.appendChild(res);
      function show(r) {
        J.empty(res);
        res.appendChild(h('div', { class: 'two' }, U.gauge(Math.max(0, 100 - r.jank * 4), 'Fluidez', 'Quadros sem queda', r.jank < 4 ? 'ok' : r.jank < 10 ? 'warn' : ''),
          h('div', { class: 'panel stack tight' }, U.kv([['Taxa medida', '~' + r.hz + ' Hz'], ['Quadro típico', String(r.medMs).replace('.', ',') + ' ms'], ['Pior 5%', String(r.p95Ms).replace('.', ',') + ' ms'], ['Quedas', String(r.jank).replace('.', ',') + '%']]))));
        res.appendChild(h('p', { class: 'note dim' }, 'Medido pelo navegador desenhando quadros nesta tela, sem o jogo aberto. Não é o FPS do Free Fire: serve para comparar o aparelho consigo mesmo (por exemplo, antes e depois de fechar apps).'));
        var adv = E.perfAdvice({ tier: st ? E.profile(st).id.tier : 0, ram: st ? st.ram : 0, hz: st ? st.hz : r.hz, jank: r.jank, charging: curBat && curBat.charging, batteryLevel: curBat ? curBat.level : null });
        res.appendChild(U.sec('', 'Recomendações')); res.appendChild(h('ul', { class: 'bul' }, adv.map(function (a) { return h('li', null, a.t); })));
        if (S.tests.length > 1) { res.appendChild(h('div', { class: 'kicker mt2' }, h('b', null, '■ '), 'Últimos testes (quedas %)')); res.appendChild(U.spark(S.tests.slice().reverse().map(function (t) { return t.jank; }), { label: 'Quedas nos últimos testes' })); }
      }
      if (S.tests[0]) show(S.tests[0]);

      page.appendChild(U.sec('03', 'Perfis'));
      var cur = S.profile || 'equil', pbox = h('div', { class: 'stack' }); page.appendChild(pbox);
      function drawProf() {
        J.empty(pbox);
        pbox.appendChild(U.seg(Object.keys(PROFILES).map(function (k) { return { v: k, l: PROFILES[k].l }; }), cur, function (v) { cur = v; var P2 = J.perf.store(); P2.profile = v; J.store.set('perf9', P2); drawProf(); }));
        var p = PROFILES[cur], ctx = ctxNow(), names = p.ops.map(function (id) { return R.items[id] ? R.items[id].name : id; });
        pbox.appendChild(h('div', { class: 'panel stack' }, h('p', null, p.d), h('p', { class: 'note' }, h('b', null, 'No jogo: '), p.game + ' O nome das opções muda por versão do Free Fire.'), h('p', { class: 'note' }, h('b', null, 'Operações do Brevent: '), names.join(', ') + '.'),
          h('div', { class: 'row wrap' }, U.btn('Preparar no Brevent 9.0', { icon: 'terminal', onClick: function () {
            var b = B9(); b.sel = {}; p.ops.forEach(function (id) { var it = R.items[id]; if (it && R.support(it, ctx).ok) b.sel[id] = true; });
            if (cur === 'desemp') b.params['game-mode'] = Object.assign(b.params['game-mode'] || {}, { mode: 'performance' }); if (cur === 'econ') b.params['touch-timeout'] = b.params['touch-timeout'] || {};
            b.cat = cur === 'econ' ? 'bat' : 'mem'; putB(b); J.toast('Operações marcadas. Confira e confirme no Brevent.', 'ok', 3200); J.router.go('brevent');
          } }))));
        pbox.appendChild(h('p', { class: 'note dim' }, 'Os perfis só marcam operações compatíveis com o seu aparelho; nada é executado até você confirmar.'));
      }
      drawProf();
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/fps', 'FPS e estabilidade'), U.link('#/saude', 'Saúde do aparelho'), U.link('#/conexao', 'Conexão')));
    }
  });

  /* =========================================================== FPS E ESTABILIDADE */
  J.router.add('fps', {
    title: 'FPS e estabilidade', parent: 'c-otimizar', tab: 'c-otimizar',
    render: function (page) {
      J.append(page, U.head('Quadros e calor', ['FPS e ', h('em', null, 'estabilidade')], 'O app não consegue ler o FPS do Free Fire. Aqui você registra o que vê, mede a fluidez do navegador e segue um guia honesto de estabilidade.'));
      var st = E.lastState() || null, S = J.perf.store();
      if (st) { var pr = E.profile(st); page.appendChild(h('div', { class: 'panel stack tight mt2' }, h('div', { class: 'row between' }, h('b', null, st.name), badgeSrc('e')), U.kv([['Taxa de atualização da tela', st.hz + ' Hz'], ['Classe de desempenho', 'nível ' + pr.id.tier + ' de 5'], ['Quadros esperados no jogo', '~' + pr.fps + ' (estimativa do app, não medida)']]),
        h('p', { class: 'note dim' }, 'O limite de quadros do jogo depende do aparelho, do modo gráfico e da versão do Free Fire. Um número da tela não é garantia.'))); }
      else page.appendChild(h('p', { class: 'note mt2' }, 'Escolha seu aparelho no gerador para ver a classe de desempenho. ', U.link('#/sensi', 'Escolher')));
      page.appendChild(U.sec('01', 'Registro manual de FPS'));
      page.appendChild(h('p', { class: 'note' }, 'Se você usa um medidor de FPS (do próprio aparelho ou de outro app), anote aqui o valor para acompanhar a evolução.'));
      var fin = h('input', { class: 'in', type: 'number', inputmode: 'numeric', min: 1, max: 240, placeholder: 'FPS que você viu (ex.: 58)', 'aria-label': 'FPS observado' }), box = h('div', { class: 'stack mt1' });
      page.appendChild(h('div', { class: 'row' }, h('div', { class: 'grow' }, fin), U.btn('Anotar', { sm: true, icon: 'check', onClick: function () {
        var v = Math.round(+fin.value); if (!(v >= 1 && v <= 240)) { J.toast('Digite um FPS entre 1 e 240', 'warn'); return; }
        var P2 = J.perf.store(); P2.fps.unshift({ ts: Date.now(), v: v }); P2.fps = P2.fps.slice(0, 20); J.store.set('perf9', P2); S = P2; fin.value = ''; drawFps();
      } })));
      page.appendChild(box);
      function drawFps() {
        J.empty(box); if (!S.fps.length) return;
        var vs = S.fps.map(function (x) { return x.v; }), avg = Math.round(vs.reduce(function (a, b) { return a + b; }, 0) / vs.length);
        box.appendChild(h('div', { class: 'panel stack tight' }, U.kv([['Anotações', String(vs.length)], ['Média', avg + ' FPS'], ['Mínimo', Math.min.apply(null, vs) + ' FPS'], ['Máximo', Math.max.apply(null, vs) + ' FPS']]), vs.length > 1 ? U.spark(vs.slice().reverse(), { label: 'FPS anotado' }) : null,
          U.btn('Limpar registro', { kind: 'ghost', sm: true, icon: 'trash', onClick: function () { var P2 = J.perf.store(); P2.fps = []; J.store.set('perf9', P2); S = P2; drawFps(); } })));
      }
      drawFps();
      page.appendChild(U.sec('02', 'Guia de estabilidade'));
      var G = [
        ['Calor', 'Aparelho quente reduz o desempenho para se proteger. Tire a capinha, evite sol e não jogue carregando. Veja a temperatura real em Saúde do aparelho.'],
        ['Memória', 'Pouca RAM livre faz o Android fechar apps e pode travar o jogo. Encerre apps pesados antes de jogar (Brevent 9.0, categoria Memória).'],
        ['Gráficos e quadros', 'Gráficos mais leves e taxa de quadros menor deixam o jogo mais estável em aparelhos de entrada. Mais quadros pedem mais do processador e esquentam mais.'],
        ['Bateria', 'Alguns aparelhos limitam o desempenho com bateria baixa. Jogue com mais de 20% e, se puder, sem carregar.'],
        ['Armazenamento', 'Armazenamento quase cheio deixa o aparelho lento. Libere espaço em Configurações do Android.'],
        ['Rede', 'Oscilação na rede causa atraso, que não é queda de FPS. Veja o diagnóstico em Conexão.']
      ];
      G.forEach(function (g) { page.appendChild(h('div', { class: 'mt1' }, U.fold(g[0], h('p', { class: 'note' }, g[1]), false))); });
      page.appendChild(U.callout('warn', 'info', h('b', null, 'Limite de hardware. '), 'Nenhum ajuste faz o aparelho passar do que o hardware sustenta. O app não promete FPS: ele organiza o que ajuda e mostra o que dá para medir.'));
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/desempenho', 'Medir fluidez'), U.link('#/saude', 'Saúde do aparelho'), U.link('#/brevent', 'Brevent 9.0')));
    }
  });

  /* =========================================================== SAÚDE DO APARELHO */
  J.router.add('saude', {
    title: 'Saúde do aparelho', parent: 'c-otimizar', tab: 'c-otimizar',
    render: function (page) {
      J.append(page, U.head('Bateria e calor', ['Saúde do ', h('em', null, 'aparelho')], 'O que o navegador informa sobre a bateria e o que só uma leitura do sistema mostra. Onde faltar dado, o app diz que falta.'));
      var H = J.store.get('health9', null) || {}; H.log = H.log || [];
      var panel = h('div', { class: 'panel stack' }); page.appendChild(U.sec('01', 'Agora')); page.appendChild(panel);
      function line(l, v, k) { return h('div', { class: 'row between mrow2' }, h('span', null, l), h('span', { class: 'row' }, h('b', { class: 'mono' }, v), badgeSrc(k))); }
      panel.appendChild(h('p', { class: 'note' }, 'Lendo a bateria…'));
      battery().then(function (bt) {
        J.empty(panel);
        if (bt) { panel.appendChild(h('div', { class: 'two' }, U.gauge(bt.level, 'Bateria', bt.charging ? 'Carregando' : 'Em uso', bt.level <= 20 && !bt.charging ? 'warn' : 'ok'), h('div', { class: 'stack tight' }, line('Nível', bt.level + '%', 'm'), line('Carregando', bt.charging ? 'sim' : 'não', 'm'))));
          if (bt.charging) panel.appendChild(U.callout('warn', 'info', 'Jogar carregando aumenta o calor. Se o aparelho esquentar, desconecte o carregador.'));
          if (bt.level <= 20 && !bt.charging) panel.appendChild(U.callout('warn', 'warn', 'Bateria baixa: alguns aparelhos reduzem o desempenho nesse nível.')); }
        else panel.appendChild(line('Bateria', 'indisponível neste navegador', 'i'));
        panel.appendChild(line('Temperatura', H.last && H.last.tempC != null ? String(H.last.tempC).replace('.', ',') + ' °C (leitura sua, ' + J.timeAgo(H.last.ts) + ')' : 'indisponível', H.last && H.last.tempC != null ? 'm' : 'i'));
        panel.appendChild(line('Saúde da bateria', H.last && H.last.health ? H.last.health + ' (leitura sua)' : 'indisponível', H.last && H.last.health ? 'm' : 'i'));
        panel.appendChild(line('Memória (aprox.)', navigator.deviceMemory ? '~' + navigator.deviceMemory + ' GB' : 'indisponível', navigator.deviceMemory ? 'm' : 'i'));
        var q = h('div', { class: 'row between mrow2' }, h('span', null, 'Armazenamento do navegador'), h('span', { class: 'row' }, h('b', { class: 'mono' }, '…'), badgeSrc('i'))); panel.appendChild(q);
        if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { J.empty(q); q.appendChild(h('span', null, 'Armazenamento do navegador')); q.appendChild(h('span', { class: 'row' }, h('b', { class: 'mono' }, mbTxt(Math.round((e.usage || 0) / 1048576)) + ' de ' + mbTxt(Math.round((e.quota || 0) / 1048576))), badgeSrc('m'))); }, function () { /* ignore */ });
        panel.appendChild(h('p', { class: 'note dim' }, 'O armazenamento mostrado é o espaço que o navegador reserva para este app, não o espaço livre do celular. A temperatura nunca é lida pelo navegador.'));
      });
      page.appendChild(U.sec('02', 'Ver a temperatura real'));
      page.appendChild(h('ol', { class: 'steps' }, h('li', null, 'Toque em "Gerar leitura" e copie o comando para o Brevent ou ADB.'), h('li', null, 'Cole a saída completa abaixo e toque em Interpretar.')));
      var ctx = ctxNow(), it = R.items['sys-battery'], plan = it ? R.build(it, {}, ctx) : null, out = h('div', { class: 'stack mt2' }), res = h('div', { class: 'stack mt1', 'aria-live': 'polite' });
      var ta = h('textarea', { class: 'in ta', rows: 5, placeholder: 'Cole aqui a saída de "dumpsys battery"', 'aria-label': 'Saída do dumpsys battery' });
      page.appendChild(h('div', { class: 'row wrap' }, U.btn('Gerar leitura', { kind: 'ghost', icon: 'terminal', onClick: function () { if (plan && plan.ok) scriptPanel(out, 'Bateria e temperatura', R.units([plan], 'apply'), 'LEITURA'); else J.toast('Informe o Android na ficha do aparelho (Brevent 9.0)', 'warn', 3400); } })));
      page.appendChild(out); page.appendChild(h('div', { class: 'stack mt1' }, ta, U.btn('Interpretar', { sm: true, icon: 'search', onClick: function () {
        J.empty(res); var r = READERS['sys-battery'](ta.value);
        if (!r) { res.appendChild(U.callout('red', 'warn', h('b', null, 'Não consegui ler essa saída. '), 'Cole o resultado completo de "dumpsys battery".')); return; }
        H.last = { ts: Date.now(), tempC: r.data.tempC, level: r.data.level, health: r.data.health }; if (r.data.tempC != null) { H.log.unshift({ ts: Date.now(), tempC: r.data.tempC, level: r.data.level }); H.log = H.log.slice(0, 20); }
        J.store.set('health9', H); res.appendChild(h('div', { class: 'panel stack brk' }, h('div', { class: 'kicker' }, h('b', null, '■ '), 'Leitura do seu aparelho'), r.node));
        if (H.log.length > 1) res.appendChild(h('div', { class: 'stack tight' }, h('small', { class: 'lbl' }, 'Temperaturas que você leu (°C)'), U.spark(H.log.slice().reverse().map(function (x) { return x.tempC; }), { label: 'Temperatura lida' })));
      } })));
      page.appendChild(res);
      page.appendChild(U.sec('03', 'Alerta de aquecimento'));
      page.appendChild(h('div', { class: 'panel stack tight' }, U.kv([['Normal', 'até 34 °C'], ['Morno', '35 a 39 °C'], ['Quente', '40 a 44 °C'], ['Muito quente', '45 °C ou mais']]), h('p', { class: 'note dim' }, 'Faixas de referência geral: o limite real muda por fabricante e modelo. O alerta aparece aqui, ao interpretar uma leitura sua. O app não envia notificação do Android.')));
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/fps', 'FPS e estabilidade'), U.link('#/brevent', 'Brevent 9.0')));
    }
  });

  /* =========================================================== CONEXÃO */
  J.router.add('conexao', {
    title: 'Conexão', parent: 'c-otimizar', tab: 'c-otimizar',
    render: function (page) {
      J.append(page, U.head('Diagnóstico de rede', ['Co', h('em', null, 'nexão')], 'Mede a latência e a variação entre este aparelho e o servidor do app. Não é o ping do Free Fire.'));
      page.appendChild(U.callout('warn', 'info', h('b', null, 'O que isto mede. '), 'O tempo de ida e volta de pedidos pequenos ao servidor onde o app está hospedado. A rota até os servidores do jogo pode ser outra, então use o resultado como indício da sua rede, não como o ping do jogo. "Falhas" são pedidos que não voltaram, não perda de pacotes de rede.'));
      var C = J.store.get('conn9', null) || {}; C.tests = C.tests || [];
      var nav = navigator.connection || null;
      page.appendChild(U.sec('01', 'O navegador informa'));
      page.appendChild(h('div', { class: 'panel stack tight' }, [h('div', { class: 'row between mrow2' }, h('span', null, 'Online'), h('span', { class: 'row' }, h('b', { class: 'mono' }, navigator.onLine ? 'sim' : 'não'), badgeSrc('m')))].concat(nav ? [
        h('div', { class: 'row between mrow2' }, h('span', null, 'Tipo de conexão'), h('span', { class: 'row' }, h('b', { class: 'mono' }, nav.type || nav.effectiveType || 'indisponível'), badgeSrc('e'))),
        h('div', { class: 'row between mrow2' }, h('span', null, 'Velocidade estimada'), h('span', { class: 'row' }, h('b', { class: 'mono' }, nav.downlink ? nav.downlink + ' Mbps' : 'indisponível'), badgeSrc('e')))] : [h('p', { class: 'note dim' }, 'Este navegador não informa o tipo de conexão.')])));
      page.appendChild(U.sec('02', 'Teste'));
      var N = 12, bar = h('div', { class: 'meter' }, h('i')), res = h('div', { class: 'stack mt2', 'aria-live': 'polite' }), running = false;
      var tb = U.btn('Testar conexão (' + N + ' pedidos)', { icon: 'wifi', block: true, onClick: run });
      page.appendChild(tb); page.appendChild(h('div', { class: 'mt1' }, bar)); page.appendChild(res);
      function one(i) {
        var t = performance.now();
        return fetch('ping.txt?t=' + Date.now() + '_' + i, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); }).then(function () { return performance.now() - t; }).catch(function () { return null; });
      }
      function run() {
        if (running) return;
        if (!navigator.onLine) { J.toast('Você está sem conexão agora', 'warn'); }
        running = true; tb.disabled = true; var ok = [], fail = 0, i = 0; J.empty(res);
        (function next() {
          if (i >= N) return done();
          one(i++).then(function (ms) { if (ms == null) fail++; else ok.push(ms); bar.firstChild.style.width = (i / N * 100) + '%'; setTimeout(next, 120); });
        })();
        function done() {
          running = false; tb.disabled = false;
          if (!ok.length) { res.appendChild(U.callout('red', 'warn', h('b', null, 'Nenhum pedido voltou. '), 'Sem conexão com o servidor do app. Confira o Wi-Fi ou os dados móveis.')); return; }
          var s = ok.slice().sort(function (a, b) { return a - b; }), avg = ok.reduce(function (a, b) { return a + b; }, 0) / ok.length, jit = ok.length > 1 ? ok.slice(1).reduce(function (a, v, k) { return a + Math.abs(v - ok[k]); }, 0) / (ok.length - 1) : 0;
          var r = { ts: Date.now(), min: Math.round(s[0]), avg: Math.round(avg), max: Math.round(s[s.length - 1]), jit: Math.round(jit), fail: Math.round(fail / N * 100) };
          C.tests.unshift(r); C.tests = C.tests.slice(0, 10); J.store.set('conn9', C);
          var tone = r.avg < 80 && r.jit < 30 && !r.fail ? 'ok' : r.avg < 200 && r.jit < 80 && r.fail < 20 ? 'warn' : 'bad', msg = { ok: 'Conexão estável neste teste.', warn: 'Há alguma oscilação. Aproxime-se do roteador ou feche downloads.', bad: 'Conexão instável neste teste: latência alta, variação grande ou falhas.' }[tone];
          res.appendChild(h('div', { class: 'two' }, U.gauge(Math.max(0, 100 - r.avg / 4 - r.jit / 2 - r.fail), 'Estabilidade', msg, tone === 'bad' ? '' : tone), h('div', { class: 'panel stack tight' }, U.kv([['Latência média', r.avg + ' ms'], ['Menor / maior', r.min + ' / ' + r.max + ' ms'], ['Variação (jitter)', r.jit + ' ms'], ['Pedidos com falha', r.fail + '%']]))));
          res.appendChild(h('p', { class: 'note dim' }, 'Medido agora, ' + N + ' pedidos ao servidor do app. Repita em horários diferentes.'));
          if (C.tests.length > 1) { res.appendChild(h('small', { class: 'lbl' }, 'Latência média dos últimos testes (ms)')); res.appendChild(U.spark(C.tests.slice().reverse().map(function (t) { return t.avg; }), { label: 'Latência média' })); }
        }
      }
      page.appendChild(U.sec('03', 'Dicas que ajudam'));
      page.appendChild(h('ul', { class: 'bul' }, ['Prefira Wi-Fi de 5 GHz perto do roteador; dados móveis oscilam mais.', 'Pause downloads e atualizações enquanto joga.', 'Se a variação (jitter) for alta, o atraso no jogo tende a ser irregular mesmo com latência baixa.', 'Reiniciar o roteador resolve muita instabilidade passageira.'].map(function (t) { return h('li', null, t); })));
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/fps', 'FPS e estabilidade'), U.link('#/desempenho', 'Desempenho')));
    }
  });

  /* =========================================================== CENTRAL DE DESEMPENHO (categorias) */
  var CENTRAL = [['des', 'Desempenho'], ['est', 'Estabilidade'], ['bat', 'Bateria'], ['arm', 'Armazenamento'], ['rec', 'Recomendações'], ['jog', 'Jogos']];
  function fmtBytes(n) { if (!(n >= 0)) return '—'; if (n >= 1073741824) return (n / 1073741824).toFixed(1).replace('.', ',') + ' GB'; if (n >= 1048576) return (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; return Math.max(1, Math.round(n / 1024)) + ' KB'; }
  J.router.add('central', {
    title: 'Central de desempenho', parent: 'c-otimizar', tab: 'c-otimizar',
    render: function (page, ctx) {
      var cat = CENTRAL.some(function (c) { return c[0] === ctx.query.c; }) ? ctx.query.c : 'des';
      J.append(page, U.head('Central', ['Desempenho ', h('em', null, 'do aparelho')], 'Seis áreas, só com o que o navegador realmente consegue ver. Cada dado diz se é medido, estimado ou indisponível.'));
      page.appendChild(h('div', { class: 'mt2' }, U.seg(CENTRAL.map(function (c) { return { v: c[0], l: c[1] }; }), cat, function (v) { J.router.go('central?c=' + v); }, true)));
      var st = E.lastState() || null, S = J.perf.store(), scr = J.detect.screen(), box = h('div', { class: 'stack mt2' }); page.appendChild(box);
      function row(l, v, src) { return h('div', { class: 'row between mrow2' }, h('span', null, l), h('span', { class: 'row' }, h('b', { class: 'mono' }, v), badgeSrc(src))); }
      function links() { var a = Array.prototype.slice.call(arguments); return h('div', { class: 'row wrap mt2' }, a.map(function (x) { return U.link('#/' + x[0], x[1]); })); }
      var last = S.tests[0];
      if (cat === 'des') {
        var p = h('div', { class: 'panel stack' });
        p.appendChild(row('Núcleos de processamento', navigator.hardwareConcurrency ? String(navigator.hardwareConcurrency) : 'indisponível', navigator.hardwareConcurrency ? 'm' : 'i'));
        p.appendChild(row('Memória (aproximada)', navigator.deviceMemory ? '~' + navigator.deviceMemory + ' GB' : 'indisponível', navigator.deviceMemory ? 'm' : 'i'));
        p.appendChild(row('Tela', scr.label + ' px · x' + scr.dpr, 'm'));
        if (st) p.appendChild(row('Taxa de atualização (base do app)', st.hz + ' Hz', 'e'));
        p.appendChild(row('Fluidez medida', last ? Math.max(0, 100 - last.jank * 4) + ' de 100' : 'não medida', last ? 'm' : 'i'));
        box.appendChild(p); box.appendChild(links(['desempenho', 'Medir fluidez e ver perfis']));
      } else if (cat === 'est') {
        var C = J.store.get('conn9', null) || {}, ct = (C.tests || [])[0];
        var p2 = h('div', { class: 'panel stack' });
        p2.appendChild(row('Quedas de quadros no último teste', last ? last.jank + '%' : 'sem teste', last ? 'm' : 'i'));
        p2.appendChild(row('Último teste de conexão', ct ? 'feito em ' + J.timeAgo(ct.ts) : 'sem teste', ct ? 'm' : 'i'));
        p2.appendChild(row('FPS do jogo', 'indisponível', 'i'));
        box.appendChild(p2); box.appendChild(h('p', { class: 'note dim' }, 'O app não lê o FPS do Free Fire. Em FPS e estabilidade você anota o que vê no jogo e acompanha a evolução.'));
        box.appendChild(links(['fps', 'FPS e estabilidade'], ['conexao', 'Testar conexão']));
      } else if (cat === 'bat') {
        var p3 = h('div', { class: 'panel stack' }), b1 = row('Bateria', '…', 'i'); p3.appendChild(b1); p3.appendChild(row('Temperatura', 'indisponível', 'i'));
        battery().then(function (bt) { var n = row('Bateria', bt ? bt.level + '%' + (bt.charging ? ' · carregando' : '') : 'indisponível', bt ? 'm' : 'i'); if (b1.parentNode) b1.parentNode.replaceChild(n, b1); });
        box.appendChild(p3); box.appendChild(h('p', { class: 'note dim' }, 'O navegador não lê a temperatura. Cole a saída de um comando do aparelho em Saúde para ver o valor real.'));
        box.appendChild(h('ul', { class: 'bul' }, ['Jogar carregando esquenta mais: evite carregador rápido durante a partida.', 'Brilho alto e taxa de quadros máxima gastam mais bateria.', 'Capa grossa e calor no ambiente reduzem o desempenho do aparelho.'].map(function (t) { return h('li', null, t); })));
        box.appendChild(links(['saude', 'Saúde do aparelho']));
      } else if (cat === 'arm') {
        var p4 = h('div', { class: 'panel stack' }), u1 = row('Uso deste app', '…', 'i'), q1 = row('Limite do navegador para o app', '…', 'i'); p4.appendChild(u1); p4.appendChild(q1);
        if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) {
          var a = row('Uso deste app', fmtBytes(e.usage), 'm'), b = row('Limite do navegador para o app', fmtBytes(e.quota), 'm'); u1.parentNode.replaceChild(a, u1); q1.parentNode.replaceChild(b, q1);
        }, function () {}); else { p4.appendChild(h('p', { class: 'note dim' }, 'Este navegador não informa o armazenamento.')); }
        box.appendChild(p4); box.appendChild(h('p', { class: 'note dim' }, 'Isto é o espaço que o navegador reserva para o app, não o espaço livre do celular. O espaço livre real aparece em Configurações do Android.'));
        box.appendChild(links(['backup', 'Backup dos meus dados']));
      } else if (cat === 'rec') {
        var info = { tier: st ? E.profile(st).id.tier : 0, ram: st ? st.ram : 0, hz: st ? st.hz : (last ? last.hz : 0), jank: last ? last.jank : null, charging: false, batteryLevel: null };
        var lst = h('ul', { class: 'bul' }); box.appendChild(h('div', { class: 'panel stack' }, h('p', { class: 'note' }, 'Recomendações seguras e que não mudam nada sozinhas. Usam o aparelho que você escolheu e o último teste de fluidez, se existir.'), lst));
        function fill(bt) { if (bt) { info.charging = bt.charging; info.batteryLevel = bt.level; } J.empty(lst); E.perfAdvice(info).forEach(function (a) { lst.appendChild(h('li', null, a.t)); }); }
        fill(null); battery().then(fill);
        box.appendChild(links(['desempenho', 'Medir fluidez'], ['brevent', 'Brevent 9.0']));
      } else {
        Object.keys(PROFILES).forEach(function (k) {
          var pr = PROFILES[k]; box.appendChild(h('div', { class: 'panel stack' }, h('div', { class: 'row between' }, h('b', null, pr.l), h('span', { class: 'badge' }, pr.ops.length + ' operações')), h('p', null, pr.d), h('p', { class: 'note' }, h('b', null, 'No jogo: '), pr.game)));
        });
        box.appendChild(links(['desempenho', 'Escolher um perfil'], ['dpi', 'DPI'], ['hud9', 'HUD']));
      }
    }
  });
})();
