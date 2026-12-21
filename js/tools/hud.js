/* CRIADOR DE BOTÃO DE TIRO — prévia de HUD com arraste, tamanho, opacidade, teste de toque e recomendação.
 * É uma PRÉVIA + RECOMENDAÇÃO. O app não altera o HUD do jogo e não usa nenhum recurso gráfico do Free Fire.
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data;
  var KEYS = ['fire1', 'fire2', 'fire3'];
  var NAMES = { fire1: 'Tiro principal', fire2: 'Tiro esquerdo', fire3: 'Tiro extra' };
  var SHORT = { fire1: 'DIR', fire2: 'ESQ', fire3: 'ALTO' };
  var PRESET_ORDER = ['x1', 'rank', 'cs', 'f2', 'f3', 'f4', 'custom'];
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fmt1(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }

  J.router.add('hud', {
    title: 'Botão de tiro', parent: 'menu', tab: 'menu',
    render: function (page) {
      var dev = E.lastState();
      var cfg = J.store.get('hud.cfg', null) || { preset: 'rank', b: clone(D.HUD_PRESETS.rank.b), sel: 'fire1', aspect: 2.22, inch: 6.5, devId: '', grid: false, thumb: false, mode: 'move' };
      if (dev && cfg.devId !== dev.id) { cfg.devId = dev.id; cfg.inch = dev.inch || cfg.inch; if (dev.aspect) cfg.aspect = dev.aspect; }
      cfg.mode = 'move';
      var pend = J.store.get('hud.pending', null);
      if (pend && D.HUD_PRESETS[pend]) { J.store.remove('hud.pending'); cfg.preset = pend; cfg.b = clone(D.HUD_PRESETS[pend].b); E.hudClamp(cfg.b, cfg.aspect); }
      var test = { hit: 0, miss: 0, dist: [] }, full = null, cleanup = [];
      function persist() { var c = clone(cfg); delete c.mode; J.store.set('hud.cfg', c); }
      function touched() { if (cfg.preset !== 'custom') { cfg.preset = 'custom'; } J.store.set('hud.custom', clone(cfg.b)); persist(); drawPresets(); drawFull(); }

      J.append(page, U.head('Editor de HUD', ['Botão de ', h('em', null, 'tiro')], 'Arraste o botão para a posição que o seu polegar alcança melhor, ajuste tamanho e transparência e teste o toque na hora.'));
      page.appendChild(U.callout('warn', 'info', h('b', null, 'Isto é uma prévia e uma recomendação. '), 'O Jhônata Sensi não altera o HUD dentro do Free Fire. Quando estiver bom, você aplica à mão no jogo (as instruções saem prontas no fim).'));

      /* ---------------------------------------------------- prévia */
      page.appendChild(U.sec('01', 'Prévia'));
      var presetBox = h('div', { class: 'rail' });
      page.appendChild(presetBox);
      var stageHost = h('div', { class: 'stage-host' });
      page.appendChild(stageHost);

      var stage = h('div', { class: 'stage', role: 'application', 'aria-label': 'Prévia do HUD. Arraste os botões de tiro.' });
      var GH = [
        { n: 'mini-mapa', x: 2, y: 5, w: 15, h: 30, r: '10px' },
        { n: 'placar', x: 38, y: 4, w: 24, h: 8, r: '6px' },
        { n: 'joystick', x: 5, y: 52, w: 20, sq: 1, r: '50%' },
        { n: 'mira', x: 68, y: 6, w: 12, h: 10, r: '6px' },
        { n: 'pular', x: 91, y: 72, w: 7, sq: 1, r: '50%' },
        { n: 'agachar', x: 76, y: 80, w: 7, sq: 1, r: '50%' },
        { n: 'recarregar', x: 68, y: 58, w: 7, sq: 1, r: '50%' },
        { n: 'armas', x: 55, y: 84, w: 18, h: 10, r: '6px' }
      ];
      cfg.demo = cfg.demo || {};
      var ghEl = {};
      GH.forEach(function (g) {
        var el = h('div', { class: 'gh mv', dataset: { g: g.n }, role: 'button', 'aria-label': 'Elemento demonstrativo: ' + g.n + '. Arraste para reposicionar.' }, h('span', null, g.n));
        el.style.width = g.w + '%'; el.style.borderRadius = g.r;
        if (g.sq) el.style.aspectRatio = '1'; else el.style.height = g.h + '%';
        ghEl[g.n] = el; stage.appendChild(el);
      });
      function ghPos(g) { var d = cfg.demo[g.n]; return d ? { x: d.x, y: d.y } : { x: g.x, y: g.y }; }
      function ghLayout() { GH.forEach(function (g) { var p = ghPos(g); ghEl[g.n].style.left = p.x + '%'; ghEl[g.n].style.top = p.y + '%'; }); }
      stage.appendChild(h('div', { class: 'gh-note' }, 'ilustração genérica · não é o HUD real'));
      var tzL = h('div', { class: 'tz far' }), tzLe = h('div', { class: 'tz easy' }), tzR = h('div', { class: 'tz far' }), tzRe = h('div', { class: 'tz easy' });
      [tzL, tzLe, tzR, tzRe].forEach(function (z) { stage.appendChild(z); });
      var btns = {};
      KEYS.forEach(function (k) {
        var el = h('div', { class: 'hb', dataset: { k: k }, role: 'button', 'aria-label': NAMES[k] },
          h('div', { class: 'hb-i' }, J.icon('fire', 'l')), h('span', { class: 'hb-l' }, SHORT[k]));
        btns[k] = el; stage.appendChild(el);
      });
      var testHud = h('div', { class: 'test-hud hide' });
      stage.appendChild(testHud);
      stageHost.appendChild(stage);

      function px() { return stage.clientHeight / E.screenPhysical(cfg.inch, cfg.aspect).Hmm; } /* px por mm */
      function layout() {
        stage.style.setProperty('--ar', cfg.aspect);
        stage.classList.toggle('grid', !!cfg.grid); ghLayout();
        var H = stage.clientHeight, W = stage.clientWidth, s = H / E.screenPhysical(cfg.inch, cfg.aspect).Hmm;
        KEYS.forEach(function (k) {
          var b = cfg.b[k], el = btns[k];
          el.classList.toggle('hide', !b.on); el.classList.toggle('sel', cfg.sel === k);
          var d = (b.size / 100) * (E.HUD_DEFAULT_PCT / 100) * H;
          el.style.width = el.style.height = d + 'px'; el.style.left = (b.x * 100) + '%'; el.style.top = (b.y * 100) + '%';
          el.firstChild.style.opacity = b.op / 100;
        });
        [[tzL, 14, 58], [tzLe, 14, 38]].forEach(function (z) { var r = z[2] * s; Object.assign(z[0].style, { width: 2 * r + 'px', height: 2 * r + 'px', left: (z[1] * s - r) + 'px', top: (H + 6 * s - r) + 'px', display: cfg.thumb ? '' : 'none' }); });
        [[tzR, 14, 58], [tzRe, 14, 38]].forEach(function (z) { var r = z[2] * s; Object.assign(z[0].style, { width: 2 * r + 'px', height: 2 * r + 'px', left: (W - z[1] * s - r) + 'px', top: (H + 6 * s - r) + 'px', display: cfg.thumb ? '' : 'none' }); });
        paintInfo();
      }
      if (window.ResizeObserver) { var ro = new ResizeObserver(function () { layout(); }); ro.observe(stage); cleanup.push(function () { ro.disconnect(); }); }
      else { window.addEventListener('resize', layout); cleanup.push(function () { window.removeEventListener('resize', layout); }); }

      /* --------- arrastar / posicionar / testar --------- */
      var drag = null;
      function rect() { return stage.getBoundingClientRect(); }
      function setPos(k, x, y) { cfg.b[k].x = x; cfg.b[k].y = y; E.hudClamp(cfg.b, cfg.aspect); layout(); }
      stage.addEventListener('pointerdown', function (e) {
        var r = rect(), tgt = e.target.closest ? e.target.closest('.hb') : null;
        if (cfg.mode === 'test') { testTap(e, r); e.preventDefault(); return; }
        var gt = (!tgt && cfg.mode === 'move' && e.target.closest) ? e.target.closest('.gh.mv') : null;
        if (gt) {
          var gg = GH.filter(function (x) { return x.n === gt.dataset.g; })[0], gp = ghPos(gg), gr = gt.getBoundingClientRect();
          drag = { gh: gg, id: e.pointerId, dx: e.clientX - (r.left + gp.x / 100 * r.width), dy: e.clientY - (r.top + gp.y / 100 * r.height), w: gr.width / r.width * 100, hh: gr.height / r.height * 100 };
          try { stage.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
          Object.keys(ghEl).forEach(function (n) { ghEl[n].classList.toggle('sel', n === gg.n); }); e.preventDefault(); return;
        }
        if (tgt) {
          var k = tgt.dataset.k; cfg.sel = k;
          drag = { k: k, id: e.pointerId, dx: e.clientX - (r.left + cfg.b[k].x * r.width), dy: e.clientY - (r.top + cfg.b[k].y * r.height) };
          try { stage.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
          layout(); drawControls(); e.preventDefault();
        } else if (cfg.mode === 'place') { setPos(cfg.sel, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); touched(); e.preventDefault(); }
      });
      stage.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var r = rect(); drag.moved = true;
        if (drag.gh) { cfg.demo[drag.gh.n] = { x: Math.round(J.clamp((e.clientX - drag.dx - r.left) / r.width * 100, 0, 100 - drag.w) * 10) / 10, y: Math.round(J.clamp((e.clientY - drag.dy - r.top) / r.height * 100, 0, 100 - drag.hh) * 10) / 10 }; ghLayout(); e.preventDefault(); return; }
        setPos(drag.k, (e.clientX - drag.dx - r.left) / r.width, (e.clientY - drag.dy - r.top) / r.height); e.preventDefault();
      });
      function endDrag(e) { if (!drag || (e && e.pointerId !== drag.id)) return; var mv = drag.moved, wasGh = !!drag.gh; drag = null; if (wasGh) { persist(); drawFull(); return; } if (mv) touched(); else persist(); }
      stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);

      function testTap(e, r) {
        var x = e.clientX - r.left, y = e.clientY - r.top, best = null, s = r.height / E.screenPhysical(cfg.inch, cfg.aspect).Hmm;
        KEYS.forEach(function (k) {
          var b = cfg.b[k]; if (!b.on) return;
          var rad = (b.size / 100) * (E.HUD_DEFAULT_PCT / 100) * r.height / 2, dx = x - b.x * r.width, dy = y - b.y * r.height, d = Math.sqrt(dx * dx + dy * dy);
          if (d <= rad && (!best || d < best.d)) best = { k: k, d: d, rad: rad };
        });
        if (best) { test.hit++; test.dist.push(best.d / s); btns[best.k].classList.add('hit'); setTimeout(function () { btns[best.k].classList.remove('hit'); }, 160); J.vibe(8); }
        else test.miss++;
        paintTest();
      }
      function paintTest() {
        var tot = test.hit + test.miss, avg = test.dist.length ? test.dist.reduce(function (a, b) { return a + b; }, 0) / test.dist.length : 0;
        testHud.classList.toggle('hide', cfg.mode !== 'test');
        testHud.textContent = 'dentro ' + test.hit + ' · fora ' + test.miss + (tot ? ' · ' + Math.round(test.hit / tot * 100) + '%' : '') + (test.dist.length ? ' · desvio do centro ≈ ' + fmt1(avg) + ' mm' : ' · toque nos botões');
      }

      /* ------------------------------------------------ presets */
      function applyPreset(key) {
        cfg.preset = key;
        var src = key === 'custom' ? (J.store.get('hud.custom', null) || D.HUD_PRESETS.rank.b) : D.HUD_PRESETS[key].b;
        cfg.b = clone(src); E.hudClamp(cfg.b, cfg.aspect); persist(); layout(); drawPresets(); drawControls(); drawFull();
      }
      function drawPresets() {
        J.empty(presetBox);
        PRESET_ORDER.forEach(function (k) {
          presetBox.appendChild(h('button', { type: 'button', class: 'chip' + (cfg.preset === k ? ' on' : ''), 'aria-pressed': cfg.preset === k ? 'true' : 'false', onClick: function () { applyPreset(k); } }, D.HUD_PRESETS[k].label));
        });
      }
      drawPresets();
      page.appendChild(h('p', { class: 'note mt1', id: 'preset-desc' }));

      /* ------------------------------------------------ controles abaixo da prévia */
      var ctlHost = h('div', { class: 'stack mt2' });
      var tools = h('div', { class: 'stack tight' });
      page.appendChild(tools); page.appendChild(ctlHost);
      function setMode(m) { cfg.mode = m; stage.classList.toggle('placing', m === 'place'); stage.classList.toggle('testing', m === 'test'); if (m === 'test') { test = { hit: 0, miss: 0, dist: [] }; } paintTest(); drawTools(); drawFull(); }
      function restoreAll() {
        var base = cfg.preset === 'custom' ? 'rank' : cfg.preset;
        cfg.demo = {}; cfg.preset = base; cfg.b = clone(D.HUD_PRESETS[base].b); E.hudClamp(cfg.b, cfg.aspect);
        persist(); layout(); drawPresets(); drawControls(); drawFull(); J.toast('Posições restauradas', 'ok');
      }
      function drawTools() {
        J.empty(tools);
        tools.appendChild(U.seg([{ v: 'move', l: 'Arrastar' }, { v: 'place', l: 'Tocar p/ posicionar' }, { v: 'test', l: 'Testar toque' }], cfg.mode, setMode));
        tools.appendChild(h('div', { class: 'row wrap' },
          h('button', { type: 'button', class: 'ghost sm' + (cfg.grid ? ' on' : ''), 'aria-pressed': cfg.grid ? 'true' : 'false', onClick: function () { cfg.grid = !cfg.grid; persist(); layout(); drawTools(); drawFull(); } }, 'Grade'),
          h('button', { type: 'button', class: 'ghost sm' + (cfg.thumb ? ' on' : ''), 'aria-pressed': cfg.thumb ? 'true' : 'false', onClick: function () { cfg.thumb = !cfg.thumb; persist(); layout(); drawTools(); drawFull(); } }, 'Zona do polegar'),
          U.btn('Tela cheia', { kind: 'ghost', sm: true, icon: 'expand', onClick: enterFull }),
          U.btn('Restaurar posição inicial', { kind: 'ghost', sm: true, icon: 'refresh', onClick: restoreAll })));
        tools.appendChild(h('p', { class: 'note dim' }, 'Arraste o botão de tiro e também os blocos cinza (mini-mapa, joystick, pular...) para planejar o seu HUD.'));
        if (cfg.mode === 'test') tools.appendChild(h('p', { class: 'note' }, 'Modo teste: toque na prévia como se fosse atirar. Contamos acertos dentro do botão e a distância do centro em milímetros.'));
        if (cfg.thumb) tools.appendChild(h('p', { class: 'note dim' }, 'Verde = alcance confortável do polegar; amarelo = alcance com esforço. Estimativa para mão média, a partir do tamanho da tela escolhida.'));
      }
      drawTools();

      var infoEl = h('p', { class: 'note' });
      function paintInfo() {
        var b = cfg.b[cfg.sel]; if (!b || !infoEl) return;
        var ph = E.screenPhysical(cfg.inch, cfg.aspect), mm = (b.size / 100) * (E.HUD_DEFAULT_PCT / 100) * ph.Hmm;
        infoEl.textContent = NAMES[cfg.sel] + ': diâmetro ≈ ' + fmt1(mm) + ' mm · posição ' + Math.round(b.x * 100) + '% × ' + Math.round(b.y * 100) + '% · tela de ' + fmt1(cfg.inch) + '" (' + fmt1(ph.Wmm) + ' × ' + fmt1(ph.Hmm) + ' mm)';
        var d = document.getElementById('preset-desc'); if (d) d.textContent = cfg.preset === 'custom' ? 'Layout personalizado (começa do seu último salvo).' : D.HUD_PRESETS[cfg.preset].desc;
      }

      function drawControls() {
        J.empty(ctlHost);
        ctlHost.appendChild(U.sec('02', 'Botão selecionado'));
        var tabs = h('div', { class: 'rail' });
        KEYS.forEach(function (k) {
          tabs.appendChild(h('button', { type: 'button', class: 'chip' + (cfg.sel === k ? ' on' : ''), onClick: function () { cfg.sel = k; layout(); drawControls(); } }, NAMES[k], cfg.b[k].on ? null : h('small', null, 'off')));
        });
        ctlHost.appendChild(tabs);
        var b = cfg.b[cfg.sel];
        ctlHost.appendChild(U.switchRow('Mostrar este botão', cfg.sel === 'fire1' ? 'O botão principal costuma ficar sempre ligado.' : 'Ligue só se você realmente usa mais de um botão de tiro.', !!b.on, function (v) { b.on = v ? 1 : 0; touched(); layout(); drawControls(); }));
        var rs = U.range({ label: 'Tamanho', min: 60, max: 170, value: b.size, fmt: function (v) { return v + '%'; }, onInput: function (v) { b.size = v; E.hudClamp(cfg.b, cfg.aspect); layout(); }, });
        rs.input.addEventListener('change', touched);
        var ro2 = U.range({ label: 'Transparência (opacidade)', min: 30, max: 100, value: b.op, fmt: function (v) { return v + '%'; }, onInput: function (v) { b.op = v; layout(); } });
        ro2.input.addEventListener('change', touched);
        ctlHost.appendChild(h('div', { class: 'panel stack' },
          rs.el, h('div', { class: 'row' },
            U.btn('Menor', { kind: 'ghost', sm: true, icon: 'minus', onClick: function () { b.size = Math.max(60, b.size - 5); E.hudClamp(cfg.b, cfg.aspect); rs.set(b.size); touched(); layout(); } }),
            U.btn('Maior', { kind: 'ghost', sm: true, icon: 'plus', onClick: function () { b.size = Math.min(170, b.size + 5); E.hudClamp(cfg.b, cfg.aspect); rs.set(b.size); touched(); layout(); } })),
          ro2.el, infoEl,
          h('div', null, h('div', { class: 'lbl mb1' }, 'Ajuste fino da posição (1% por toque)'), nudge())));
        paintInfo();
      }
      function nudge() {
        function mv(dx, dy) { var b = cfg.b[cfg.sel]; setPos(cfg.sel, b.x + dx, b.y + dy); touched(); }
        function bt(ic, dx, dy, name) { return h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Mover ' + name, onClick: function () { mv(dx, dy); } }, J.icon(ic)); }
        return h('div', { class: 'nudge' }, h('span'), bt('up', 0, -0.01, 'para cima'), h('span'), bt('left', -0.01, 0, 'para a esquerda'),
          h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Voltar ao preset', onClick: function () { applyPreset(cfg.preset === 'custom' ? 'rank' : cfg.preset); } }, J.icon('refresh')), bt('right', 0.01, 0, 'para a direita'), h('span'), bt('down', 0, 0.01, 'para baixo'), h('span'));
      }
      drawControls();

      /* ------------------------------------------------ recomendar */
      page.appendChild(U.sec('03', 'Recomendar para mim'));
      var rec = null, recIn = { inch: cfg.inch, aspect: cfg.aspect, fingers: 3, mode: 'rank', move: 'padrao', pull: 'short' };
      var recBox = h('div', { class: 'panel stack' }), recOut = h('div', { class: 'mt2' });
      page.appendChild(recBox); page.appendChild(recOut);
      function drawRec() {
        J.empty(recBox);
        recBox.appendChild(h('p', { class: 'note' }, 'Calcula o tamanho e a posição pelo tamanho físico da sua tela, pelo seu jeito de segurar e pelo que você faz com o botão.' + (dev ? ' Usando o aparelho escolhido: ' + dev.name + '.' : ' Escolha um aparelho em "Seu aparelho" no gerador de sensibilidade para preencher sozinho.')));
        recBox.appendChild(U.field('Tamanho da tela (polegadas)', h('input', { class: 'in', type: 'number', inputmode: 'decimal', min: 3, max: 14, step: 0.1, value: recIn.inch, 'aria-label': 'Tamanho da tela', onChange: function (e) { var v = parseFloat(e.target.value); if (v >= 3 && v <= 14) recIn.inch = Math.round(v * 10) / 10; else e.target.value = recIn.inch; } })));
        recBox.appendChild(U.field('Proporção da tela', U.chipRow(D.RESOLUTIONS.map(function (r) { return { v: r.aspect, l: r.label.replace(/\s*\(.*\)/, '') + ' · ' + r.aspect.toString().replace('.', ',') }; }), recIn.aspect, function (v) { recIn.aspect = +v; drawRec(); })));
        recBox.appendChild(U.field('Quantos dedos você usa?', U.seg([{ v: 2, l: '2 dedos' }, { v: 3, l: '3 dedos' }, { v: 4, l: '4 dedos' }], recIn.fingers, function (v) { recIn.fingers = +v; drawRec(); })));
        recBox.appendChild(U.field('Modo', U.chipRow([{ v: 'x1', l: 'X1' }, { v: 'rank', l: 'Rankeada' }, { v: 'cs', l: 'Contra Squad' }, { v: 'custom', l: 'Outro' }], recIn.mode, function (v) { recIn.mode = v; drawRec(); })));
        recBox.appendChild(U.field('Movimentação do polegar esquerdo', U.chipRow([{ v: 'solto', l: 'Solta' }, { v: 'padrao', l: 'Padrão' }, { v: 'contido', l: 'Contida' }], recIn.move, function (v) { recIn.move = v; drawRec(); })));
        recBox.appendChild(U.field('O que você faz com o botão', U.chipRow([{ v: 'up', l: 'Puxo capa (arrasto p/ cima)' }, { v: 'short', l: 'Puxada curta' }, { v: 'tap', l: 'Só toco' }], recIn.pull, function (v) { recIn.pull = v; drawRec(); })));
        recBox.appendChild(U.btn('Recomendar', { icon: 'crosshair', block: true, onClick: function () { rec = E.hudRecommend(recIn); drawRecOut(); } }));
      }
      function drawRecOut() {
        J.empty(recOut); if (!rec) return;
        var box = h('div', { class: 'panel brk stack' });
        box.appendChild(h('div', { class: 'kicker' }, h('b', null, '■ '), 'Recomendação · ' + D.HUD_PRESETS[rec.preset].label));
        box.appendChild(U.kv([['Botão principal', rec.sizes.fire1 + '% · ≈ ' + fmt1(rec.mm) + ' mm'], ['Esquerdo', rec.sizes.fire2 + '%'], ['Extra', rec.sizes.fire3 + '%'], ['Transparência', rec.op + '%']]));
        var ul = h('ul', { class: 'bul' }); rec.notes.forEach(function (n) { ul.appendChild(h('li', null, n)); }); box.appendChild(ul);
        box.appendChild(h('p', { class: 'note dim' }, 'É uma estimativa baseada em medidas médias de polegar. O melhor tamanho é o que você acerta sem olhar: teste no modo "Testar toque".'));
        box.appendChild(U.btn('Aplicar na prévia', { icon: 'check', block: true, onClick: function () {
          cfg.b = clone(rec.b); cfg.aspect = rec.aspect; cfg.inch = rec.inch; cfg.preset = 'custom'; J.store.set('hud.custom', clone(cfg.b)); persist();
          layout(); drawPresets(); drawControls(); drawFull(); J.toast('Recomendação aplicada na prévia', 'ok');
          J.history.add(curItem()); window.scrollTo({ top: 0, behavior: J.reducedMotion() ? 'auto' : 'smooth' });
        } }));
        recOut.appendChild(box);
      }
      drawRec();

      /* ------------------------------------------------ salvar e aplicar no jogo */
      page.appendChild(U.sec('04', 'Salvar e aplicar no jogo'));
      function curItem() {
        var label = cfg.preset === 'custom' ? 'Personalizado' : D.HUD_PRESETS[cfg.preset].label, b = cfg.b.fire1;
        return { type: 'hud', key: J.hash(JSON.stringify(cfg.b) + JSON.stringify(cfg.demo || {}) + cfg.aspect + cfg.inch), title: 'Botão de tiro · ' + label, sub: (dev ? dev.name + ' · ' : '') + 'principal ' + b.size + '%',
          data: { cfg: { b: clone(cfg.b), demo: clone(cfg.demo || {}), aspect: cfg.aspect, inch: cfg.inch, preset: cfg.preset, sel: 'fire1', devId: cfg.devId }, device: dev ? dev.name : '' } };
      }
      function miniPreview() {
        var m = h('div', { class: 'stage mini', style: { '--ar': cfg.aspect, pointerEvents: 'none' } });
        GH.forEach(function (g) { var p = ghPos(g), e2 = h('div', { class: 'gh' }); e2.style.cssText = 'left:' + p.x + '%;top:' + p.y + '%;width:' + g.w + '%;border-radius:' + g.r + ';' + (g.sq ? 'aspect-ratio:1' : 'height:' + g.h + '%'); m.appendChild(e2); });
        KEYS.forEach(function (k) { var b = cfg.b[k]; if (!b.on) return; var d = (b.size / 100) * E.HUD_DEFAULT_PCT; var e2 = h('div', { class: 'hb' }, h('div', { class: 'hb-i' })); e2.style.cssText = 'left:' + b.x * 100 + '%;top:' + b.y * 100 + '%;height:' + d + '%;aspect-ratio:1;opacity:' + (b.op / 100); m.appendChild(e2); });
        return m;
      }
      function confirmSave() {
        var b = cfg.b.fire1, body = h('div', { class: 'stack' }, miniPreview(),
          h('p', { class: 'note' }, 'Botão principal ' + b.size + '% · opacidade ' + b.op + '%' + (cfg.b.fire2.on ? ' · esquerdo ' + cfg.b.fire2.size + '%' : '') + (cfg.b.fire3.on ? ' · extra ' + cfg.b.fire3.size + '%' : '') + '. É só uma prévia: o app não altera o HUD do jogo.'));
        J.sheet({ title: 'Prévia antes de salvar', body: body, actions: [{ label: 'Voltar e ajustar' }, { label: 'Salvar layout', kind: 'primary', onClick: function () { J.saved.add(curItem()); J.history.add(curItem()); star.paint(); J.toast('Layout salvo em Meus salvos', 'ok'); } }] });
      }
      var star = U.star(curItem);
      page.appendChild(h('div', { class: 'row wrap' },
        U.btn('Salvar layout', { icon: 'star', onClick: confirmSave }),
        U.copyBtn('Copiar instruções', function () { J.history.add(curItem()); return E.hudInstructions({ b: cfg.b }, dev ? dev.name : ''); }, { kind: 'ghost', msg: 'Instruções copiadas' }),
        star.el));
      page.appendChild(h('div', { class: 'mt2' }, U.fold('Como aplicar no Free Fire', h('ol', { class: 'steps' },
        h('li', null, 'Abra o jogo e entre em ', h('b', null, 'Configurações'), ' (engrenagem).'),
        h('li', null, 'Procure a opção de personalizar o ', h('b', null, 'HUD / controles'), ' (o nome muda por versão).'),
        h('li', null, 'Toque no botão de tiro, arraste até a posição vista aqui e ajuste ', h('b', null, 'tamanho'), ' e ', h('b', null, 'transparência'), '.'),
        h('li', null, 'Salve e teste no treino.')), false)));

      /* ------------------------------------------------ tela cheia */
      function miniControls() {
        var box = h('div', { class: 'hud-pan' });
        var row1 = h('div', { class: 'row wrap' });
        KEYS.forEach(function (k) { row1.appendChild(h('button', { type: 'button', class: 'chip' + (cfg.sel === k ? ' on' : ''), onClick: function () { cfg.sel = k; layout(); drawFull(); drawControls(); } }, SHORT[k])); });
        var b = cfg.b[cfg.sel];
        function step(prop, d, min, max) { b[prop] = J.clamp(b[prop] + d, min, max); E.hudClamp(cfg.b, cfg.aspect); layout(); touched(); drawControls(); }
        box.appendChild(row1);
        box.appendChild(h('div', { class: 'row wrap' },
          h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Menor', onClick: function () { step('size', -5, 60, 170); } }, J.icon('minus')),
          h('span', { class: 'mono' }, b.size + '%'),
          h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Maior', onClick: function () { step('size', 5, 60, 170); } }, J.icon('plus')),
          h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Mais transparente', onClick: function () { step('op', -10, 30, 100); } }, J.icon('down')),
          h('span', { class: 'mono' }, b.op + '%'),
          h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Mais opaco', onClick: function () { step('op', 10, 30, 100); } }, J.icon('up'))));
        box.appendChild(U.seg([{ v: 'move', l: 'Arrastar' }, { v: 'test', l: 'Testar' }], cfg.mode === 'test' ? 'test' : 'move', function (v) { setMode(v); }));
        box.appendChild(h('div', { class: 'row wrap' },
          h('button', { type: 'button', class: 'ghost sm' + (cfg.grid ? ' on' : ''), onClick: function () { cfg.grid = !cfg.grid; layout(); drawFull(); drawTools(); } }, 'Grade'),
          h('button', { type: 'button', class: 'ghost sm' + (cfg.thumb ? ' on' : ''), onClick: function () { cfg.thumb = !cfg.thumb; layout(); drawFull(); drawTools(); } }, 'Polegar'),
          U.btn('Salvar', { sm: true, icon: 'star', onClick: function () { J.saved.add(curItem()); J.history.add(curItem()); J.toast('Layout salvo', 'ok'); } })));
        return box;
      }
      function drawFull() { if (!full) return; var old = full.querySelector('.hud-pan'); if (old) old.remove(); full.appendChild(miniControls()); }
      function enterFull() {
        if (full) return;
        full = h('div', { class: 'hud-full' });
        var wrap = h('div', { class: 'hud-sw' }); full.appendChild(wrap);
        wrap.appendChild(stage);
        full.appendChild(h('button', { type: 'button', class: 'ibtn hud-x', 'aria-label': 'Sair da tela cheia', onClick: exitFull }, J.icon('close')));
        full.appendChild(h('div', { class: 'hud-hint' }, 'Gire o celular para deitar a tela'));
        document.getElementById('layer').appendChild(full);
        document.body.classList.add('immersive'); stage.classList.add('big');
        drawFull();
        try { var p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(function () { if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape'); }).catch(function () { /* ok: sem trava de orientação */ }); } catch (e) { /* ignore */ }
        setTimeout(layout, 60);
      }
      function exitFull() {
        if (!full) return;
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ }
        try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { /* ignore */ }
        stage.classList.remove('big'); stageHost.appendChild(stage);
        if (full.parentNode) full.parentNode.removeChild(full); full = null;
        document.body.classList.remove('immersive'); layout();
      }
      var fsHandler = function () { if (!document.fullscreenElement && full) exitFull(); };
      document.addEventListener('fullscreenchange', fsHandler);
      cleanup.push(function () { document.removeEventListener('fullscreenchange', fsHandler); try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ } try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { /* ignore */ } });

      requestAnimationFrame(layout);
      persist();
      return function () { cleanup.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); };
    }
  });
})();
