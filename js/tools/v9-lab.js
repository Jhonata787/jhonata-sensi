/* LABORATÓRIO 9.0 — JHÔNATA SENSI LAB, Teste de toque, Comparar aparelhos e Treinamento de capa.
 * O LAB compara duas configurações e guarda experimentos. Ele não calcula a "sensibilidade perfeita".
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data, X = J.util;

  /* =========================================================== SENSI LAB */
  function labStore() { var s = J.store.get('lab', null); return s && Array.isArray(s.items) ? s : { items: [] }; }
  J.router.add('lab', {
    title: 'Sensi LAB', parent: 'c-lab', tab: 'c-lab',
    render: function (page, ctx) {
      J.append(page, U.head('Laboratório', ['SENSI ', h('em', null, 'LAB')], 'Compare duas configurações, mexa valor por valor, salve o experimento e dê uma nota depois de jogar.'));
      var tab = ctx.query.aba === 'hist' ? 'hist' : 'exp';
      page.appendChild(U.seg([{ v: 'exp', l: 'Experimento' }, { v: 'hist', l: 'Meus experimentos' }], tab, function (v) { J.router.go('lab' + (v === 'hist' ? '?aba=hist' : ''), true); }));
      var host = h('div', { class: 'stack mt2' }); page.appendChild(host);
      var loadId = ctx.query.id || '';
      if (tab === 'hist') histTab(host); else expTab(host, loadId);
    }
  });

  function expTab(host, loadId) {
    var list = X.recs(), L = labStore(), cur = null;
    if (loadId) cur = L.items.filter(function (x) { return x.id === loadId; })[0] || null;
    var baseRec = cur ? list.filter(function (r) { return r.key === cur.baseKey; })[0] : null;
    var S = { a: null, b: null, baseKey: '', name: cur ? cur.name : '', note: cur ? cur.note : '', id: cur ? cur.id : '', device: cur ? cur.device : '' };
    if (cur) { S.a = cur.a; S.b = cur.b; S.baseKey = cur.baseKey || ''; }
    else if (list.length) { S.a = X.vals(list[0].data.values); S.b = X.vals(list[0].data.values); S.baseKey = list[0].key; S.device = (list[0].data.meta || {}).device || ''; }
    else { var d = D.ANCHOR; S.a = { geral: d[0], redDot: d[1], scope2x: d[2], scope4x: d[3], awm: d[4], look: d[5] }; S.b = X.clone(S.a); }
    if (!list.length && !cur) host.appendChild(U.callout('', 'info', 'Você ainda não gerou uma sensibilidade, então o LAB começou dos valores de referência do app. ', U.link('#/sensi', 'Gerar a minha')));
    host.appendChild(U.sec('01', 'Ponto de partida (A)'));
    if (list.length) host.appendChild(X.recSelect(list, baseRec ? baseRec.key : S.baseKey, function (r) { S.a = X.vals(r.data.values); S.b = X.vals(r.data.values); S.baseKey = r.key; S.device = (r.data.meta || {}).device || ''; S.id = ''; draw(); }, 'Sensibilidade A'));
    var body = h('div', { class: 'stack mt2' }); host.appendChild(body);
    var sliders = {}, chartBox = h('div', { class: 'panel stack' }), infoBox = h('div', { class: 'stack' });

    function draw() {
      J.empty(body);
      body.appendChild(U.sec('02', 'Mexa em B'));
      var pan = h('div', { class: 'panel stack' });
      D.FIELDS.forEach(function (f) {
        var r = U.range({ label: f.l + '  ·  A ' + S.a[f.k], min: 0, max: 200, value: S.b[f.k], onInput: function (v) { S.b[f.k] = v; refresh(); } });
        sliders[f.k] = r; pan.appendChild(r.el);
      });
      pan.appendChild(h('div', { class: 'row wrap' },
        U.btn('B −3', { kind: 'ghost', sm: true, onClick: function () { shift(-3); } }), U.btn('B +3', { kind: 'ghost', sm: true, onClick: function () { shift(3); } }),
        U.btn('B = A', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () { S.b = X.clone(S.a); sync(); } }),
        U.btn('Trocar A ↔ B', { kind: 'ghost', sm: true, icon: 'compare', onClick: function () { var t = S.a; S.a = S.b; S.b = t; draw(); } })));
      body.appendChild(pan);
      body.appendChild(U.sec('03', 'Comparação'));
      body.appendChild(chartBox); body.appendChild(infoBox);
      body.appendChild(U.sec('04', 'Salvar'));
      var nm = X.input({ label: 'Nome do experimento', value: S.name, ph: 'Ex.: Capa mais solta', max: 40, onInput: function (e) { S.name = e.target.value; } });
      var nt = X.input({ label: 'Observação', value: S.note, ph: 'O que você quer testar (opcional)', max: 160, onInput: function (e) { S.note = e.target.value; } });
      body.appendChild(h('div', { class: 'panel stack' }, U.field('Nome', nm), U.field('Observação', nt),
        h('div', { class: 'row wrap' }, U.btn(S.id ? 'Salvar nova versão' : 'Salvar experimento', { icon: 'check', onClick: save }),
          U.copyBtn('Copiar B', function () { return ['JHÔNATA SENSI LAB · B', ''].concat(E.sensiLines(S.b)).join('\n'); }, { kind: 'ghost', msg: 'Valores de B copiados' }),
          U.btn('Salvar B como sensi', { kind: 'ghost', icon: 'star', onClick: function () { X.saveSensi(S.b, (S.name || 'Experimento') + ' · LAB', 'Do laboratório', baseRec || (list[0] && list[0].key === S.baseKey ? list[0] : null)); J.toast('Salva em Minhas sensibilidades', 'ok'); } }))));
      body.appendChild(h('p', { class: 'note dim' }, 'O LAB mostra a diferença entre A e B e avisa sobre ordem e proporção. Quem decide é o seu treino: jogue com cada uma e avalie em Meus experimentos.'));
      refresh();
    }
    function shift(d) { D.FIELDS.forEach(function (f) { S.b[f.k] = J.clamp(S.b[f.k] + d, 0, 200); }); sync(); }
    function sync() { D.FIELDS.forEach(function (f) { sliders[f.k].set(S.b[f.k]); }); refresh(); }
    function refresh() {
      J.empty(chartBox); J.empty(infoBox);
      var ser = [{ vals: S.a, cls: 'a', label: 'A' }, { vals: S.b, cls: 'b', label: 'B' }];
      chartBox.appendChild(U.radar(ser)); chartBox.appendChild(U.legend(ser)); chartBox.appendChild(U.duoBars(S.a, S.b, 'A', 'B'));
      var diff = E.diffVals(S.a, S.b), up = diff.filter(function (d) { return d.d > 0; }).length, dn = diff.filter(function (d) { return d.d < 0; }).length;
      var t = h('div', { class: 'cmp' }, h('div', { class: 'cmp-h' }, h('span'), h('b', null, 'A'), h('b', null, 'B'), h('b', null, 'Dif.')));
      diff.forEach(function (d) { t.appendChild(h('div', { class: 'cmp-r' }, h('span', null, d.l), h('b', { class: 'mono' }, String(d.a)), h('b', { class: 'mono' }, String(d.b)), h('b', { class: 'mono ' + (d.d > 0 ? 'pos' : d.d < 0 ? 'neg' : 'dim') }, X.sgn(d.d)))); });
      infoBox.appendChild(t);
      infoBox.appendChild(h('p', { class: 'note' }, up || dn ? 'B tem ' + up + (up === 1 ? ' campo acima' : ' campos acima') + ' e ' + dn + (dn === 1 ? ' abaixo' : ' abaixo') + ' de A.' : 'B é igual a A.'));
      var an = E.analyze(S.b, { tags: J.playerCfg.get().tags });
      infoBox.appendChild(h('div', { class: 'two' }, U.gauge(an.coherence, 'Coerência de B', 'Ordem entre as miras', an.coherence >= 85 ? 'ok' : an.coherence >= 65 ? 'warn' : ''),
        h('div', { class: 'stack tight' }, an.flags.slice(0, 2).map(function (f) { return h('p', { class: 'note' }, f.t); }))));
    }
    function save() {
      var L2 = labStore(), now = Date.now(), ex = S.id ? L2.items.filter(function (x) { return x.id === S.id; })[0] : null;
      var name = (S.name || '').trim() || 'Experimento ' + (L2.items.length + 1);
      if (ex) {
        ex.vers = ex.vers || []; ex.vers.unshift({ ts: ex.ts, b: ex.b }); ex.vers = ex.vers.slice(0, 10);
        ex.name = name; ex.note = (S.note || '').slice(0, 160); ex.a = X.vals(S.a); ex.b = X.vals(S.b); ex.ts = now;
      } else {
        S.id = J.uid(); L2.items.unshift({ id: S.id, ts: now, name: name, note: (S.note || '').slice(0, 160), a: X.vals(S.a), b: X.vals(S.b), baseKey: S.baseKey, device: S.device, rating: 0, fav: false, vers: [] });
      }
      L2.items = L2.items.slice(0, 80);
      if (J.store.set('lab', L2)) { J.toast(ex ? 'Nova versão salva' : 'Experimento salvo', 'ok'); draw(); } else J.toast('Armazenamento cheio', 'warn');
    }
    draw();
  }

  function histTab(host) {
    var L = labStore(), filter = 'all';
    host.appendChild(U.seg([{ v: 'all', l: 'Todos' }, { v: 'fav', l: 'Favoritos' }], filter, function (v) { filter = v; draw(); }));
    var box = h('div', { class: 'stack mt2' }); host.appendChild(box);
    function save() { J.store.set('lab', L); draw(); }
    function draw() {
      J.empty(box);
      J.$$('.seg button', host).forEach(function (b, i) { var on = (i === 0) === (filter === 'all'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var items = L.items.filter(function (x) { return filter === 'all' || x.fav; });
      if (!items.length) { box.appendChild(h('div', { class: 'empty' }, h('b', null, filter === 'fav' ? 'Nenhum favorito' : 'Nenhum experimento'), 'Crie um no LAB e salve para ele aparecer aqui.', h('div', { class: 'mt2' }, U.link('#/lab', 'Abrir o LAB', 'btn sm')))); return; }
      items.forEach(function (x) {
        var c = h('article', { class: 'rec' + (x.fav ? ' fav' : '') });
        c.appendChild(h('div', { class: 'rec-h' }, h('span', { class: 'ii' }, J.icon(x.fav ? 'star' : 'flask')), h('div', { class: 'grow' }, h('b', null, x.name), h('small', null, X.dateTxt(x.ts) + (x.device ? ' · ' + x.device : ''))),
          h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Apagar experimento', onClick: function () { J.confirm('Apagar este experimento?', x.name, 'Apagar', true).then(function (ok) { if (ok) { L.items = L.items.filter(function (y) { return y.id !== x.id; }); save(); } }); } }, J.icon('trash'))));
        if (x.note) c.appendChild(h('p', { class: 'note' }, x.note));
        c.appendChild(h('div', { class: 'two' }, h('div', null, h('small', { class: 'lbl' }, 'A'), X.valGrid(x.a)), h('div', null, h('small', { class: 'lbl' }, 'B'), X.valGrid(x.b))));
        c.appendChild(h('div', { class: 'row between wrap' }, h('small', { class: 'lbl' }, 'Sua nota depois de jogar'), X.stars(x.rating || 0, function (n) { x.rating = n; save(); })));
        c.appendChild(h('div', { class: 'row wrap' },
          U.link('#/lab?id=' + x.id, 'Restaurar no LAB'),
          h('button', { type: 'button', class: 'ghost sm' + (x.fav ? ' on' : ''), 'aria-pressed': x.fav ? 'true' : 'false', onClick: function () { x.fav = !x.fav; save(); } }, J.icon('star', 's'), x.fav ? 'Favorito' : 'Favoritar'),
          U.copyBtn('Copiar B', function () { return ['JHÔNATA SENSI LAB · ' + x.name, ''].concat(E.sensiLines(x.b)).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Valores de B copiados' })));
        if (x.vers && x.vers.length) c.appendChild(U.fold('Versões anteriores (' + x.vers.length + ')', x.vers.map(function (v, i) {
          return h('div', { class: 'stack tight' }, h('small', { class: 'dim' }, X.dateTxt(v.ts)), X.valGrid(v.b),
            U.btn('Voltar para esta versão', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () { x.vers.unshift({ ts: x.ts, b: x.b }); x.b = X.vals(v.b); x.ts = Date.now(); x.vers.splice(i + 1, 1); x.vers = x.vers.slice(0, 10); save(); J.toast('Versão restaurada', 'ok'); } }));
        })));
        box.appendChild(c);
      });
    }
    draw();
  }

  /* =========================================================== TESTE DE TOQUE */
  J.router.add('toque', {
    title: 'Teste de toque', parent: 'c-lab', tab: 'c-lab',
    render: function (page) {
      J.append(page, U.head('Seu toque', ['Teste de ', h('em', null, 'toque')], 'Toque, arraste e use vários dedos na área abaixo para ver o que o navegador enxerga.'));
      var area = h('div', { class: 'touch', tabindex: '0', role: 'application', 'aria-label': 'Área de teste de toque' }), cv = h('canvas', { class: 'touch-cv' }), hint = h('div', { class: 'touch-hint' }, 'Toque aqui');
      area.appendChild(cv); area.appendChild(hint); page.appendChild(h('div', { class: 'mt2' }, area));
      var live = h('div', { class: 'stat-grid mt1' }); page.appendChild(live);
      var cx = cv.getContext('2d'), ptrs = {}, st = { max: 0, taps: 0, evts: 0, t0: 0, rate: 0, speed: 0, type: '-', pressure: null, w: null, h: null, coal: 0 }, colors = ['#ff4650', '#3ecf8e', '#6aa7ff', '#f2b134', '#b093ff', '#ff8fd0', '#5fd4ff'];
      var ctr = 0, raf = 0, evCount = 0, evT = performance.now();
      function size() { var r = area.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); cv.width = r.width * d; cv.height = r.height * d; cx.setTransform(d, 0, 0, d, 0, 0); }
      size(); var ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(area);
      function pos(e) { var r = area.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      function fade() { cx.fillStyle = 'rgba(0,0,0,.0)'; }
      area.addEventListener('pointerdown', function (e) {
        e.preventDefault(); try { area.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
        hint.classList.add('hide'); var p = pos(e), c = colors[ctr++ % colors.length];
        ptrs[e.pointerId] = { x: p[0], y: p[1], c: c, t: performance.now(), px: p[0], py: p[1] };
        var n = Object.keys(ptrs).length; if (n > st.max) st.max = n; st.taps++; st.type = e.pointerType || '-';
        cx.fillStyle = c; cx.beginPath(); cx.arc(p[0], p[1], 14, 0, 6.283); cx.fill(); paint();
      });
      area.addEventListener('pointermove', function (e) {
        var q = ptrs[e.pointerId]; if (!q) return; e.preventDefault();
        var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; if (!evs.length) evs = [e]; st.coal = Math.max(st.coal, evs.length);
        evs.forEach(function (ev) {
          var p = pos(ev); cx.strokeStyle = q.c; cx.lineWidth = 5; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(q.x, q.y); cx.lineTo(p[0], p[1]); cx.stroke();
          var now = performance.now(), dt = Math.max(1, now - q.t); st.speed = Math.round(Math.hypot(p[0] - q.x, p[1] - q.y) / dt * 1000); q.x = p[0]; q.y = p[1]; q.t = now;
        });
        evCount++; st.type = e.pointerType || '-';
        if (e.pressure > 0 && e.pressure !== 0.5) st.pressure = Math.round(e.pressure * 100) / 100;
        if (e.width > 1 || e.height > 1) { st.w = Math.round(e.width); st.h = Math.round(e.height); }
        if (!raf) raf = requestAnimationFrame(function () { raf = 0; paint(); });
      });
      function end(e) { delete ptrs[e.pointerId]; paint(); }
      area.addEventListener('pointerup', end); area.addEventListener('pointercancel', end);
      area.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      var iv = setInterval(function () { var now = performance.now(); st.rate = Math.round(evCount / ((now - evT) / 1000)); evCount = 0; evT = now; paint(); }, 1000);
      function paint() {
        J.empty(live);
        [['Dedos agora', Object.keys(ptrs).length], ['Máximo ao mesmo tempo', st.max], ['Toques', st.taps], ['Tipo', st.type === 'touch' ? 'toque' : st.type === 'pen' ? 'caneta' : st.type === 'mouse' ? 'mouse' : '-'],
          ['Velocidade do arrasto', st.speed ? st.speed + ' px/s' : '-'], ['Eventos por segundo', st.rate ? st.rate + '/s' : '-'], ['Pressão', st.pressure != null ? st.pressure : 'indisponível'], ['Área de contato', st.w ? st.w + '×' + st.h + ' px' : 'indisponível']]
          .forEach(function (r) { live.appendChild(h('div', { class: 'stat' }, h('b', { class: 'mono' }, String(r[1])), h('small', null, r[0]))); });
      }
      paint();
      page.appendChild(h('div', { class: 'row wrap mt2' }, U.btn('Limpar', { kind: 'ghost', icon: 'refresh', onClick: function () { cx.clearRect(0, 0, cv.width, cv.height); st.max = 0; st.taps = 0; st.speed = 0; hint.classList.remove('hide'); paint(); } }),
        U.copyBtn('Copiar resultado', function () {
          return ['JHÔNATA SENSI · teste de toque (medido pelo navegador)', 'Máximo de dedos ao mesmo tempo: ' + st.max, 'Toques: ' + st.taps, 'Tipo: ' + st.type, 'Eventos por segundo (navegador): ' + (st.rate || '-'), 'Pontos do navegador: ' + (navigator.maxTouchPoints || 'indisponível'), 'Pressão: ' + (st.pressure != null ? st.pressure : 'indisponível')].join('\n');
        }, { kind: 'ghost' })));
      page.appendChild(U.sec('', 'O que o navegador informa'));
      page.appendChild(h('div', { class: 'panel' }, U.kv([['Pontos de toque do aparelho', navigator.maxTouchPoints ? String(navigator.maxTouchPoints) : 'indisponível'], ['Eventos agrupados', st.coal > 1 ? 'sim (até ' + st.coal + ' por quadro)' : 'não observado'], ['Pressão', 'depende do aparelho'], ['Área de contato', 'depende do aparelho']])));
      page.appendChild(U.callout('warn', 'warn', h('b', null, 'Limites do navegador. '), 'Ele não informa a taxa real de leitura do toque do hardware, a latência do toque nem a calibração da tela. "Eventos por segundo" é o ritmo em que o navegador entrega os movimentos, que costuma acompanhar a taxa de atualização da tela. Não é a "taxa de amostragem" divulgada pelo fabricante.'));
      page.appendChild(h('p', { class: 'note dim mt1' }, 'Dica: se o máximo de dedos ficar abaixo de 4 ou 5, o jogo com 4 ou 5 dedos pode falhar neste aparelho ou navegador. Teste de novo com a tela limpa e sem capinha de borda.'));
      return function () { clearInterval(iv); if (ro) ro.disconnect(); if (raf) cancelAnimationFrame(raf); };
    }
  });

  /* =========================================================== COMPARAR APARELHOS */
  J.router.add('aparelhos', {
    title: 'Comparar aparelhos', parent: 'c-lab', tab: 'c-lab',
    render: function (page) {
      J.append(page, U.head('Dois celulares', ['Comparar ', h('em', null, 'aparelhos')], 'Escolha dois aparelhos e veja a ficha lado a lado e a sensibilidade que o app calcula para cada um.'));
      var A = E.lastState() || null, B = null, out = h('div', { class: 'stack mt2', 'aria-live': 'polite' });
      page.appendChild(U.sec('01', 'Aparelho A')); var ha = h('div'); page.appendChild(ha);
      page.appendChild(U.sec('02', 'Aparelho B')); var hb = h('div'); page.appendChild(hb);
      U.devicePicker(ha, { value: A, onChange: function (s) { A = s; draw(); } });
      U.devicePicker(hb, { value: B, onChange: function (s) { B = s; draw(); } });
      page.appendChild(out);
      function draw() {
        J.empty(out);
        if (!A || !B) { out.appendChild(h('p', { class: 'note' }, 'Escolha os dois aparelhos para ver a comparação.')); return; }
        var c = E.compareDevices(A, B);
        out.appendChild(U.sec('03', 'Ficha'));
        var t = h('div', { class: 'cmp cmp3' }, h('div', { class: 'cmp-h' }, h('span'), h('b', null, A.name.slice(0, 18)), h('b', null, B.name.slice(0, 18))));
        c.rows.forEach(function (r) { t.appendChild(h('div', { class: 'cmp-r' }, h('span', null, r.l, r.estimated ? h('em', { class: 'est' }, ' estimado') : null), h('b', { class: r.w === -1 ? 'pos' : '' }, r.a), h('b', { class: r.w === 1 ? 'pos' : '' }, r.b))); });
        out.appendChild(t);
        out.appendChild(h('p', { class: 'note dim' }, 'Valores marcados como "estimado" vêm do modelo do app, não do fabricante. Processador e armazenamento não constam na base: o app não inventa esses dados.'));
        out.appendChild(U.sec('04', 'O que isso muda na mira'));
        out.appendChild(h('ul', { class: 'bul' }, c.influence.map(function (t2) { return h('li', null, t2); })));
        out.appendChild(U.sec('05', 'Sensibilidade de cada um'));
        try {
          var pc = J.playerCfg.get(), base = { mode: 'ranked', purpose: 'equil', style: 'equil', player: 'equil', variant: 0, gen: 'ranqueada', dpi: J.dpiCfg.get(), fingers: pc.fingers, tags: pc.tags };
          var ra = E.generateSensi(Object.assign({ device: A }, base)), rb = E.generateSensi(Object.assign({ device: B }, base));
          out.appendChild(U.duoBars(ra.values, rb.values, A.name, B.name));
          var d = E.diffVals(ra.values, rb.values); var tt = h('div', { class: 'cmp' }, h('div', { class: 'cmp-h' }, h('span'), h('b', null, 'A'), h('b', null, 'B'), h('b', null, 'Dif.')));
          d.forEach(function (x) { tt.appendChild(h('div', { class: 'cmp-r' }, h('span', null, x.l), h('b', { class: 'mono' }, String(x.a)), h('b', { class: 'mono' }, String(x.b)), h('b', { class: 'mono ' + (x.d > 0 ? 'pos' : x.d < 0 ? 'neg' : 'dim') }, X.sgn(x.d)))); });
          out.appendChild(tt);
          out.appendChild(h('p', { class: 'note dim' }, 'Mesmo perfil (Ranqueada, equilibrado) nos dois, com o seu DPI e o seu estilo. A diferença vem só do aparelho.'));
          out.appendChild(h('div', { class: 'row wrap' }, U.copyBtn('Copiar comparação', function () {
            return ['JHÔNATA SENSI · comparação de aparelhos', 'A: ' + A.name, 'B: ' + B.name, ''].concat(c.rows.map(function (r) { return r.l + ': ' + r.a + ' | ' + r.b; })).concat(['', 'Sensibilidade (Ranqueada, equilibrada)'], d.map(function (x) { return x.l + ': ' + x.a + ' | ' + x.b; })).join('\n');
          }, { kind: 'ghost', sm: true, msg: 'Comparação copiada' })));
        } catch (e) { console.error(e); out.appendChild(h('p', { class: 'note' }, 'Não consegui calcular a sensibilidade para esses aparelhos.')); }
      }
      draw();
    }
  });

  /* =========================================================== TREINAMENTO DE CAPA */
  J.router.add('treino', {
    title: 'Treinamento', parent: 'c-lab', tab: 'c-lab',
    render: function (page, ctx) {
      J.append(page, U.head('Rotina', ['Treinamento de ', h('em', null, 'capa')], 'Oito exercícios em seis áreas para fazer no treino do Free Fire. Sem automação: só você treinando. O app guarda o seu registro.'));
      var T = J.store.get('train9', {}) || {}; T.done = T.done || {};
      function save() { J.store.set('train9', T); }
      var total = D.TRAIN.length, doneN = D.TRAIN.filter(function (x) { return (T.done[x.id] || []).length; }).length;
      page.appendChild(h('div', { class: 'panel stack tight mt2' }, h('div', { class: 'row between' }, h('b', null, 'Seu progresso'), h('span', { class: 'mono' }, doneN + '/' + total)), h('div', { class: 'meter' }, h('i', { style: { width: (doneN / total * 100) + '%' } })),
        h('p', { class: 'note dim' }, 'Conta só os exercícios que você marcou como feitos. O app não mede o que acontece no jogo.')));
      var timerBox = null, timer = 0, tcat = ctx && ctx.query.a || '';
      page.appendChild(h('div', { class: 'chips mt2' }, [['', 'Todas']].concat(D.TRAIN_CATS).map(function (c) { return h('a', { class: 'chip' + (tcat === c[0] ? ' on' : ''), href: '#/treino' + (c[0] ? '?a=' + c[0] : '') }, c[1]); })));
      D.TRAIN.filter(function (x) { return !tcat || x.cat === tcat; }).forEach(function (x) {
        var log = T.done[x.id] || [], last = log[0], body = h('div', { class: 'stack' });
        body.appendChild(h('p', null, h('b', null, 'Objetivo: '), x.goal));
        body.appendChild(h('ol', { class: 'steps' }, x.steps.map(function (s) { return h('li', null, s); })));
        body.appendChild(U.callout('', 'check', h('b', null, 'Como saber que foi bem: '), x.check));
        var tm = h('b', { class: 'mono big' }, x.min + ':00'), left = x.min * 60, run = 0;
        function fmt(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
        var tb = U.btn('Iniciar ' + x.min + ' min', { kind: 'ghost', sm: true, icon: 'play', onClick: function () {
          if (run) { clearInterval(run); run = 0; timer = 0; tb.querySelector('.t').textContent = 'Retomar'; return; }
          if (timer) clearInterval(timer);
          run = timer = setInterval(function () { left--; tm.textContent = fmt(Math.max(0, left)); if (left <= 0) { clearInterval(run); run = timer = 0; J.vibe(60); J.toast('Tempo acabou. Marque como feito se terminou.', 'ok', 3200); tb.querySelector('.t').textContent = 'Reiniciar'; left = x.min * 60; } }, 1000);
          tb.querySelector('.t').textContent = 'Pausar';
        } });
        body.appendChild(h('div', { class: 'row between wrap' }, h('div', null, h('small', { class: 'lbl' }, 'Cronômetro (neste app)'), tm), tb));
        var sel = '', note = '';
        body.appendChild(U.field('Como foi?', U.seg([{ v: 'bem', l: 'Foi bem' }, { v: 'normal', l: 'Normal' }, { v: 'dificil', l: 'Difícil' }], '', function (v) { sel = v; J.$$('.seg button', body).forEach(function (b) { var on = b.textContent === ({ bem: 'Foi bem', normal: 'Normal', dificil: 'Difícil' })[v]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); })));
        body.appendChild(X.input({ label: 'Anotação', ph: 'Anotação (opcional)', max: 120, onInput: function (e) { note = e.target.value; } }));
        body.appendChild(U.btn('Marcar como feito', { icon: 'check', block: true, onClick: function () {
          if (!sel) { J.toast('Diga como foi: bem, normal ou difícil', 'warn'); return; }
          T.done[x.id] = [{ ts: Date.now(), r: sel, note: note.slice(0, 120) }].concat(log).slice(0, 20); save(); J.toast('Registrado', 'ok');
          if (sel === 'dificil') J.toast('Se for difícil de novo, tente a Calibração.', '', 3200); J.router.render();
        } }));
        if (log.length) body.appendChild(h('div', { class: 'stack tight' }, h('small', { class: 'lbl' }, 'Seu registro (' + log.length + ')'), log.slice(0, 4).map(function (l) { return h('div', { class: 'evo-r' }, h('div', { class: 'grow' }, h('b', null, ({ bem: 'Foi bem', normal: 'Normal', dificil: 'Difícil' })[l.r]), h('small', null, X.dateTxt(l.ts) + (l.note ? ' · ' + l.note : '')))); })));
        if (last && last.r === 'dificil') body.appendChild(U.callout('warn', 'info', 'Seu último registro foi "difícil". ', U.link('#/calibrar', 'Calibrar minha sensi'), ' pode ajudar.'));
        page.appendChild(h('div', { class: 'mt2' }, U.fold('Etapa ' + x.stage + ' · ' + x.n + ' · ' + x.min + ' min' + (log.length ? ' · feito ' + log.length + '×' : ''), body, false)));
      });
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/guia', 'Guia de capa'), U.link('#/arma', 'Sensi por arma'), U.link('#/calibrar', 'Calibrar')));
      page.appendChild(h('p', { class: 'note dim mt2' }, 'Treinar não garante resultado. Exercícios curtos e regulares ajudam a criar memória muscular com a sua configuração.'));
      return function () { if (timer) clearInterval(timer); };
    }
  });
})();
