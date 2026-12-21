/* GERADOR DE SENSIBILIDADE — Rankeada, X1 e Todos os modos (mesma página, três entradas no menu). */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data;

  var TITLE = { ranked: 'Rankeada', x1: 'X1', all: 'Todos os modos' };

  function purposeKeys(mode) { return Object.keys(D.PURPOSES[mode].items); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fmtDelta(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + String(Math.abs(n)).replace('.', ','); }

  J.router.add('sensi', {
    title: 'Sensibilidade', parent: 'menu', tab: 'menu',
    render: function (page, ctx) {
      var last = J.store.get('sensi.last', {});
      var mode = D.PURPOSES[ctx.query.modo] ? ctx.query.modo : (D.PURPOSES[last.mode] ? last.mode : 'ranked');
      var titleEl = document.getElementById('page-title');
      if (ctx.query.modo) { titleEl.textContent = 'Sensi · ' + TITLE[mode]; document.title = 'Sensibilidade ' + TITLE[mode] + ' · Jhônata Sensi'; }

      var S = {
        purpose: D.PURPOSES[mode].items[last.purpose] ? last.purpose : purposeKeys(mode)[0],
        style: D.STYLES[last.style] ? last.style : 'equil',
        player: D.PLAYERS[last.player] ? last.player : 'equil',
        level: last.level || 5,
        gen: D.GEN[last.gen] ? last.gen : 'ranqueada',
        useCal: last.useCal !== false
      };
      var device = E.lastState(), usedGeneric = false;
      var res = null, vals = null, variant = 0, stale = false, B = null, bVariant = 1;

      function persist() { J.store.set('sensi.last', { mode: mode, purpose: S.purpose, style: S.style, player: S.player, level: S.level, gen: S.gen, useCal: S.useCal }); }
      function input(v) {
        var pc = J.playerCfg.get();
        return { device: device || E.defaultState(), mode: mode, purpose: S.purpose, style: S.style, player: S.player, level: S.level, variant: v,
          gen: S.gen, dpi: J.dpiCfg.get(), fingers: pc.fingers, tags: pc.tags, bias: (S.useCal && J.calibBias.any()) ? J.calibBias.get() : null };
      }

      /* ------------------------------------------------ cabeçalho */
      J.append(page, U.head('Gerador de sensibilidade', ['Para ', h('em', null, TITLE[mode])],
        D.PURPOSES[mode].desc + '. Sensibilidade só para o Free Fire, na escala de 0 a 200, calculada para o seu celular e para subir capa. Você testa e ajusta.'));
      page.appendChild(h('div', { class: 'mt2' }, U.seg([{ v: 'ranked', l: 'Rankeada' }, { v: 'x1', l: 'X1' }, { v: 'all', l: 'Todos' }], mode, function (v) { J.router.go('sensi?modo=' + v); })));

      /* ------------------------------------------------ 01 aparelho */
      page.appendChild(U.sec('01', 'Seu aparelho'));
      var devHost = h('div'); page.appendChild(devHost);
      U.devicePicker(devHost, { value: device, onChange: function (s) { device = s; usedGeneric = false; markStale(); } });

      /* ------------------------------------------------ 02 jogo */
      page.appendChild(U.sec('02', 'Como você joga'));
      var optHost = h('div', { class: 'stack' }); page.appendChild(optHost);
      function drawOpts() {
        J.empty(optHost);
        var items = D.PURPOSES[mode].items;
        optHost.appendChild(genCards());
        optHost.appendChild(ctxLine());
        optHost.appendChild(U.field('Finalidade', U.chipRow(purposeKeys(mode).map(function (k) { return { v: k, l: items[k].label }; }), S.purpose, function (v) { S.purpose = v; persist(); markStale(); drawOpts(); }), items[S.purpose].desc));
        optHost.appendChild(U.field('Estilo de jogo', U.chipRow(Object.keys(D.PLAYERS).map(function (k) { return { v: k, l: D.PLAYERS[k].label }; }), S.player, function (v) { S.player = v; persist(); markStale(); drawOpts(); }), D.PLAYERS[S.player].desc));
        optHost.appendChild(U.field('Velocidade da sensibilidade', U.seg(Object.keys(D.STYLES).map(function (k) { return { v: k, l: D.STYLES[k].short }; }), S.style, function (v) { S.style = v; persist(); markStale(); drawOpts(); }, true), D.STYLES[S.style].desc));
        if (S.style === 'custom') {
          var r = U.range({ label: 'Nível de velocidade (1 = firme · 10 = solta)', min: 1, max: 10, step: 0.5, value: S.level, fmt: function (v) { return String(v).replace('.', ','); }, onInput: function (v) { S.level = v; persist(); markStale(); } });
          optHost.appendChild(r.el);
        }
      }
      function genCards() {
        var box = h('div', { class: 'gen-box' }, h('label', { class: 'lbl' }, 'Modo de geração'));
        var grid = h('div', { class: 'gen-grid', role: 'group', 'aria-label': 'Modo de geração' });
        D.GEN_ORDER.forEach(function (k) {
          var g = D.GEN[k], on = S.gen === k;
          grid.appendChild(h('button', { type: 'button', class: 'gen' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onClick: function () { S.gen = k; persist(); markStale(); drawOpts(); } },
            J.icon(g.icon), h('b', null, g.short)));
        });
        box.appendChild(grid);
        box.appendChild(h('p', { class: 'note dim' }, D.GEN[S.gen].desc));
        return box;
      }
      /* resumo do que entra na conta além do aparelho: DPI, dedos, hábitos e calibração */
      function ctxLine() {
        var pc = J.playerCfg.get(), dpi = J.dpiCfg.get(), bits = [];
        bits.push(dpi ? 'DPI ' + dpi : 'DPI não informado');
        bits.push(pc.fingers ? D.FINGERS[pc.fingers].label : 'dedos não informados');
        if (pc.tags.length) bits.push(pc.tags.length + (pc.tags.length === 1 ? ' hábito' : ' hábitos'));
        var box = h('div', { class: 'ctx' }, J.icon('sliders', 's'), h('span', { class: 'grow' }, bits.join(' · ')),
          U.link('#/dpi', 'DPI'), U.link('#/estilo', 'Estilo'));
        var wrap = h('div', { class: 'field' }, box);
        if (J.calibBias.any()) wrap.appendChild(U.switchRow('Usar minha calibração', 'Aplica os ajustes que você aceitou em Calibrar Minha Sensi.', S.useCal, function (v) { S.useCal = v; persist(); markStale(); }));
        return wrap;
      }
      drawOpts();

      var busy = false;
      var go = U.btn('Gerar minha sensibilidade', { icon: 'crosshair', block: true, cls: 'mt3', onClick: function () { generate(0, true, !!res && !stale); } });
      page.appendChild(go);
      var out = h('div', { class: 'mt3', 'aria-live': 'polite' }); page.appendChild(out);

      /* ------------------------------------------------ geração */
      function markStale() { if (res && !stale) { stale = true; paint(); } }
      /* roda o cálculo em etapas (E.start) mostrando a tela de processamento; quick = versão curta */
      function generate(v, log, quick) {
        if (busy) return;
        if (!device) { device = E.defaultState(); usedGeneric = true; }
        variant = v; stale = false; B = null; bVariant = (v + 1) % D.VARIANTS.length;
        var job = E.start(input(v));
        function show(skipProc) {
          if (!page.isConnected) return;
          res = job.result(); vals = clone(res.values);
          persist();
          if (log) logHistory();
          paint(true);
          var t = out.querySelector('.res'); if (t) { if (t.scrollIntoView) t.scrollIntoView({ behavior: J.reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
        }
        busy = true; go.disabled = true;
        var play = null;
        try { play = J.proc.play(job, { quick: quick, deviceName: device.name, modeLabel: D.GEN[S.gen].label + ' · ' + D.PURPOSES[mode].label }); } catch (e) { console.error(e); }
        if (!play) { busy = false; go.disabled = false; show(); return; }
        play.then(function (r) {
          busy = false; go.disabled = false;
          if (r && r.cancelled) return;
          show();
        }, function (e) { console.error(e); busy = false; go.disabled = false; show(); });
      }
      function itemFor(values, res0, tag) {
        var dev = device || E.defaultState();
        return { type: 'sensi', key: J.hash(JSON.stringify(values) + dev.id + res0.meta.mode + (tag || '')), title: E.sensiTitle(res0), sub: E.sensiSub(res0) + (tag ? ' · ' + tag : ''),
          data: { input: res0.input, device: dev, values: values, meta: res0.meta } };
      }
      function logHistory() { J.history.add(itemFor(res.values, res)); }
      function curItem() { return itemFor(vals, res); }

      /* ------------------------------------------------ resultado */
      function numCell(f, v, cmpV) {
        var cell = h('button', { type: 'button', class: 'sv', 'aria-label': f.l + ': ' + v + '. Toque para copiar.', onClick: function () { J.copy(String(v), f.l + ': ' + v + ' copiado'); } },
          h('span', { class: 'sv-l' }, f.l), h('span', { class: 'sv-n' }, String(v)), h('span', { class: 'meter' }, h('i', { style: { width: Math.max(0, Math.min(200, v)) / 2 + '%' } })));
        return cell;
      }
      function ordering(v) {
        var bad = [];
        if (v.scope2x > v.redDot) bad.push('Mira 2x acima do Ponto Vermelho');
        if (v.scope4x > v.scope2x) bad.push('Mira 4x acima da 2x');
        if (v.awm > v.scope4x) bad.push('AWM acima da 4x');
        return bad;
      }

      function paint(enter) {
        J.empty(out);
        if (!res) return;
        var dev = device || E.defaultState(), m = res.meta;
        var star = U.star(curItem), box = h('section', { class: 'res panel brk res2' + (enter ? ' enter' : ''), tabindex: '-1' });
        out.appendChild(box);
        if (stale) box.appendChild(h('div', { class: 'stale' }, J.icon('warn', 's'), h('span', null, 'Você mudou as opções. Estes valores são da configuração anterior.'),
          h('button', { type: 'button', class: 'ghost sm', onClick: function () { generate(variant, true, true); } }, 'Atualizar')));
        box.appendChild(h('div', { class: 'row between' },
          h('div', { class: 'grow' }, h('div', { class: 'kicker' }, h('b', null, '■ '), 'Sua sensibilidade'), h('h3', { class: 'res-t' }, m.device)),
          star.el));
        var badges = h('div', { class: 'dp-specs mt1' },
          h('span', { class: 'badge red' }, 'Free Fire · 0–200'), m.genLabel ? h('span', { class: 'badge red' }, m.genLabel) : null, h('span', { class: 'badge' }, m.modeLabel), m.dpi ? h('span', { class: 'badge' }, 'DPI ' + m.dpi) : null, m.calibrated ? h('span', { class: 'badge ok' }, 'Calibrada') : null, h('span', { class: 'badge' }, m.purposeLabel), h('span', { class: 'badge' }, m.styleLabel),
          h('span', { class: 'badge' }, m.hz + ' Hz'), m.ram ? h('span', { class: 'badge' }, m.ram + ' GB') : null,
          (dev.estimated || usedGeneric) ? h('span', { class: 'badge warn' }, 'Recomendação estimada') : h('span', { class: 'badge ok' }, 'Modelo da base'));
        box.appendChild(badges);
        if (usedGeneric) box.appendChild(h('p', { class: 'note mt1' }, 'Você não escolheu um aparelho, então usei um celular intermediário genérico. Escolha o seu acima e gere de novo para ficar mais certo.'));
        box.appendChild(h('p', { class: 'note dim mt1' }, 'Variação: ', h('b', null, res.variantName), ' — ', D.VARIANTS[res.variant].desc));

        var grid = h('div', { class: 'svg-grid mt2' });
        D.FIELDS.forEach(function (f) { grid.appendChild(numCell(f, vals[f.k])); });
        box.appendChild(grid);
        var warn = ordering(vals);
        if (warn.length) box.appendChild(h('p', { class: 'note mt1' }, J.icon('warn', 's'), ' Costuma-se usar valores iguais ou menores a cada zoom: ' + warn.join('; ') + '.'));
        box.appendChild(h('p', { class: 'note dim mt1' }, 'Toque em um número para copiar só ele.'));
        if (res.capa) {
          var cp = res.capa;
          box.appendChild(h('div', { class: 'kicker mt2' }, h('b', null, '■ '), 'Leitura para subir capa'));
          box.appendChild(h('div', { class: 'capa-r mt1' },
            h('div', null, h('small', null, 'Puxada'), h('b', null, cp.pull)),
            h('div', null, h('small', null, 'Controle'), h('b', null, cp.control)),
            h('div', null, h('small', null, 'Margem'), h('b', null, cp.margin))));
          box.appendChild(h('p', { class: 'note dim mt1' }, 'Leitura estimada pelo modelo do app, não medida no seu celular. ' + (cp.margin === 'curta' ? 'A margem é curta: se a mira passar da cabeça, abaixe Geral e Ponto Vermelho de 3 em 3.' : 'Se a mira ficar curta, suba Geral e Ponto Vermelho de 3 em 3.')));
        }

        box.appendChild(h('div', { class: 'row wrap mt2' },
          U.copyBtn('Copiar sensibilidade', function () { return E.sensiTextV2(res, vals); }, { msg: 'Sensibilidade copiada', cls: 'grow' }),
          U.btn('Gerar outra', { kind: 'ghost', icon: 'refresh', onClick: function () { generate((variant + 1) % D.VARIANTS.length, true, true); }, title: 'Gerar outra configuração' })));
        var favB = h('button', { type: 'button', class: 'ghost' }), saveB = U.btn('Salvar configuração', { icon: 'bookmark', cls: 'grow', onClick: function () { var it = curItem(); if (J.saved.has(it.type, it.key)) J.toast('Esta configuração já está salva'); else { J.saved.add(it); J.toast('Configuração salva em Minhas sensibilidades', 'ok'); } star.paint(); paintFav(); } });
        function paintFav() { var on = !!(J.saved.byKey('sensi', curItem().key) || {}).fav; favB.className = 'ghost' + (on ? ' on' : ''); J.empty(favB); favB.appendChild(J.icon('star', 's')); favB.appendChild(h('span', { class: 't' }, on ? 'Favorita' : 'Favoritar')); favB.setAttribute('aria-pressed', on ? 'true' : 'false'); }
        favB.addEventListener('click', function () { var it = curItem(), on = !!(J.saved.byKey('sensi', it.key) || {}).fav; J.saved.setFav(it, !on); J.toast(on ? 'Removida das favoritas' : 'Marcada como favorita', 'ok'); star.paint(); paintFav(); });
        paintFav();
        box.appendChild(h('div', { class: 'row wrap mt1' }, saveB, favB,
          U.btn('Ajustar minha sensi', { kind: 'ghost', icon: 'sliders', onClick: function () { var it = curItem(); J.store.set('calib.seed', { key: it.key, title: it.title, device: dev.name, values: vals, data: it.data }); J.router.go('calibrar'); } })));
        box.appendChild(h('p', { class: 'note dim mt1' }, 'Em "Gerar outra" você ganha uma variação calculada (mais firme, mais solta etc.), sempre a mesma para as mesmas escolhas.'));

        box.appendChild(U.fold('Como chegamos nesses valores', explain(res), false));
        box.appendChild(h('div', { class: 'mt1' }, U.fold('Como aplicar no jogo', h('ol', { class: 'steps' },
          h('li', null, 'Abra o Free Fire e vá em ', h('b', null, 'Configurações → Sensibilidade'), ' (o nome pode mudar por versão).'),
          h('li', null, 'Digite cada valor no campo de mesmo nome: Geral, Ponto Vermelho, Mira 2x, Mira 4x, Mira AWM e Olhadinha.'),
          h('li', null, 'Entre no treino e atire em um alvo parado, de perto e de longe.')), false)));

        out.appendChild(U.sec('03', 'Ajuste fino'));
        out.appendChild(adjust());
        out.appendChild(U.sec('04', 'Comparar duas sensibilidades'));
        out.appendChild(compare());
        out.appendChild(U.sec('05', 'Como testar'));
        out.appendChild(h('ol', { class: 'steps' },
          h('li', null, h('b', null, 'Treino de 5 minutos '), 'com os valores acima, sem mudar nada.'),
          h('li', null, 'Se a mira ', h('b', null, 'passa do alvo'), ', abaixe o campo correspondente de 3 em 3 pontos. Se ', h('b', null, 'fica curta'), ', suba de 3 em 3.'),
          h('li', null, 'Mude ', h('b', null, 'um campo por vez'), ' e repita o teste.'),
          h('li', null, 'Quando ficar bom, ', h('b', null, 'salve'), ' (estrela) e use por algumas partidas antes de julgar.')));
      }

      function explain(r) {
        var list = h('div', { class: 'stack tight' });
        list.appendChild(h('p', { class: 'note' }, 'Cada campo tem a sua própria conta. Abaixo, a conta da ', h('b', null, 'Geral'), ' passo a passo (pontos na escala 0–200).'));
        r.parts.forEach(function (p) {
          list.appendChild(h('div', { class: 'row between part' }, h('span', null, p.label), h('b', { class: 'mono' + (p.base ? '' : (p.v > 0 ? ' pos' : p.v < 0 ? ' neg' : '')) }, p.base ? String(p.v) : fmtDelta(p.v))));
        });
        list.appendChild(h('div', { class: 'kicker mt2' }, h('b', null, '■ '), 'Cada campo'));
        D.FIELDS.forEach(function (f) { list.appendChild(h('div', { class: 'fnote' }, h('b', null, f.l + ' · ' + r.values[f.k]), r.notes[f.k])); });
        list.appendChild(h('div', { class: 'kicker mt2' }, h('b', null, '■ '), 'Dados do aparelho usados'));
        var SRC = { base: 'da base do app', user: 'informado por você', est: 'estimado', unk: 'não informado' };
        r.profile.data.forEach(function (d) { list.appendChild(h('div', { class: 'dsrc' }, h('span', null, d.l + ': ' + d.v), h('em', { class: d.src }, SRC[d.src]))); });
        list.appendChild(h('p', { class: 'note dim' }, 'Valores estimados são aproximações do app (não são especificações do fabricante). Resultado entre 0 e 200, a escala do Free Fire.' + (r.clamped ? ' Algum campo foi segurado pelo teto de segurança do aparelho.' : '')));
        return list;
      }

      /* ------------------------------------------------ ajuste manual */
      function adjust() {
        var box = h('div', { class: 'panel stack' });
        var big = h('div', { class: 'note' }, 'Mexa nos controles e os números lá em cima mudam na hora.');
        box.appendChild(big);
        var sliders = {};
        D.FIELDS.forEach(function (f) {
          var r = U.range({ label: f.l, min: 0, max: 200, value: vals[f.k], onInput: function (v) { vals[f.k] = v; refreshTop(); } });
          sliders[f.k] = r; box.appendChild(r.el);
        });
        function syncAll() { D.FIELDS.forEach(function (f) { sliders[f.k].set(vals[f.k]); }); refreshTop(); }
        function shiftAll(d) { D.FIELDS.forEach(function (f) { vals[f.k] = J.clamp(vals[f.k] + d, 0, 200); }); syncAll(); }
        box.appendChild(h('div', { class: 'row wrap' },
          U.btn('Tudo −3', { kind: 'ghost', sm: true, icon: 'minus', onClick: function () { shiftAll(-3); } }),
          U.btn('Tudo +3', { kind: 'ghost', sm: true, icon: 'plus', onClick: function () { shiftAll(3); } }),
          U.btn('Voltar ao recomendado', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () { vals = clone(res.values); syncAll(); J.toast('Valores recomendados restaurados'); } })));
        box.appendChild(h('div', { class: 'row' }, U.copyBtn('Copiar ajustado', function () { return E.sensiText(res, vals); }, { kind: 'ghost', sm: true }),
          U.btn('Salvar esta versão', { sm: true, icon: 'star', onClick: function () { J.saved.add(curItem()); J.history.add(curItem()); J.toast('Versão ajustada salva', 'ok'); } })));
        return box;
      }
      function refreshTop() {
        var cells = out.querySelectorAll('.svg-grid .sv');
        D.FIELDS.forEach(function (f, i) {
          if (!cells[i]) return;
          cells[i].querySelector('.sv-n').textContent = String(vals[f.k]);
          cells[i].querySelector('.meter i').style.width = vals[f.k] / 2 + '%';
          cells[i].setAttribute('aria-label', f.l + ': ' + vals[f.k] + '. Toque para copiar.');
          cells[i].onclick = function () { J.copy(String(vals[f.k]), f.l + ': ' + vals[f.k] + ' copiado'); };
        });
        var st = out.querySelector('.res .ibtn[aria-label*="favoritos"]'); if (st) st.classList.remove('on');
      }

      /* ------------------------------------------------ A/B */
      function compare() {
        var box = h('div', { class: 'panel stack' });
        function draw() {
          J.empty(box);
          if (!B) B = clone(E.generateSensi(input(bVariant)).values);
          var rb = E.generateSensi(input(bVariant));
          var diff = E.diffVals(vals, B);
          box.appendChild(h('p', { class: 'note' }, 'A é a sua sensibilidade atual (com seus ajustes). B é outra opção calculada: ', h('b', null, rb.variantName), '. Treine com cada uma e fique com a que acerta mais.'));
          var t = h('div', { class: 'cmp' }, h('div', { class: 'cmp-h' }, h('span'), h('b', null, 'A'), h('b', null, 'B'), h('b', null, 'Dif.')));
          diff.forEach(function (d) {
            t.appendChild(h('div', { class: 'cmp-r' }, h('span', null, d.l), h('b', { class: 'mono' }, String(d.a)), h('b', { class: 'mono' }, String(d.b)),
              h('b', { class: 'mono ' + (d.d > 0 ? 'pos' : d.d < 0 ? 'neg' : 'dim') }, fmtDelta(d.d))));
          });
          box.appendChild(t);
          box.appendChild(h('div', { class: 'row wrap' },
            U.btn('Outra opção para B', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () { bVariant = (bVariant + 1) % D.VARIANTS.length; if (bVariant === variant) bVariant = (bVariant + 1) % D.VARIANTS.length; B = null; draw(); } }),
            U.btn('Trocar A ↔ B', { kind: 'ghost', sm: true, icon: 'compare', onClick: function () { var t2 = vals; vals = clone(B); B = t2; paint(); } })));
          box.appendChild(h('div', { class: 'row wrap' },
            U.btn('Salvar A', { kind: 'ghost', sm: true, icon: 'star', onClick: function () { J.saved.add(itemFor(vals, res, 'A')); J.toast('A salva', 'ok'); } }),
            U.btn('Salvar B', { kind: 'ghost', sm: true, icon: 'star', onClick: function () { var rr = E.generateSensi(input(bVariant)); J.saved.add(itemFor(B, rr, 'B')); J.toast('B salva', 'ok'); } }),
            U.btn('Usar B', { sm: true, icon: 'check', onClick: function () { vals = clone(B); B = null; J.toast('B agora é a sua sensibilidade principal', 'ok'); paint(); } })));
        }
        draw();
        return box;
      }

      return null;
    }
  });
})();
