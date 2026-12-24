/* TELA DE PROCESSAMENTO — mostra, na ordem, as etapas REAIS do cálculo da sensibilidade (E.start).
 * Cada frase aparece quando a etapa começa; o cálculo da etapa roda de verdade (job.steps[i].run());
 * a barra e a porcentagem só avançam depois que a etapa terminou, e o texto pequeno abaixo da frase
 * mostra o que a etapa calculou. A conta em si leva milissegundos; a tela segura cada etapa por um
 * tempo curto só para dar para ler (≈ 3,5 s no total). "Pular" termina na hora, com o mesmo resultado.
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, D = J.data;
  var NS = 'http://www.w3.org/2000/svg';
  var SHORT = { geral: 'GERAL', redDot: 'P. VERMELHO', scope2x: 'MIRA 2X', scope4x: 'MIRA 4X', awm: 'AWM', look: 'OLHADINHA' };
  var CIRC = 2 * Math.PI * 82;

  function sv(tag, attrs) {
    var e = document.createElementNS(NS, tag), k;
    for (k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function reticle() {
    var s = sv('svg', { viewBox: '0 0 240 240', class: 'proc-svg', 'aria-hidden': 'true', focusable: 'false' }), i, a, c, sn, r2;
    for (i = 0; i < 60; i++) {
      a = i * 6 * Math.PI / 180; c = Math.cos(a); sn = Math.sin(a); r2 = i % 5 === 0 ? 91 : 95;
      s.appendChild(sv('line', { class: 'tk' + (i % 5 === 0 ? ' m' : ''), x1: (120 + c * 101).toFixed(2), y1: (120 + sn * 101).toFixed(2), x2: (120 + c * r2).toFixed(2), y2: (120 + sn * r2).toFixed(2) }));
    }
    s.appendChild(sv('circle', { class: 'trk', cx: 120, cy: 120, r: 82 }));
    s.appendChild(sv('circle', { class: 'pgl', cx: 120, cy: 120, r: 82, transform: 'rotate(-90 120 120)', 'stroke-dasharray': CIRC.toFixed(2), 'stroke-dashoffset': CIRC.toFixed(2) }));
    s.appendChild(sv('circle', { class: 'pg', cx: 120, cy: 120, r: 82, transform: 'rotate(-90 120 120)', 'stroke-dasharray': CIRC.toFixed(2), 'stroke-dashoffset': CIRC.toFixed(2) }));
    [[120, 66, 120, 88], [120, 154, 120, 174], [66, 120, 88, 120], [154, 120, 174, 120]].forEach(function (l) {
      s.appendChild(sv('line', { class: 'xh', x1: l[0], y1: l[1], x2: l[2], y2: l[3] }));
    });
    var g = sv('g', { class: 'bk' });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) {
      var x = 120 + q[0] * 46, y = 120 + q[1] * 46;
      g.appendChild(sv('path', { d: 'M' + x + ' ' + (y - q[1] * 14) + 'V' + y + 'H' + (x - q[0] * 14) }));
    });
    s.appendChild(g);
    return s;
  }

  function burst(host) {
    if (!host || !host.animate) return;
    for (var i = 0; i < 18; i++) {
      var ang = (i * 20 + (i % 3) * 7) * Math.PI / 180, dist = 74 + (i * 37) % 56;
      var p = h('span', { class: 'proc-p' + (i % 2 ? ' w' : '') });
      host.appendChild(p);
      p.animate([
        { transform: 'translate(-50%,-50%) translate(0,0) scale(1)', opacity: 1 },
        { transform: 'translate(-50%,-50%) translate(' + (Math.cos(ang) * dist).toFixed(1) + 'px,' + (Math.sin(ang) * dist).toFixed(1) + 'px) scale(.3)', opacity: 0 }
      ], { duration: 650 + (i * 41) % 300, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    }
  }

  J.proc = {
    /* job = E.start(...) · o = { quick, deviceName } · devolve Promise<{ skipped, cancelled }> */
    play: function (job, o) {
      o = o || {};
      var reduced = J.reducedMotion(), per = reduced ? 80 : o.quick ? 150 : 300, steps = job.steps;
      var total = steps.reduce(function (a, s) { return a + s.w; }, 0);
      var prevFocus = document.activeElement;

      var phrase = h('p', { class: 'proc-phrase', 'aria-live': 'polite' });
      var detail = h('p', { class: 'proc-detail' });
      var pctN = h('b', null, '0'), bar = h('i'), barBox = h('div', { class: 'proc-bar', role: 'progressbar', 'aria-label': 'Progresso do cálculo', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, bar);
      var burstHost = h('div', { class: 'proc-burst', 'aria-hidden': 'true' });
      var pg = null, pgl = null, chips = {};
      var svg = reticle();
      pg = svg.querySelector('.pg'); pgl = svg.querySelector('.pgl');
      var chipList = h('ul', { class: 'proc-chips', 'aria-label': 'Campos da sensibilidade' });
      D.FIELDS.forEach(function (f) {
        var v = h('span', { class: 'pcx-v' }, '—');
        var li = h('li', { class: 'pcx' }, h('span', { class: 'pcx-l' }, SHORT[f.k] || f.l), v);
        chips[f.k] = { li: li, v: v }; chipList.appendChild(li);
      });
      var stepEls = steps.map(function (st) { return h('li', { class: 'pst' }, h('i'), h('span', null, st.phrase)); });
      var stepList = h('ol', { class: 'proc-steps', 'aria-label': 'Etapas do cálculo' }, stepEls);
      var skip = h('button', { type: 'button', class: 'proc-skip' }, 'Mostrar resultado', J.icon('chevron', 's'));
      var root = h('div', { class: 'proc', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'proc-t' },
        h('h2', { class: 'sr', id: 'proc-t' }, 'Calculando a sensibilidade para Free Fire'),
        skip,
        h('div', { class: 'proc-core' },
          h('div', { class: 'proc-badge' }, h('i'), 'Free Fire · sensibilidade sendo calculada'),
          h('div', { class: 'proc-ret' }, h('span', { class: 'ring r1' }), h('span', { class: 'ring r2' }), svg,
            h('div', { class: 'proc-pct' }, pctN, h('small', null, '%')),
            h('div', { class: 'proc-ok' }, J.icon('check', 'l')), burstHost),
          h('div', { class: 'proc-kick' }, 'Aparelho'),
          h('h3', { class: 'proc-dev' }, o.deviceName || 'Aparelho'),
          o.modeLabel ? h('p', { class: 'proc-mode' }, o.modeLabel) : null,
          phrase, detail, barBox, stepList, chipList));
      document.body.appendChild(root);

      return new Promise(function (resolve) {
        var idx = 0, cum = 0, shown = 0, finished = false, skipped = false, done = false, timers = [], raf = 0;

        function after(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
        function say(text) { J.empty(phrase); phrase.appendChild(h('span', { class: 'ph' }, text)); }
        function stepMark(cur) { stepEls.forEach(function (li, i) { li.classList.toggle('done', i < cur); li.classList.toggle('cur', i === cur); }); }
        function note(text) { detail.textContent = text || ''; }

        /* a porcentagem só sobe até o que já foi calculado */
        function setProgress(target, ms) {
          var pctT = Math.min(100, Math.round(target / total * 100)), from = shown, t0 = performance.now();
          bar.style.transition = pg.style.transition = pgl.style.transition = 'none';
          void bar.offsetWidth;
          var tr = ms > 0 ? (ms + 'ms linear') : 'none';
          bar.style.transition = 'width ' + tr; pg.style.transition = 'stroke-dashoffset ' + tr; pgl.style.transition = 'stroke-dashoffset ' + tr;
          bar.style.width = pctT + '%';
          var off = (CIRC * (1 - pctT / 100)).toFixed(2);
          pg.setAttribute('stroke-dashoffset', off); pgl.setAttribute('stroke-dashoffset', off);
          pg.style.strokeDashoffset = off; pgl.style.strokeDashoffset = off;
          barBox.setAttribute('aria-valuenow', String(pctT));
          cancelAnimationFrame(raf);
          if (ms <= 0) { shown = pctT; pctN.textContent = String(pctT); return; }
          (function tick(now) {
            var k = Math.min(1, ((now || performance.now()) - t0) / ms);
            shown = from + (pctT - from) * k; pctN.textContent = String(Math.round(shown));
            if (k < 1 && !done) raf = requestAnimationFrame(tick);
          })(t0);
        }

        function chipState(keys, state) {
          keys.forEach(function (k) { var c = chips[k]; if (c) { c.li.classList.remove('work', 'ok'); if (state) c.li.classList.add(state); } });
        }
        function showNumbers() {
          var out = job.ctx.out; if (!out) return;
          D.FIELDS.forEach(function (f, i) {
            var c = chips[f.k]; c.li.classList.remove('work'); c.li.classList.add('ok', 'num');
            c.li.style.animationDelay = (i * 70) + 'ms';
            c.v.textContent = String(out[i]);
          });
        }

        function cleanup() {
          done = true; cancelAnimationFrame(raf);
          timers.forEach(clearTimeout); timers = [];
          window.removeEventListener('hashchange', onHash); document.removeEventListener('keydown', onKey);
          if (root.parentNode) root.parentNode.removeChild(root);
          try { if (prevFocus && prevFocus.focus && document.body.contains(prevFocus)) prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        }
        function onHash() { if (done) return; cleanup(); resolve({ cancelled: true }); }
        function onKey(e) { if (e.key === 'Escape') doSkip(); }

        function finish() {
          if (finished) return; finished = true;
          setProgress(total, 0);
          say('Sensibilidade gerada'); note('Free Fire · escala 0–200'); stepMark(steps.length);
          root.classList.add('done');
          if (!reduced) burst(burstHost);
          J.vibe(18);
          after(function () {
            root.classList.add('out');
            after(function () { cleanup(); resolve({ skipped: skipped }); }, reduced ? 20 : 420);
          }, reduced ? 120 : skipped ? 380 : 650);
        }

        function doSkip() {
          if (finished || done) return;
          skipped = true; skip.disabled = true;
          timers.forEach(clearTimeout); timers = [];
          try {
            for (; idx < steps.length; idx++) { chipState(steps[idx].fields.filter(function (k) { return k !== 'final'; }), 'ok'); steps[idx].run(); }
          } catch (e) { console.error(e); }
          showNumbers(); finish();
        }

        function next() {
          if (finished || done) return;
          if (idx >= steps.length) { finish(); return; }
          var st = steps[idx];
          say(st.phrase); stepMark(idx);
          if (st.id !== 'final') chipState(st.fields, 'work');
          after(function () {
            var t0 = performance.now(), text;
            try { text = st.run(); } catch (e) { console.error(e); text = ''; }
            var real = performance.now() - t0;
            cum += st.w; idx++;
            setProgress(cum, Math.max(60, per - 20));
            note(text);
            if (st.id !== 'final') chipState(st.fields, 'ok');
            if (st.id === 'balance') showNumbers();
            after(next, Math.max(per - real, 30));
          }, 50);
        }

        skip.addEventListener('click', doSkip);
        window.addEventListener('hashchange', onHash);
        document.addEventListener('keydown', onKey);
        try { skip.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        setProgress(0, 0);
        requestAnimationFrame(function () { root.classList.add('shown'); });
        after(next, 100);
      });
    }
  };
})();
