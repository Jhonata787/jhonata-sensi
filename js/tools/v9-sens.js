/* SENSIBILIDADE 9.0 — Sensi por arma, Analisador de sensi e Assistente Jhônata.
 * O Free Fire tem sensibilidade por MIRA (Geral, Ponto Vermelho, 2x, 4x, AWM, Olhadinha), não por arma.
 * Aqui a arma só indica qual campo manda e propõe um ajuste pequeno e opcional.
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data, X = J.util;
  var FL = {}; D.FIELDS.forEach(function (f) { FL[f.k] = f.l; });

  function pickBase(page, list, S, onChange) {
    page.appendChild(U.sec('01', 'Sensibilidade base'));
    page.appendChild(X.recSelect(list, S.rec.key, function (r) { S.rec = r; onChange(); }, 'Sensibilidade base'));
  }

  /* =========================================================== SENSI POR ARMA */
  J.router.add('arma', {
    title: 'Sensi por arma', parent: 'c-sensi', tab: 'c-sensi',
    render: function (page) {
      J.append(page, U.head('Arma e mira', ['Sensi por ', h('em', null, 'arma')], 'No Free Fire a sensibilidade é por mira, não por arma. Aqui você vê qual campo manda em cada arma e testa um ajuste pequeno.'));
      page.appendChild(U.callout('', 'info', h('b', null, 'Sem controle por arma no jogo. '), 'Cada arma usa o campo da mira que você coloca nela. O app não inventa uma sensibilidade para cada arma: ele aponta o campo e propõe 2 a 3 pontos de ajuste.'));
      var list = X.recs();
      if (!list.length) { X.needSensi(page); return; }
      var prefs = J.store.get('weapon9', {}), S = { rec: list[0], wid: 'ak', scope: '', style: 'equil' };
      var host = h('div', { class: 'stack mt2', 'aria-live': 'polite' });
      pickBase(page, list, S, draw);
      page.appendChild(U.sec('02', 'Arma'));
      var wbox = h('div', { class: 'chips' });
      D.WEAPONS.forEach(function (w) {
        wbox.appendChild(h('button', { type: 'button', class: 'chip' + (w.id === S.wid ? ' on' : ''), 'aria-pressed': w.id === S.wid ? 'true' : 'false', onClick: function () { S.wid = w.id; S.scope = (prefs[w.id] || {}).scope || ''; S.style = (prefs[w.id] || {}).style || 'equil'; drawChips(); draw(); } }, w.n));
      });
      function drawChips() { J.$$('.chip', wbox).forEach(function (c, i) { var on = D.WEAPONS[i].id === S.wid; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }
      page.appendChild(wbox); page.appendChild(host);
      function draw() {
        J.empty(host);
        var W = D.WEAPONS.filter(function (w) { return w.id === S.wid; })[0];
        if (!S.scope || W.field.indexOf(S.scope) < 0) S.scope = W.field[0];
        var r = E.weaponProfile(S.wid, S.scope, S.style, S.rec.data.values), base = X.vals(S.rec.data.values);
        host.appendChild(h('div', { class: 'panel stack' }, h('div', { class: 'row between' }, h('div', null, h('div', { class: 'kicker' }, h('b', null, '■ '), W.cls + ' · ' + W.range), h('h3', { class: 'res-t' }, W.n)), h('span', { class: 'badge red' }, 'Manda: ' + FL[S.scope])),
          h('p', { class: 'note' }, W.tip)));
        if (W.field.length > 1) host.appendChild(U.field('Mira que você usa nesta arma', U.seg(W.field.map(function (k) { return { v: k, l: FL[k] }; }), S.scope, function (v) { S.scope = v; draw(); })));
        host.appendChild(U.field('Preferência de uso', U.seg(Object.keys(D.WEAPON_STYLES).map(function (k) { return { v: k, l: D.WEAPON_STYLES[k].label }; }), S.style, function (v) { S.style = v; draw(); }, true), D.WEAPON_STYLES[S.style].desc));
        var t = h('div', { class: 'cmp' }, h('div', { class: 'cmp-h' }, h('span'), h('b', null, 'Atual'), h('b', null, 'Ajustada'), h('b', null, 'Dif.')));
        D.FIELDS.forEach(function (f) {
          var d = r.values[f.k] - base[f.k], on = f.k === S.scope || (S.scope === 'redDot' && f.k === 'geral' && d);
          t.appendChild(h('div', { class: 'cmp-r' + (on ? ' hi' : '') }, h('span', null, f.l), h('b', { class: 'mono' }, String(base[f.k])), h('b', { class: 'mono' }, String(r.values[f.k])), h('b', { class: 'mono ' + (d > 0 ? 'pos' : d < 0 ? 'neg' : 'dim') }, X.sgn(d))));
        });
        host.appendChild(t);
        r.warn.forEach(function (w) { host.appendChild(U.callout('warn', 'warn', w)); });
        if (!r.changes.length) host.appendChild(h('p', { class: 'note' }, 'No modo "Equilibrado" nada muda: o campo ' + FL[S.scope] + ' já é o que manda. Experimente "Puxada rápida" ou "Controle".'));
        host.appendChild(h('div', { class: 'row wrap' },
          U.copyBtn('Copiar ajustada', function () { return ['JHÔNATA SENSI · ' + W.n + ' · mira ' + FL[S.scope] + ' · ' + D.WEAPON_STYLES[S.style].label, ''].concat(E.sensiLines(r.values)).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Sensibilidade copiada' }),
          U.btn('Salvar como nova', { sm: true, icon: 'star', disabled: !r.changes.length, onClick: function () { X.saveSensi(r.values, X.nameOf(S.rec) + ' · ' + W.n, D.WEAPON_STYLES[S.style].label, S.rec, { styleLabel: W.n }); J.toast('Salva em Minhas sensibilidades', 'ok'); } }),
          U.btn('Guardar preferência', { kind: 'ghost', sm: true, icon: 'bookmark', onClick: function () { prefs[S.wid] = { scope: S.scope, style: S.style, ts: Date.now() }; J.store.set('weapon9', prefs); J.toast('Preferência de ' + W.n + ' guardada', 'ok'); } })));
        host.appendChild(h('p', { class: 'note dim' }, 'Teste 5 minutos no treino com a arma. Se a mira passar da cabeça, volte 3 pontos no campo ' + FL[S.scope] + '; se ficar no peito, suba 3.'));
      }
      draw();
    }
  });

  /* =========================================================== ANALISADOR */
  J.router.add('analisador', {
    title: 'Analisador', parent: 'c-sensi', tab: 'c-sensi',
    render: function (page, ctx) {
      J.append(page, U.head('Equilíbrio', ['Analisador de ', h('em', null, 'sensi')], 'Veja como os seis campos se relacionam. Valor alto ou baixo não é bom nem ruim: o que importa é o que funciona para você.'));
      var list = X.recs();
      if (!list.length) { X.needSensi(page); return; }
      var S = { rec: list.filter(function (r) { return r.key === ctx.query.k; })[0] || list[0] };
      var host = h('div', { class: 'stack mt2', 'aria-live': 'polite' });
      pickBase(page, list, S, draw); page.appendChild(host);
      function draw() {
        J.empty(host);
        var r = S.rec, pc = J.playerCfg.get(), dev = r.data.device && r.data.device.tier ? r.data.device : null, an;
        try { an = E.analyze(r.data.values, { device: dev, gen: (r.data.input && r.data.input.gen) || 'ranqueada', fingers: pc.fingers, tags: pc.tags, dpi: J.dpiCfg.get() }); }
        catch (e) { console.error(e); an = E.analyze(r.data.values, { tags: pc.tags }); }
        var series = [{ vals: an.values, cls: 'a', label: 'Sua sensibilidade' }]; if (an.ref) series.push({ vals: an.ref, cls: 'ref', label: 'Referência do app' });
        host.appendChild(h('div', { class: 'panel stack' }, h('div', { class: 'row between' }, h('b', null, X.nameOf(r)), h('small', { class: 'dim' }, X.dateTxt(r.ts))), U.radar(series), U.legend(series)));
        host.appendChild(h('div', { class: 'two' }, U.gauge(an.coherence, 'Coerência', 'Ordem e proporção entre as miras', an.coherence >= 85 ? 'ok' : an.coherence >= 65 ? 'warn' : ''),
          h('div', { class: 'panel stack tight' }, U.kv([['Amplitude', an.spread + ' pontos'], ['PV − Geral', X.sgn(an.ratios.pvGeral)], ['2x / PV', Math.round(an.ratios.r2 * 100) + '%'], ['4x / PV', Math.round(an.ratios.r4 * 100) + '%'], ['AWM / PV', Math.round(an.ratios.rA * 100) + '%']]))));
        host.appendChild(U.sec('', 'O que o app observa'));
        an.flags.forEach(function (f) { host.appendChild(U.callout(f.k === 'ok' ? '' : 'warn', f.k === 'ok' ? 'check' : 'info', f.t)); });
        host.appendChild(U.sec('', 'Seus hábitos'));
        an.pref.forEach(function (t) { host.appendChild(h('p', { class: 'note' }, t)); });
        if (an.diff) {
          host.appendChild(U.sec('', 'Distância da referência'));
          host.appendChild(U.duoBars(an.values, an.ref, 'Sua', 'Referência'));
          host.appendChild(h('p', { class: 'note dim' }, an.refNote));
        }
        host.appendChild(U.sec('', 'Ajustes sugeridos'));
        if (!an.tips.length) host.appendChild(h('p', { class: 'note' }, 'Nenhum ajuste de ordem é necessário. Se algo incomodar no jogo, use a Calibração ou o Assistente.'));
        else {
          an.tips.forEach(function (t) { host.appendChild(h('div', { class: 'adj' }, h('div', { class: 'grow' }, h('b', null, t.l), h('small', null, t.why)), h('span', { class: 'mono dim' }, String(t.from)), J.icon('right', 's'), h('b', { class: 'adj-n' }, String(t.to)), h('span', { class: 'mono neg' }, X.sgn(t.to - t.from)))); });
          var nv = X.vals(an.values); an.tips.forEach(function (t) { nv[t.k] = t.to; });
          host.appendChild(h('div', { class: 'row wrap' }, U.copyBtn('Copiar ajustada', function () { return ['JHÔNATA SENSI · ajustada pelo analisador', ''].concat(E.sensiLines(nv)).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Sensibilidade copiada' }),
            U.btn('Salvar ajustada', { sm: true, icon: 'star', onClick: function () { X.saveSensi(nv, X.nameOf(r) + ' · Ajustada', 'Analisador', r); J.toast('Salva em Minhas sensibilidades', 'ok'); } })));
        }
        host.appendChild(h('div', { class: 'row wrap' }, U.link('#/calibrar', 'Calibrar'), U.link('#/lab', 'Abrir no LAB'), U.link('#/arma', 'Sensi por arma')));
      }
      draw();
    }
  });

})();
