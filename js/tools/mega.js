/* FERRAMENTAS DA MEGA ATUALIZAÇÃO — Calibrar, Comparar, Minhas sensibilidades, Evolução, DPI, Estilo de jogo e Guia de capa.
 * Só Free Fire (escala 0–200). Tudo fica no armazenamento local do aparelho.
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function sgn(n) { return n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '±0'; }
  function dateTxt(ts) { try { return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ' ' + new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }

  /* ------------------------------------------------ lista unificada (salvos + histórico) */
  function recs() {
    var seen = {}, out = [];
    J.saved.all().concat(J.history.all()).forEach(function (r) {
      if (r.type !== 'sensi' || !r.data || !r.data.values) return;
      if (seen[r.key]) return; seen[r.key] = 1;
      out.push(r);
    });
    out.forEach(function (r) { r.isSaved = !!J.saved.byKey('sensi', r.key); });
    return out;
  }
  function nameOf(r) { return r.name || r.title; }
  function modeOf(r) { var m = (r.data && r.data.meta) || {}; return m.genLabel || m.modeLabel || ''; }
  function ensureSaved(r) {
    var s = J.saved.byKey('sensi', r.key);
    if (s) return s;
    return J.saved.add({ type: 'sensi', key: r.key, title: r.title, sub: r.sub, data: r.data });
  }
  function valGrid(values, cls) {
    var g = h('div', { class: 'rec-v' + (cls ? ' ' + cls : '') });
    D.FIELDS.forEach(function (f) { g.appendChild(h('div', null, h('small', null, f.l), h('b', null, String(values[f.k])))); });
    return g;
  }
  function recSelect(list, value, onPick, label) {
    var sel = h('select', { class: 'sel', 'aria-label': label, onChange: function (e) { onPick(e.target.value); } });
    list.forEach(function (r) { sel.appendChild(h('option', { value: r.key, selected: r.key === value }, nameOf(r) + ' · ' + J.timeAgo(r.ts))); });
    return sel;
  }
  function needSensi(page) {
    page.appendChild(h('div', { class: 'empty' }, h('b', null, 'Nenhuma sensibilidade ainda'), 'Gere uma sensibilidade primeiro. Ela aparece aqui automaticamente.',
      h('div', { class: 'mt2' }, U.link('#/sensi', 'Gerar sensibilidade', 'btn sm'))));
  }
  function emptyPicker() { return h('div', { class: 'empty' }, h('b', null, 'Precisa de pelo menos duas sensibilidades'), 'Gere mais uma sensibilidade (ou use "Gerar outra") para comparar.'); }

  /* =================================================== CALIBRAR */
  J.router.add('calibrar', {
    title: 'Calibração 9.0', parent: 'menu', tab: 'menu',
    render: function (page) {
      J.append(page, U.head('Calibração 9.0', ['Calibrar ', h('em', null, 'minha sensi')],
        'Responda 8 perguntas sobre o que você sente no jogo. O app sugere no máximo 3 ajustes por rodada, graduais, e mostra o antes e o depois.'));
      var list = recs(), seed = J.store.get('calib.seed', null), cur = null, source = '';
      var ans = {}, outBox = h('div', { 'aria-live': 'polite' });
      D.CALIB_Q9.forEach(function (q) { ans[q.k] = 0; });

      function setFromRec(r) { cur = { key: r.key, title: nameOf(r), device: (r.data.meta && r.data.meta.device) || r.title, values: clone(r.data.values), data: r.data }; source = 'rec'; }
      if (seed && seed.values) { cur = { key: seed.key, title: seed.title, device: seed.device, values: clone(seed.values), data: seed.data }; source = 'rec'; }
      else if (list.length) setFromRec(list[0]);
      else { cur = { key: '', title: 'Valores informados', device: 'Valores informados', values: { geral: D.ANCHOR[0], redDot: D.ANCHOR[1], scope2x: D.ANCHOR[2], scope4x: D.ANCHOR[3], awm: D.ANCHOR[4], look: D.ANCHOR[5] }, data: null }; source = 'manual'; }

      page.appendChild(U.sec('01', 'Sensibilidade que você usa hoje'));
      var baseBox = h('div', { class: 'stack' }); page.appendChild(baseBox);
      function drawBase() {
        J.empty(baseBox);
        var tabs = [{ v: 'rec', l: 'Já gerada' }, { v: 'manual', l: 'Digitar valores' }];
        baseBox.appendChild(U.seg(tabs, source, function (v) {
          source = v;
          if (v === 'rec' && list.length) { var r = list.filter(function (x) { return !cur || x.key === cur.key; })[0] || list[0]; setFromRec(r); }
          J.empty(outBox); drawBase();
        }));
        if (source === 'rec') {
          if (!list.length) { baseBox.appendChild(h('p', { class: 'note' }, 'Você ainda não gerou nenhuma. Digite seus valores ou gere uma primeira.')); }
          else {
            baseBox.appendChild(recSelect(list, cur.key, function (k) { setFromRec(list.filter(function (r) { return r.key === k; })[0]); J.store.remove('calib.seed'); J.empty(outBox); drawBase(); }, 'Escolher sensibilidade'));
            baseBox.appendChild(h('div', { class: 'panel' }, valGrid(cur.values)));
          }
        } else {
          var grid = h('div', { class: 'in-grid' });
          D.FIELDS.forEach(function (f) {
            grid.appendChild(h('label', { class: 'ing' }, h('span', { class: 'lbl' }, f.l),
              h('input', { class: 'in', type: 'number', inputmode: 'numeric', min: 0, max: 200, step: 1, value: cur.values[f.k], 'aria-label': f.l,
                onChange: function (e) { var v = Math.round(parseFloat(e.target.value)); if (v >= 0 && v <= 200) cur.values[f.k] = v; else { e.target.value = cur.values[f.k]; J.toast('Use um valor de 0 a 200', 'warn'); } } })));
          });
          baseBox.appendChild(grid);
        }
      }
      if (!list.length && !seed) page.appendChild(h('p', { class: 'note' }, 'Dica: gere uma sensibilidade antes e ela já vem preenchida aqui.'));
      drawBase();

      page.appendChild(U.sec('02', 'Como está a sua mira?'));
      function drawQ() {
        var b = h('div', { class: 'stack' });
        D.CALIB_Q9.forEach(function (q, qi) {
          b.appendChild(h('div', { class: 'panel stack tight' }, h('b', { class: 'qq' }, (qi + 1) + '. ' + q.q),
            U.seg(D.CALIB_LEVELS, ans[q.k], function (v) { ans[q.k] = +v; J.empty(outBox); b.replaceWith(drawQ()); }, false)));
        });
        return b;
      }
      page.appendChild(drawQ());

      page.appendChild(U.btn('Ver ajustes sugeridos', { icon: 'sliders', block: true, cls: 'mt3', onClick: suggest }));
      page.appendChild(outBox);

      var useNext = true;
      function suggest() {
        var r = E.calibrate9(cur.values, ans);
        J.empty(outBox);
        var box = h('section', { class: 'panel brk res2 stack mt3' });
        box.appendChild(h('div', { class: 'kicker' }, h('b', null, '■ '), 'Ajustes sugeridos'));
        if (!r.changes.length) {
          box.appendChild(h('p', { class: 'note' }, r.notes.join(' ')));
          outBox.appendChild(box); return;
        }
        r.changes.forEach(function (c) {
          box.appendChild(h('div', { class: 'adj' }, h('div', { class: 'grow' }, h('b', null, c.l), h('small', null, c.why)),
            h('span', { class: 'mono dim' }, String(c.from)), J.icon('right', 's'), h('b', { class: 'adj-n' }, String(c.to)), h('span', { class: 'mono ' + (c.d > 0 ? 'pos' : 'neg') }, sgn(c.d))));
        });
        r.notes.forEach(function (n) { box.appendChild(h('p', { class: 'note' }, n)); });
        var ser = [{ vals: cur.values, cls: 'a', label: 'Antes' }, { vals: r.values, cls: 'b', label: 'Depois' }];
        box.appendChild(h('div', { class: 'kicker mt1' }, h('b', null, '■ '), 'Antes e depois'));
        box.appendChild(U.radar(ser)); box.appendChild(U.legend(ser));
        var tb = h('div', { class: 'cmp' }, h('div', { class: 'cmp-h' }, h('span'), h('b', null, 'Antes'), h('b', null, 'Depois'), h('b', null, 'Dif.')));
        D.FIELDS.forEach(function (f) { var d = r.values[f.k] - cur.values[f.k]; tb.appendChild(h('div', { class: 'cmp-r' }, h('span', null, f.l), h('b', { class: 'mono' }, String(cur.values[f.k])), h('b', { class: 'mono' }, String(r.values[f.k])), h('b', { class: 'mono ' + (d > 0 ? 'pos' : d < 0 ? 'neg' : 'dim') }, sgn(d)))); });
        box.appendChild(tb);
        if (r.later && r.later.length) box.appendChild(h('p', { class: 'note dim' }, 'Ficam para a próxima rodada: ' + r.later.map(function (k) { return D.FIELDS.filter(function (f) { return f.k === k; })[0].l; }).join(', ') + '.'));
        box.appendChild(U.switchRow('Usar estes ajustes nas próximas gerações', 'Guarda a sua tendência pessoal e o gerador passa a aplicá-la. Dá para desligar no gerador.', useNext, function (v) { useNext = v; }));
        box.appendChild(h('p', { class: 'note dim' }, 'Os valores só mudam no jogo quando você digita lá. O app não altera o Free Fire.'));
        box.appendChild(h('div', { class: 'row wrap' },
          U.copyBtn('Copiar ajustada', function () { return ['JHÔNATA SENSI · Free Fire · escala 0–200 · calibrada', ''].concat(E.sensiLines(r.values)).join('\n'); }, { cls: 'grow', msg: 'Sensibilidade ajustada copiada' }),
          U.btn('Aplicar e salvar', { icon: 'check', onClick: function () { apply(r); } })));
        outBox.appendChild(box);
        if (outBox.scrollIntoView) outBox.scrollIntoView({ behavior: J.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
      }
      function apply(r) {
        var meta = Object.assign({ game: D.GAME, scale: 200, device: cur.device, hz: 0, ram: 0, modeLabel: 'Calibração', purposeLabel: 'Ajuste pessoal', styleLabel: '' }, cur.data && cur.data.meta ? clone(cur.data.meta) : {});
        meta.scale = 200; meta.calibrated = true;
        var item = { type: 'sensi', key: J.hash(JSON.stringify(r.values) + cur.device + 'calib' + Date.now()), title: cur.device + ' · Calibrada', sub: 'Ajustada por você',
          data: { input: cur.data && cur.data.input ? clone(cur.data.input) : null, device: cur.data && cur.data.device ? clone(cur.data.device) : { name: cur.device }, values: clone(r.values), meta: meta } };
        J.saved.add(item); J.history.add(item);
        if (useNext) J.calibBias.add(r.changes);
        var log = J.store.get('calib.log', []); log.unshift({ ts: Date.now(), device: cur.device, title: cur.title, changes: r.changes.map(function (c) { return { k: c.k, d: c.d }; }), before: clone(cur.values), after: clone(r.values), ans: clone(ans) }); J.store.set('calib.log', log.slice(0, 30));
        J.store.remove('calib.seed');
        J.toast('Nova versão salva em Minhas sensibilidades', 'ok', 2800);
        J.router.go('minhas');
      }
      var nlog = J.store.get('calib.log', []).length;
      if (nlog) {
        page.appendChild(h('p', { class: 'note dim mt2' }, 'Você já calibrou ' + nlog + (nlog === 1 ? ' vez.' : ' vezes.')));
        var hist = J.store.get('calib.log', []).filter(function (x) { return x.before && x.after; }).slice(0, 6);
        if (hist.length) {
          page.appendChild(U.sec('', 'Histórico de calibrações'));
          hist.forEach(function (x) {
            var rows = D.FIELDS.map(function (f) { var d = x.after[f.k] - x.before[f.k]; return h('div', { class: 'cmp-r' }, h('span', null, f.l), h('b', { class: 'mono' }, String(x.before[f.k])), h('b', { class: 'mono' }, String(x.after[f.k])), h('b', { class: 'mono ' + (d > 0 ? 'pos' : d < 0 ? 'neg' : 'dim') }, sgn(d))); });
            page.appendChild(h('div', { class: 'mt1' }, U.fold(dateTxt(x.ts) + ' · ' + (x.title || x.device), h('div', { class: 'cmp' }, [h('div', { class: 'cmp-h' }, h('span'), h('b', null, 'Antes'), h('b', null, 'Depois'), h('b', null, 'Dif.'))].concat(rows)), false)));
          });
        }
        if (J.calibBias.any()) page.appendChild(h('div', { class: 'row mt1' }, U.btn('Zerar minha calibração', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () { J.confirm('Zerar a calibração?', 'O gerador volta a usar só o cálculo do app. Suas sensibilidades salvas não mudam.', 'Zerar', true).then(function (ok) { if (ok) { J.calibBias.clear(); J.toast('Calibração zerada'); J.router.render(); } }); } })));
      }
    }
  });

  /* =================================================== COMPARAR */
  J.router.add('comparar', {
    title: 'Comparar', parent: 'menu', tab: 'menu',
    render: function (page, ctx) {
      J.append(page, U.head('Lado a lado', ['Comparar ', h('em', null, 'sensi')], 'Escolha duas sensibilidades salvas ou geradas e veja o que aumentou e o que diminuiu.'));
      var list = recs();
      if (list.length < 2) { page.appendChild(emptyPicker()); page.appendChild(h('div', { class: 'row mt2' }, U.link('#/sensi', 'Gerar sensibilidade', 'btn sm'))); return; }
      var ka = ctx.query.a && list.some(function (r) { return r.key === ctx.query.a; }) ? ctx.query.a : list[0].key;
      var kb = ctx.query.b && list.some(function (r) { return r.key === ctx.query.b; }) ? ctx.query.b : list[1].key;
      var host = h('div', { class: 'stack mt2', 'aria-live': 'polite' });
      page.appendChild(U.field('Configuração A', recSelect(list, ka, function (k) { ka = k; draw(); }, 'Configuração A')));
      page.appendChild(U.field('Configuração B', recSelect(list, kb, function (k) { kb = k; draw(); }, 'Configuração B')));
      page.appendChild(h('div', { class: 'row mt1' }, U.btn('Trocar A ↔ B', { kind: 'ghost', sm: true, icon: 'compare', onClick: function () { var t = ka; ka = kb; kb = t; J.router.go('comparar?a=' + encodeURIComponent(ka) + '&b=' + encodeURIComponent(kb), true); } })));
      page.appendChild(host);
      function get(k) { return list.filter(function (r) { return r.key === k; })[0]; }
      function draw() {
        J.empty(host);
        var a = get(ka), b = get(kb), c = E.compareRecs(a, b);
        function head(tag, r) {
          var m = r.data.meta || {};
          return h('div', { class: 'cmp-card' }, h('span', { class: 'cmp-tag' }, tag), h('b', { class: 'cmp-n' }, nameOf(r)), h('small', null, (m.device || '') + (modeOf(r) ? ' · ' + modeOf(r) : '')),
            h('small', { class: 'dim' }, dateTxt(r.ts)));
        }
        host.appendChild(h('div', { class: 'cmp-top' }, head('A', a), head('B', b)));
        if (ka === kb) host.appendChild(U.callout('warn', 'info', 'Você escolheu a mesma sensibilidade nos dois lados.'));
        if (!c.ok) { host.appendChild(U.callout('warn', 'warn', c.reason)); return; }
        host.appendChild(h('div', { class: 'cmp-sum' }, h('span', { class: 'pos' }, '▲ ' + c.up + (c.up === 1 ? ' aumentou' : ' aumentaram')), h('span', { class: 'neg' }, '▼ ' + c.down + (c.down === 1 ? ' diminuiu' : ' diminuíram')), h('span', { class: 'dim' }, '= ' + c.same + ' igual')));
        c.rows.forEach(function (r) {
          host.appendChild(h('div', { class: 'cmp-row ' + r.dir },
            h('div', { class: 'cmp-l' }, r.l),
            h('div', { class: 'cmp-vals' }, h('b', { class: 'cmp-a' }, String(r.a)), h('span', { class: 'cmp-arrow' }, r.dir === 'up' ? '▲' : r.dir === 'down' ? '▼' : '='), h('b', { class: 'cmp-b' }, String(r.b))),
            h('div', { class: 'cmp-d mono' }, r.dir === 'same' ? 'igual' : sgn(r.d) + ' ' + 'em B'),
            h('div', { class: 'cmp-bars' }, h('i', { class: 'ba', style: { width: Math.min(100, r.a / 2) + '%' } }), h('i', { class: 'bb', style: { width: Math.min(100, r.b / 2) + '%' } }))));
        });
        host.appendChild(h('p', { class: 'note dim' }, 'A diferença mostra quanto B está acima (+) ou abaixo (−) de A. Teste cada uma no treino antes de decidir.'));
        host.appendChild(h('div', { class: 'row wrap' },
          U.copyBtn('Copiar comparação', function () {
            return ['JHÔNATA SENSI · comparação (Free Fire, 0–200)', 'A: ' + nameOf(a), 'B: ' + nameOf(b), ''].concat(c.rows.map(function (r) { return r.l + ': ' + r.a + ' → ' + r.b + ' (' + sgn(r.d) + ')'; })).join('\n');
          }, { kind: 'ghost', sm: true, msg: 'Comparação copiada' }),
          U.link('#/evolucao?k=' + encodeURIComponent(kb), 'Avaliar B')));
      }
      draw();
    }
  });

  /* =================================================== MINHAS SENSIBILIDADES */
  var CATS = ['Sensi de capa', 'Sensi de X1', 'Sensi de ranqueada', 'Sensi de precisão', 'Sensi personalizada'];
  J.router.add('minhas', {
    title: 'Minhas sensi', parent: 'menu', tab: 'menu',
    render: function (page, ctx) {
      J.append(page, U.head('Seu acervo', ['Minhas ', h('em', null, 'sensibilidades')], 'Tudo o que você gerou, salvou e favoritou. Dê nome, copie, avalie e recupere uma antiga sem gerar de novo.'));
      var filter = ctx.query.f === 'fav' ? 'fav' : 'all', railHost = h('div', { class: 'mt2' }), box = h('div', { class: 'stack mt2' });
      function catOf(r) { var s0 = J.saved.byKey('sensi', r.key); return (s0 && s0.cat) || ((r.data && r.data.meta && r.data.meta.cat9) || ''); }
      page.appendChild(railHost); page.appendChild(box);
      function filtered() {
        return recs().filter(function (r) {
          var s = J.saved.byKey('sensi', r.key), fav = !!(s && s.fav);
          if (filter === 'fav') return fav;
          if (filter.indexOf('cat:') === 0) return catOf(r) === filter.slice(4);
          if (filter === 'saved') return !!s;
          if (filter === 'hist') return !s;
          return true;
        });
      }
      function rail() {
        J.empty(railHost);
        var all = recs(), fav = all.filter(function (r) { var s = J.saved.byKey('sensi', r.key); return s && s.fav; }).length, sv = all.filter(function (r) { return r.isSaved; }).length;
        var opts = [['all', 'Todas', all.length], ['fav', 'Favoritas', fav], ['saved', 'Salvas', sv], ['hist', 'Só histórico', all.length - sv]];
        var r = h('div', { class: 'rail' });
        opts.forEach(function (o) { r.appendChild(h('button', { type: 'button', class: 'chip' + (filter === o[0] ? ' on' : ''), onClick: function () { filter = o[0]; rail(); draw(); } }, o[1], h('small', null, o[2]))); });
        var cats = {}; all.forEach(function (x) { var c = catOf(x); if (c) cats[c] = (cats[c] || 0) + 1; });
        Object.keys(cats).forEach(function (c) { r.appendChild(h('button', { type: 'button', class: 'chip' + (filter === 'cat:' + c ? ' on' : ''), onClick: function () { filter = 'cat:' + c; rail(); draw(); } }, c.replace('Sensi de ', '').replace('Sensi ', ''), h('small', null, cats[c]))); });
        railHost.appendChild(r);
      }
      function draw() {
        J.empty(box);
        var list = filtered();
        if (!list.length) {
          if (!recs().length) needSensi(box);
          else box.appendChild(h('div', { class: 'empty' }, h('b', null, 'Nada neste filtro'), 'Mude o filtro acima.'));
          return;
        }
        list.forEach(function (r) { box.appendChild(card(r)); });
      }
      function card(r) {
        var s = J.saved.byKey('sensi', r.key), fav = !!(s && s.fav), m = (r.data && r.data.meta) || {}, last = J.evo.last(r.key);
        var c = h('article', { class: 'rec' + (fav ? ' fav' : '') });
        c.appendChild(h('div', { class: 'rec-h' }, h('span', { class: 'ii' }, J.icon(fav ? 'star' : 'crosshair')),
          h('div', { class: 'grow' }, h('b', null, nameOf(r)), h('small', null, (m.device || '') + ' · ' + dateTxt(r.ts))),
          h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Apagar', onClick: function () { del(r); } }, J.icon('trash'))));
        var badges = h('div', { class: 'dp-specs' });
        if (modeOf(r)) badges.appendChild(h('span', { class: 'badge red' }, modeOf(r)));
        if (m.purposeLabel) badges.appendChild(h('span', { class: 'badge' }, m.purposeLabel));
        if (catOf(r)) badges.appendChild(h('span', { class: 'badge lim' }, catOf(r)));
        if (m.dpi) badges.appendChild(h('span', { class: 'badge' }, 'DPI ' + m.dpi));
        if (m.calibrated) badges.appendChild(h('span', { class: 'badge ok' }, 'Calibrada'));
        if (!m.scale) badges.appendChild(h('span', { class: 'badge warn' }, 'escala antiga (0–100)'));
        if (last) badges.appendChild(h('span', { class: 'badge ok' }, 'nota ' + String(J.evo.score(last.r)).replace('.', ',') + '/5'));
        c.appendChild(badges);
        c.appendChild(valGrid(r.data.values));
        if (s && s.note) c.appendChild(h('p', { class: 'note' }, J.icon('edit', 's'), ' ', s.note));
        c.appendChild(h('div', { class: 'row wrap' },
          U.copyBtn('Copiar', function () { return E.sensiTextV2({ meta: Object.assign({ device: m.device || r.title, hz: 0, ram: 0, modeLabel: '', purposeLabel: '', styleLabel: '', scale: 0 }, m), variantName: (D.VARIANTS[(r.data.input && r.data.input.variant) || 0] || D.VARIANTS[0]).name }, r.data.values); }, { kind: 'ghost', sm: true, msg: 'Sensibilidade copiada' }),
          h('button', { type: 'button', class: 'ghost sm' + (fav ? ' on' : ''), 'aria-pressed': fav ? 'true' : 'false', onClick: function () { J.saved.setFav({ type: 'sensi', key: r.key, title: r.title, sub: r.sub, data: r.data }, !fav); rail(); draw(); } }, J.icon('star', 's'), fav ? 'Favorita' : 'Favoritar'),
          U.btn('Editar', { kind: 'ghost', sm: true, icon: 'edit', onClick: function () { rename(r); } }),
          U.btn('Duplicar', { kind: 'ghost', sm: true, icon: 'copy', onClick: function () { var src = ensureSaved(r), nm = ((src.name || r.title) + ' (cópia)').slice(0, 40), nk = J.hash(JSON.stringify(r.data.values) + Date.now() + Math.random()); var n = J.saved.add({ type: 'sensi', key: nk, title: r.title, sub: r.sub, data: JSON.parse(JSON.stringify(r.data)) }); J.saved.update(n.id, { name: nm, cat: src.cat || '', note: src.note || '' }); J.toast('Perfil duplicado', 'ok'); rail(); draw(); } }),
          U.link('#/evolucao?k=' + encodeURIComponent(r.key), 'Avaliar'),
          U.link('#/comparar?a=' + encodeURIComponent(r.key), 'Comparar')));
        if (!r.isSaved) c.appendChild(h('div', { class: 'row' }, U.btn('Salvar nesta lista', { sm: true, icon: 'bookmark', onClick: function () { ensureSaved(r); J.toast('Salva', 'ok'); rail(); draw(); } })));
        return c;
      }
      function rename(r) {
        var s0 = J.saved.byKey('sensi', r.key) || {};
        var inp = h('input', { class: 'in', type: 'text', maxlength: 40, value: r.name || '', placeholder: 'Ex.: Minha Sensi de Capa', 'aria-label': 'Nome da sensibilidade' });
        var sel = h('select', { class: 'sel', 'aria-label': 'Categoria' }, h('option', { value: '' }, 'Sem categoria')); CATS.forEach(function (c) { sel.appendChild(h('option', { value: c, selected: c === catOf(r) }, c)); });
        var note = h('input', { class: 'in', type: 'text', maxlength: 160, value: s0.note || '', placeholder: 'Observação (opcional)', 'aria-label': 'Observação' });
        var body = h('div', { class: 'stack' }, h('p', { class: 'note' }, 'Exemplos de nome: Minha Sensi de Capa, Minha Sensi Ranqueada, Minha Sensi X1, Minha Sensi de Precisão.'), U.field('Nome', inp), U.field('Categoria', sel), U.field('Observação', note));
        J.sheet({ title: 'Editar sensibilidade', body: body, actions: [{ label: 'Cancelar' }, { label: 'Salvar', kind: 'primary', onClick: function () {
          var nm = inp.value.trim().slice(0, 40), s = ensureSaved(r); J.saved.update(s.id, { name: nm, cat: sel.value, note: note.value.trim().slice(0, 160) }); J.toast('Salvo', 'ok'); rail(); draw();
        } }] });
        setTimeout(function () { try { inp.focus(); } catch (e) { /* ignore */ } }, 80);
      }
      function del(r) {
        J.confirm('Apagar esta sensibilidade?', nameOf(r) + ' sai das salvas e do histórico. As avaliações dela também.', 'Apagar', true).then(function (ok) {
          if (!ok) return;
          var s = J.saved.byKey('sensi', r.key); if (s) J.saved.remove(s.id);
          J.history.all().filter(function (x) { return x.type === 'sensi' && x.key === r.key; }).forEach(function (x) { J.history.remove(x.id); });
          J.evo.remove(r.key); rail(); draw();
        });
      }
      rail(); draw();
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/comparar', 'Comparar duas', 'btn sm'), U.link('#/evolucao', 'Evolução da sensi'), U.link('#/sensi', 'Gerar nova')));
      var off = J.bus.on('saved', function () { rail(); draw(); });
      return off;
    }
  });

  /* =================================================== EVOLUÇÃO DA SENSI */
  J.router.add('evolucao', {
    title: 'Evolução', parent: 'menu', tab: 'menu',
    render: function (page, ctx) {
      J.append(page, U.head('Como está indo', ['Evolução da ', h('em', null, 'sensi')], 'Anote como a sensibilidade está funcionando nas partidas. O app guarda cada avaliação e compara as suas configurações.'));
      var list = recs();
      if (!list.length) { needSensi(page); return; }
      var key = ctx.query.k && list.some(function (r) { return r.key === ctx.query.k; }) ? ctx.query.k : list[0].key;
      var ratings = {}; D.EVO_CRIT.forEach(function (c) { ratings[c.k] = 3; });
      var note = '', host = h('div', { class: 'stack' });
      page.appendChild(U.sec('01', 'Qual sensibilidade?'));
      page.appendChild(recSelect(list, key, function (k) { key = k; draw(); }, 'Escolher sensibilidade'));
      page.appendChild(host);
      var tableHost = h('div', { class: 'stack' });
      page.appendChild(U.sec('03', 'Comparar resultados')); page.appendChild(tableHost);

      function draw() {
        J.empty(host);
        var r = list.filter(function (x) { return x.key === key; })[0];
        host.appendChild(h('div', { class: 'panel' }, valGrid(r.data.values)));
        host.appendChild(U.sec('02', 'Sua avaliação (1 a 5)'));
        var pan = h('div', { class: 'panel stack' });
        D.EVO_CRIT.forEach(function (c) {
          var rg = U.range({ label: c.l, min: 1, max: 5, step: 1, value: ratings[c.k], fmt: function (v) { return v + '/5'; }, onInput: function (v) { ratings[c.k] = v; } });
          pan.appendChild(rg.el);
        });
        var inp = h('input', { class: 'in', type: 'text', maxlength: 200, placeholder: 'Observação (opcional)', 'aria-label': 'Observação', value: note, onInput: function (e) { note = e.target.value; } });
        pan.appendChild(inp);
        pan.appendChild(U.btn('Registrar avaliação', { icon: 'check', block: true, onClick: function () {
          if (J.evo.add(key, clone(ratings), note)) { J.toast('Avaliação registrada', 'ok'); note = ''; draw(); drawTable(); } else J.toast('Não foi possível salvar. Armazenamento cheio?', 'warn');
        } }));
        host.appendChild(pan);
        var hist = J.evo.of(key);
        if (hist.length) {
          host.appendChild(h('div', { class: 'kicker mt2' }, h('b', null, '■ '), 'Avaliações desta sensibilidade'));
          hist.slice(0, 8).forEach(function (e, i) {
            var prev = hist[i + 1], diff = prev ? Math.round((J.evo.score(e.r) - J.evo.score(prev.r)) * 10) / 10 : null;
            host.appendChild(h('div', { class: 'evo-r' }, h('div', { class: 'grow' }, h('b', null, 'Nota ' + String(J.evo.score(e.r)).replace('.', ',') + '/5'), h('small', null, dateTxt(e.ts) + (e.note ? ' · ' + e.note : ''))),
              diff != null && diff !== 0 ? h('span', { class: 'mono ' + (diff > 0 ? 'pos' : 'neg') }, (diff > 0 ? '▲ +' : '▼ ') + String(diff).replace('.', ',')) : null));
          });
        }
      }
      function drawTable() {
        J.empty(tableHost);
        var rated = list.filter(function (r) { return J.evo.last(r.key); });
        if (rated.length < 1) { tableHost.appendChild(h('p', { class: 'note' }, 'Avalie pelo menos uma sensibilidade para ver aqui.')); return; }
        rated.sort(function (a, b) { return J.evo.score(J.evo.last(b.key).r) - J.evo.score(J.evo.last(a.key).r); });
        rated.forEach(function (r, i) {
          var e = J.evo.last(r.key);
          var row = h('div', { class: 'panel stack tight' }, h('div', { class: 'row between' }, h('b', null, (i === 0 && rated.length > 1 ? '🏆 ' : '') + nameOf(r)), h('b', { class: 'mono' }, String(J.evo.score(e.r)).replace('.', ',') + '/5')));
          D.EVO_CRIT.forEach(function (c) { row.appendChild(h('div', { class: 'evo-b' }, h('span', null, c.l), h('span', { class: 'meter' }, h('i', { style: { width: (e.r[c.k] / 5 * 100) + '%' } })), h('b', { class: 'mono' }, String(e.r[c.k])))); });
          tableHost.appendChild(row);
        });
        if (rated.length >= 2) tableHost.appendChild(h('div', { class: 'row' }, U.link('#/comparar?a=' + encodeURIComponent(rated[1].key) + '&b=' + encodeURIComponent(rated[0].key), 'Comparar os números das duas melhores', 'btn sm')));
      }
      draw(); drawTable();
    }
  });

  /* =================================================== DPI */
  J.router.add('dpi', {
    title: 'DPI', parent: 'menu', tab: 'menu',
    render: function (page) {
      J.append(page, U.head('Configuração de DPI', ['Meu ', h('em', null, 'DPI')], 'Informe o DPI (densidade da tela) que o seu celular usa. O gerador usa isso como um fator pequeno e estimado.'));
      page.appendChild(U.callout('warn', 'info', h('b', null, 'DPI não é a sensibilidade do Free Fire. '), 'São configurações diferentes. O DPI muda o tamanho dos elementos na tela e pode influenciar a sensação de controle, mas não garante capa nem resultado.'));
      var cur = J.dpiCfg.get(), dev = E.lastState();
      var effHost = h('div', { class: 'mt2' });
      var inp = h('input', { class: 'in', type: 'number', inputmode: 'numeric', min: D.DPI.min, max: D.DPI.max, step: 1, value: cur || '', placeholder: 'Ex.: 420', 'aria-label': 'DPI do aparelho' });
      page.appendChild(U.sec('01', 'DPI que você usa hoje'));
      page.appendChild(U.field('DPI (' + D.DPI.min + ' a ' + D.DPI.max + ')', inp, 'Está em Configurações do Android, Opções do desenvolvedor, "Menor largura" (dp), ou "Tamanho da tela". Se não souber, deixe em branco.'));
      page.appendChild(U.chipRow(D.DPI.presets.map(function (v) { return { v: v, l: String(v) }; }), cur, function (v) { inp.value = v; save(); drawEff(); }));
      page.appendChild(h('div', { class: 'row wrap mt2' },
        U.btn('Salvar DPI', { icon: 'check', onClick: function () { save(true); } }),
        U.btn('Remover', { kind: 'ghost', icon: 'trash', onClick: function () { J.dpiCfg.clear(); inp.value = ''; cur = 0; J.toast('DPI removido'); drawEff(); } })));
      function save(show) {
        var v = Math.round(parseFloat(inp.value));
        if (!(v >= D.DPI.min && v <= D.DPI.max)) { J.toast('Digite um DPI entre ' + D.DPI.min + ' e ' + D.DPI.max, 'warn', 3000); return; }
        J.dpiCfg.set(v); cur = v; if (show) J.toast('DPI salvo: ' + v, 'ok');
        var hs = J.store.get('dpi.hist', []); if (!hs[0] || hs[0].dpi !== v) { hs.unshift({ ts: Date.now(), dpi: v, device: dev ? dev.name : '' }); J.store.set('dpi.hist', hs.slice(0, 30)); }
        drawEff(); drawHist();
      }
      inp.addEventListener('change', function () { if (inp.value) save(true); });
      page.appendChild(effHost);
      function drawEff() {
        J.empty(effHost);
        var v = J.dpiCfg.get();
        effHost.appendChild(U.sec('02', 'O que o app faz com ele'));
        if (!v) { effHost.appendChild(h('p', { class: 'note' }, 'Sem DPI informado, o cálculo ignora este fator.')); }
        else if (!dev) { effHost.appendChild(h('p', { class: 'note' }, 'Escolha um aparelho no gerador para ver o efeito estimado.')); }
        else {
          var pr = E.profile(dev), ref = Math.round(pr.ppi * 0.95), eff = J.clamp(3.2 * Math.log(v / ref) / Math.LN2, -D.DPI.maxEffect, D.DPI.maxEffect);
          effHost.appendChild(h('div', { class: 'panel' }, U.kv([['Aparelho', dev.name], ['Densidade estimada da tela', '~' + ref + ' (estimativa)'], ['Seu DPI', String(v)], ['Efeito na Geral (estimado)', sgn(Math.round(eff * 10) / 10).replace('.', ',') + ' pontos']])));
        }
        effHost.appendChild(h('ul', { class: 'bul mt1' },
          h('li', null, 'O efeito é pequeno (no máximo ±' + D.DPI.maxEffect + ' pontos na Geral) e identificado como estimativa.'),
          h('li', null, 'O app ', h('b', null, 'não altera'), ' o DPI do aparelho e não executa comandos.'),
          h('li', null, 'Se mudar o DPI, gere a sensibilidade de novo e teste no treino.')));
        effHost.appendChild(h('div', { class: 'row mt2' }, U.link('#/sensi', 'Gerar sensibilidade', 'btn sm')));
      }
      var histHost = h('div', { class: 'stack' }); page.appendChild(histHost);
      function effOf(v) { if (!dev) return null; var pr = E.profile(dev), ref = Math.round(pr.ppi * 0.95); return J.clamp(3.2 * Math.log(v / ref) / Math.LN2, -D.DPI.maxEffect, D.DPI.maxEffect); }
      function drawHist() {
        J.empty(histHost); var hs = J.store.get('dpi.hist', []);
        histHost.appendChild(U.sec('03', 'Histórico de DPI'));
        if (!hs.length) { histHost.appendChild(h('p', { class: 'note' }, 'Cada DPI que você salvar fica registrado aqui, com a data. Dá para voltar a um valor anterior.')); return; }
        var t = h('div', { class: 'cmp' }, h('div', { class: 'cmp-h' }, h('span'), h('b', null, 'DPI'), h('b', null, 'Efeito'), h('b', null, '')));
        hs.slice(0, 8).forEach(function (x, i) {
          var ef = effOf(x.dpi), prev = hs[i + 1], d = prev ? x.dpi - prev.dpi : 0;
          t.appendChild(h('div', { class: 'cmp-r' }, h('span', null, dateTxt(x.ts) + (prev ? ' · ' + sgn(d) : '')), h('b', { class: 'mono' }, String(x.dpi)), h('b', { class: 'mono' }, ef == null ? '—' : sgn(Math.round(ef * 10) / 10).replace('.', ',')),
            h('button', { type: 'button', class: 'ghost sm', onClick: function () { inp.value = x.dpi; save(true); } }, 'Usar')));
        });
        histHost.appendChild(t);
        histHost.appendChild(h('p', { class: 'note dim' }, 'Efeito = quanto o app soma na Geral para esse DPI no aparelho escolhido (estimativa, no máximo ±' + D.DPI.maxEffect + '). Compare dois valores olhando as duas linhas.'));
        histHost.appendChild(U.btn('Limpar histórico de DPI', { kind: 'ghost', sm: true, icon: 'trash', onClick: function () { J.store.remove('dpi.hist'); drawHist(); } }));
      }
      drawEff(); drawHist();
    }
  });

  /* =================================================== MEU ESTILO DE JOGO */
  J.router.add('estilo', {
    title: 'Estilo de jogo', parent: 'menu', tab: 'menu',
    render: function (page) {
      J.append(page, U.head('Seu jeito de jogar', ['Meu estilo de ', h('em', null, 'jogo')], 'Nem todo mundo joga igual. Informe quantos dedos usa e como gosta de jogar: o gerador usa isso como fator extra.'));
      var cfg = J.playerCfg.get(), host = h('div', { class: 'stack' }); page.appendChild(host);
      function draw() {
        J.empty(host);
        host.appendChild(U.sec('01', 'Quantos dedos você usa?'));
        host.appendChild(U.seg([2, 3, 4, 5].map(function (n) { return { v: n, l: n + ' dedos' }; }), cfg.fingers, function (v) { cfg.fingers = +v; draw(); }));
        host.appendChild(h('p', { class: 'note' }, cfg.fingers ? D.FINGERS[cfg.fingers].desc : 'Escolha uma opção. Sem escolha, o gerador não usa este fator.'));
        host.appendChild(U.sec('02', 'Como você joga? (pode marcar mais de uma)'));
        var chips = h('div', { class: 'chips' });
        Object.keys(D.PLAYSTYLES).forEach(function (k) {
          var on = cfg.tags.indexOf(k) > -1;
          chips.appendChild(h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onClick: function () { cfg.tags = on ? cfg.tags.filter(function (t) { return t !== k; }) : cfg.tags.concat(k); draw(); } }, D.PLAYSTYLES[k].label));
        });
        host.appendChild(chips);
        if (cfg.tags.indexOf('puxada') > -1 && cfg.tags.indexOf('controle') > -1) host.appendChild(h('p', { class: 'note' }, 'Puxada rápida e controle de mira puxam para lados opostos e se compensam. Tudo bem: escolha o que mais combina com você.'));
        host.appendChild(h('div', { class: 'row wrap mt2' },
          U.btn('Salvar meu estilo', { icon: 'check', onClick: function () { J.playerCfg.set(cfg); J.toast('Estilo de jogo salvo', 'ok'); } }),
          U.btn('Limpar', { kind: 'ghost', icon: 'trash', onClick: function () { J.playerCfg.clear(); cfg = J.playerCfg.get(); J.toast('Estilo limpo'); draw(); } })));
        host.appendChild(h('p', { class: 'note dim' }, 'Os ajustes são pequenos e estimados. Eles somam à conta do aparelho e do modo de geração, e aparecem em "Como chegamos nesses valores".'));
        host.appendChild(h('div', { class: 'row mt2' }, U.link('#/sensi', 'Gerar sensibilidade', 'btn sm'), U.link('#/hud', 'Personalizar HUD')));
      }
      draw();
    }
  });

  /* =================================================== GUIA DE CAPA */
  J.router.add('guia', {
    title: 'Guia de capa', parent: 'menu', tab: 'menu',
    render: function (page) {
      J.append(page, U.head('Aprenda a ajustar', ['Guia de ', h('em', null, 'capa')], 'Explicações simples para melhorar o controle da mira, passo a passo.'));
      var box = h('div', { class: 'stack mt2' });
      D.GUIDE.forEach(function (g, i) {
        var ul = h('ul', { class: 'bul' }); g.p.forEach(function (t) { ul.appendChild(h('li', null, t)); });
        box.appendChild(U.fold((i + 1) + '. ' + g.t, ul, i === 0));
      });
      page.appendChild(box);
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/calibrar', 'Calibrar minha sensi', 'btn sm'), U.link('#/evolucao', 'Evolução da sensi')));
    }
  });
})();
