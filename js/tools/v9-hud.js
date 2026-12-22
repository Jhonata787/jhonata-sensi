/* EDITOR DE HUD 9.0 — palco horizontal, arrastar e redimensionar, modelos de 2 a 5 dedos, layouts salvos.
 * O app não altera o HUD do Free Fire: serve para planejar, guardar e copiar as posições.
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data, X = J.util;
  var ASPECT = 20 / 9;

  function load() {
    var s = J.store.get('hud9', null) || {};
    s.layouts = s.layouts && typeof s.layouts === 'object' ? s.layouts : {}; s.byFingers = s.byFingers && typeof s.byFingers === 'object' ? s.byFingers : {};
    return s;
  }
  var SHORT = { fire1: 'TIRO', fire2: 'TIRO', fire3: 'TIRO', joy: '', jump: 'PULAR', crouch: 'AGACH.', prone: 'DEITAR', reload: 'RECAR.', scope: 'MIRA', grenade: 'GRAN.', swap: 'TROCAR', mini: 'MAPA' };

  J.router.add('hud9', {
    title: 'Editor de HUD', parent: 'c-pers', tab: 'mais',
    render: function (page) {
      J.append(page, U.head('Posição dos botões', ['Editor de ', h('em', null, 'HUD')], 'Arraste os botões na tela deitada, ajuste tamanho e opacidade e salve o layout para cada quantidade de dedos.'));
      var H = load(), pc = J.playerCfg.get();
      var W = H.work && E.hud9.valid(H.work) ? H.work : null;
      if (!W) { var f0 = pc.fingers && D.HUD9_TPL[pc.fingers] ? pc.fingers : 3; var sid = H.byFingers[f0], sl = sid && H.layouts[sid]; W = sl ? X.clone(sl) : E.hud9.layout(f0); }
      var sel = 'fire1', dirty = false, snap = false;
      function persist() { H.work = W; J.store.set('hud9', H); }

      /* ---------------------------------------------------------------- palco */
      var wrap = h('div', { class: 'hud9-wrap' }), stage = h('div', { class: 'hud9-stage', 'aria-label': 'Palco do HUD (tela deitada)' }), tools = h('div', { class: 'hud9-fs' });
      wrap.appendChild(stage); wrap.appendChild(tools); page.appendChild(h('div', { class: 'mt2' }, wrap));
      var els = {}, ro = window.ResizeObserver ? new ResizeObserver(place) : null;
      D.HUD9_ORDER.forEach(function (id) {
        var def = D.HUD9_EL[id], el = h('div', { class: 'hud9-el t-' + def.t + (def.ref ? ' ref' : ''), 'data-id': id, role: 'button', tabindex: '0', 'aria-label': def.l }, h('span', null, SHORT[id] || ''));
        el.addEventListener('pointerdown', function (e) { down(e, id, el); });
        el.addEventListener('keydown', function (e) { key(e, id); });
        stage.appendChild(el); els[id] = el;
      });
      stage.addEventListener('pointerdown', function (e) { if (e.target === stage) { sel = ''; paintSel(); drawCtl(); } });
      if (ro) ro.observe(stage); else window.addEventListener('resize', place);
      function place() {
        var sh = stage.clientHeight, sw = stage.clientWidth; if (!sh) return;
        D.HUD9_ORDER.forEach(function (id) {
          var e = W.els[id], el = els[id]; if (!e) return;
          var px = Math.round(sh * 0.18 * e.size / 100);
          el.style.display = e.on ? '' : 'none'; el.style.width = px + 'px'; el.style.height = px + 'px';
          el.style.left = (e.x * 100) + '%'; el.style.top = (e.y * 100) + '%'; el.style.opacity = String(e.op / 100);
          el.style.fontSize = Math.max(7, Math.round(px * 0.17)) + 'px';
        });
        paintSel(); overlaps();
      }
      function paintSel() { D.HUD9_ORDER.forEach(function (id) { els[id].classList.toggle('sel', id === sel); }); J.$$('.chip[data-id]', chipBox).forEach(function (c) { c.classList.toggle('on', c.dataset.id === sel); }); }
      var drag = null;
      function down(ev, id, el) {
        ev.preventDefault(); ev.stopPropagation(); sel = id; paintSel(); drawCtl();
        var r = stage.getBoundingClientRect(), e = W.els[id];
        drag = { id: id, pid: ev.pointerId, dx: ev.clientX - (r.left + e.x * r.width), dy: ev.clientY - (r.top + e.y * r.height) };
        try { el.setPointerCapture(ev.pointerId); } catch (x) { /* ignore */ }
        el.classList.add('drag');
        el.onpointermove = function (m) {
          if (!drag || m.pointerId !== drag.pid) return; var rr = stage.getBoundingClientRect(), cur = W.els[drag.id];
          var nx = (m.clientX - drag.dx - rr.left) / rr.width, ny = (m.clientY - drag.dy - rr.top) / rr.height;
          if (snap) { nx = Math.round(nx * 40) / 40; ny = Math.round(ny * 20) / 20; }
          var c = E.hud9.clampEl({ on: cur.on, x: nx, y: ny, size: cur.size, op: cur.op }, rr.width / rr.height); cur.x = c.x; cur.y = c.y; dirty = true; place(); posTxt();
        };
        var stop = function (m) { if (drag && m.pointerId === drag.pid) { drag = null; el.classList.remove('drag'); el.onpointermove = null; el.onpointerup = null; el.onpointercancel = null; persist(); } };
        el.onpointerup = stop; el.onpointercancel = stop;
      }
      function key(e, id) {
        var st = e.shiftKey ? 0.05 : 0.01, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]; if (!d) return;
        e.preventDefault(); var cur = W.els[id], r = stage.getBoundingClientRect(), c = E.hud9.clampEl({ on: cur.on, x: cur.x + d[0], y: cur.y + d[1], size: cur.size, op: cur.op }, r.width / r.height);
        cur.x = c.x; cur.y = c.y; dirty = true; place(); posTxt(); persist();
      }

      /* ---------------------------------------------------------------- tela cheia */
      function fsOn() { return document.fullscreenElement === wrap; }
      function fsBar() {
        J.empty(tools);
        tools.appendChild(U.btn('Sair', { kind: 'ghost', sm: true, icon: 'back', onClick: function () { if (document.exitFullscreen) document.exitFullscreen(); } }));
        tools.appendChild(h('b', { class: 'fs-n' }, sel ? D.HUD9_EL[sel].l : 'Toque em um botão'));
        tools.appendChild(U.btn('−', { kind: 'ghost', sm: true, onClick: function () { bump(-5); } })); tools.appendChild(U.btn('+', { kind: 'ghost', sm: true, onClick: function () { bump(5); } }));
      }
      function bump(d) { if (!sel) return; var e = W.els[sel]; e.size = J.clamp(e.size + d, 40, 200); dirty = true; place(); persist(); drawCtl(); }
      document.addEventListener('fullscreenchange', onFs);
      function onFs() {
        if (fsOn()) { wrap.classList.add('full'); fsBar(); try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () { /* nem todo navegador deixa */ }); } catch (e) { /* ignore */ } }
        else { wrap.classList.remove('full'); try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ } }
        setTimeout(place, 60);
      }
      var fsBtn = U.btn('Tela cheia deitada', { icon: 'hud', onClick: function () {
        if (wrap.requestFullscreen) wrap.requestFullscreen().catch(function () { J.toast('O navegador não liberou a tela cheia. Gire o celular e use o palco normal.', 'warn', 3600); });
        else J.toast('Este navegador não tem tela cheia. Gire o celular e use o palco normal.', 'warn', 3600);
      } });

      /* ---------------------------------------------------------------- controles */
      var posBox = h('p', { class: 'note mono' }), ctl = h('div', { class: 'panel stack' }), chipBox = h('div', { class: 'chips' }), warnBox = h('div', { class: 'stack tight' });
      function posTxt() { var e = sel && W.els[sel]; posBox.textContent = e ? D.HUD9_EL[sel].l + ' · x ' + Math.round(e.x * 100) + '% · y ' + Math.round(e.y * 100) + '%' : 'Toque em um botão para editar.'; }
      function overlaps() {
        J.empty(warnBox); var sh = stage.clientHeight, sw = stage.clientWidth; if (!sh) return; var on = D.HUD9_ORDER.filter(function (id) { return W.els[id].on; }), bad = [];
        for (var i = 0; i < on.length; i++) for (var j = i + 1; j < on.length; j++) {
          var a = W.els[on[i]], b = W.els[on[j]], ra = sh * 0.18 * a.size / 200, rb = sh * 0.18 * b.size / 200;
          if (Math.hypot((a.x - b.x) * sw, (a.y - b.y) * sh) < (ra + rb) * 0.8) bad.push(D.HUD9_EL[on[i]].l + ' e ' + D.HUD9_EL[on[j]].l);
        }
        if (bad.length) warnBox.appendChild(U.callout('warn', 'warn', 'Botões muito juntos: ' + bad.slice(0, 3).join('; ') + (bad.length > 3 ? ' e mais ' + (bad.length - 3) : '') + '. O dedo pode tocar nos dois.'));
      }
      function drawChips() {
        J.empty(chipBox);
        D.HUD9_ORDER.forEach(function (id) { chipBox.appendChild(h('button', { type: 'button', class: 'chip' + (id === sel ? ' on' : '') + (W.els[id].on ? '' : ' off'), 'data-id': id, 'aria-pressed': id === sel ? 'true' : 'false', onClick: function () { sel = id; paintSel(); drawCtl(); posTxt(); } }, D.HUD9_EL[id].l, h('small', null, W.els[id].on ? 'ligado' : 'oculto'))); });
      }
      function drawCtl() {
        J.empty(ctl); drawChips(); posTxt();
        var e = sel && W.els[sel];
        if (!e) { ctl.appendChild(h('p', { class: 'note' }, 'Escolha um botão no palco ou na lista abaixo.')); ctl.appendChild(chipBox); return; }
        ctl.appendChild(h('div', { class: 'row between' }, h('b', null, D.HUD9_EL[sel].l), U.switchRow('Mostrar', null, e.on, function (v) { e.on = v; dirty = true; place(); persist(); drawCtl(); }).lastChild));
        ctl.appendChild(U.range({ label: 'Tamanho', min: 40, max: 200, value: e.size, fmt: function (v) { return v + '%'; }, onInput: function (v) { e.size = v; dirty = true; place(); } }).el);
        ctl.appendChild(U.range({ label: 'Opacidade', min: 30, max: 100, value: e.op, fmt: function (v) { return v + '%'; }, onInput: function (v) { e.op = v; dirty = true; place(); } }).el);
        ctl.appendChild(posBox); ctl.appendChild(chipBox);
      }
      page.appendChild(h('div', { class: 'row wrap mt1' }, fsBtn, U.btn('Grade', { kind: 'ghost', icon: 'grid', onClick: function () { stage.classList.toggle('grid'); } }),
        U.btn('Encaixe', { kind: 'ghost', icon: 'crosshair', onClick: function () { snap = !snap; J.toast(snap ? 'Encaixe na grade ligado' : 'Encaixe desligado'); } })));
      page.appendChild(h('p', { class: 'note dim mt1' }, 'Dica: no celular em pé o palco fica pequeno. Use "Tela cheia deitada" para editar com mais espaço.'));
      page.appendChild(warnBox);
      page.appendChild(U.sec('01', 'Botão selecionado')); page.appendChild(ctl);
      drawCtl();

      /* ---------------------------------------------------------------- modelos */
      page.appendChild(U.sec('02', 'Modelos por dedos'));
      var tplBox = h('div', { class: 'stack' }); page.appendChild(tplBox);
      function drawTpl() {
        J.empty(tplBox);
        tplBox.appendChild(U.seg([2, 3, 4, 5].map(function (n) { return { v: n, l: n + ' dedos' }; }), W.fingers, function (n) { setFingers(+n); }));
        tplBox.appendChild(h('p', { class: 'note' }, D.HUD9_TPL[W.fingers].desc));
        tplBox.appendChild(h('div', { class: 'row wrap' }, U.btn('Restaurar modelo de ' + W.fingers + ' dedos', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () {
          J.confirm('Restaurar o modelo?', 'Os botões voltam às posições originais do modelo de ' + W.fingers + ' dedos. Layouts já salvos não mudam.', 'Restaurar').then(function (ok) { if (!ok) return; W.els = E.hud9.template(W.fingers); dirty = false; place(); drawCtl(); persist(); });
        } })));
      }
      function setFingers(n) {
        function go() {
          var id = H.byFingers[n], lay = id && H.layouts[id];
          W = lay ? X.clone(lay) : E.hud9.layout(n); dirty = false; sel = 'fire1'; persist(); drawTpl(); place(); drawCtl(); drawLayouts();
          J.toast(lay ? 'Layout salvo de ' + n + ' dedos carregado' : 'Modelo de ' + n + ' dedos carregado', 'ok');
        }
        if (dirty) J.confirm('Trocar de modelo?', 'Você mexeu no layout atual e não salvou. Trocar descarta essas mudanças (os layouts salvos ficam).', 'Trocar').then(function (ok) { if (ok) go(); else drawTpl(); });
        else go();
      }
      drawTpl();

      /* ---------------------------------------------------------------- layouts salvos */
      page.appendChild(U.sec('03', 'Layouts salvos'));
      var nm = X.input({ label: 'Nome do layout', value: W.name, ph: 'Ex.: Meu HUD de 4 dedos', max: 40, onInput: function (e) { W.name = e.target.value; } });
      page.appendChild(h('div', { class: 'panel stack' }, U.field('Nome', nm), h('div', { class: 'row wrap' },
        U.btn('Salvar layout', { icon: 'check', onClick: function () {
          var name = (W.name || '').trim() || 'Layout ' + W.fingers + ' dedos', id = W.id && H.layouts[W.id] ? W.id : J.uid();
          W.id = id; W.name = name; W.ts = Date.now(); H.layouts[id] = X.clone(W); H.byFingers[W.fingers] = id; H.cur = id; dirty = false; persist();
          J.toast('Layout "' + name + '" salvo', 'ok'); drawLayouts();
        } }),
        U.copyBtn('Copiar posições', function () { var st = E.lastState(); return E.hud9.text(W, st ? st.name : ''); }, { kind: 'ghost', msg: 'Posições copiadas' }))));
      var lbox = h('div', { class: 'stack tight mt1' }); page.appendChild(lbox);
      function drawLayouts() {
        J.empty(lbox);
        var ids = Object.keys(H.layouts).sort(function (a, b) { return (H.layouts[b].ts || 0) - (H.layouts[a].ts || 0); });
        if (!ids.length) { lbox.appendChild(h('p', { class: 'note' }, 'Nenhum layout salvo ainda. Monte um e toque em "Salvar layout".')); return; }
        ids.forEach(function (id) {
          var L = H.layouts[id], isCur = W.id === id;
          lbox.appendChild(h('div', { class: 'item' }, h('span', { class: 'ii' }, J.icon('hud')), h('span', null, h('b', null, L.name + (isCur ? ' · aberto' : '')), h('small', null, L.fingers + ' dedos · ' + X.dateTxt(L.ts) + (H.byFingers[L.fingers] === id ? ' · padrão de ' + L.fingers + ' dedos' : ''))),
            h('span', { class: 'item-acts' },
              h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Abrir layout', onClick: function () { W = X.clone(L); W.id = id; dirty = false; sel = 'fire1'; persist(); drawTpl(); nm.value = W.name; place(); drawCtl(); drawLayouts(); J.toast('Layout aberto', 'ok'); } }, J.icon('check')),
              h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Duplicar layout', onClick: function () { var c = X.clone(L); c.id = J.uid(); c.name = (L.name + ' (cópia)').slice(0, 40); c.ts = Date.now(); H.layouts[c.id] = c; persist(); drawLayouts(); J.toast('Layout duplicado', 'ok'); } }, J.icon('copy')),
              h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Renomear layout', onClick: function () {
                var inp = X.input({ label: 'Novo nome', value: L.name, max: 40 });
                J.sheet({ title: 'Renomear layout', body: inp, actions: [{ label: 'Cancelar' }, { label: 'Salvar', kind: 'primary', onClick: function () { var v = inp.value.trim(); if (v) { L.name = v.slice(0, 40); if (W.id === id) { W.name = L.name; nm.value = L.name; } persist(); drawLayouts(); } } }] });
              } }, J.icon('sliders')),
              h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Excluir layout', onClick: function () {
                J.confirm('Excluir o layout?', L.name, 'Excluir', true).then(function (ok) { if (!ok) return; delete H.layouts[id]; Object.keys(H.byFingers).forEach(function (f) { if (H.byFingers[f] === id) delete H.byFingers[f]; }); if (H.cur === id) H.cur = null; if (W.id === id) W.id = ''; persist(); drawLayouts(); });
              } }, J.icon('trash')))));
        });
      }
      drawLayouts();
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/hud', 'Botão de tiro (clássico)'), U.link('#/ajuda?t=hud', 'Tutorial')));
      page.appendChild(h('p', { class: 'note dim mt1' }, 'O app não muda o HUD do jogo. Reproduza as posições no editor de HUD do próprio Free Fire. As porcentagens são medidas com o celular deitado, a partir do canto superior esquerdo.'));
      persist();
      setTimeout(place, 0);
      return function () { if (ro) ro.disconnect(); else window.removeEventListener('resize', place); document.removeEventListener('fullscreenchange', onFs); if (fsOn() && document.exitFullscreen) document.exitFullscreen(); };
    }
  });
})();
