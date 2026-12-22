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

  /* =========================================================== ASSISTENTE JHÔNATA */
  var QUICK = ['Minha mira está passando da cabeça', 'Está difícil puxar capa', 'A mira está muito lenta', 'Difícil controlar o Ponto Vermelho', 'Não acerto alvo em movimento', 'Perco o controle de longe'];
  J.router.add('assistente', {
    title: 'Assistente', parent: 'c-sensi', tab: 'c-sensi',
    render: function (page) {
      J.append(page, U.head('Ajuda local', ['Assistente ', h('em', null, 'Jhônata')], 'Conte o que sente na mira. O assistente roda no seu aparelho, por regras do app, e funciona offline.'));
      page.appendChild(U.callout('', 'info', 'Não é uma IA online e não garante acerto. Ele traduz o que você sente em ajustes pequenos (no máximo 3 por vez) para testar no treino.'));
      var list = X.recs(), S = { rec: list[0] || null }, log = J.store.get('assist9', []);
      if (list.length) { page.appendChild(U.sec('01', 'Sensibilidade que você usa')); page.appendChild(X.recSelect(list, S.rec.key, function (r) { S.rec = r; }, 'Sensibilidade base')); }
      else page.appendChild(h('p', { class: 'note mt2' }, 'Sem uma sensibilidade gerada, eu explico o que fazer mas não proponho números. ', U.link('#/sensi', 'Gerar agora')));
      page.appendChild(U.sec(list.length ? '02' : '01', 'Conversa'));
      var chat = h('div', { class: 'chat', 'aria-live': 'polite' }), chips = h('div', { class: 'chips mt1' }), form = h('form', { class: 'chatf', onSubmit: function (e) { e.preventDefault(); send(inp.value); } });
      var inp = h('input', { class: 'in', type: 'text', maxlength: 200, placeholder: 'Ex.: a mira está passando da cabeça', 'aria-label': 'Mensagem para o assistente' });
      form.appendChild(inp); form.appendChild(h('button', { type: 'submit', class: 'btn sm' }, h('span', { class: 't' }, 'Enviar')));
      page.appendChild(chat); page.appendChild(chips); page.appendChild(form);
      QUICK.forEach(function (q) { chips.appendChild(h('button', { type: 'button', class: 'chip', onClick: function () { send(q); } }, q)); });
      function bubble(who, node) { var b = h('div', { class: 'bub ' + who }, node); chat.appendChild(b); return b; }
      function reply(q) {
        var r = E.assist(q, { values: S.rec ? X.vals(S.rec.data.values) : null }), box = h('div', { class: 'stack tight' }, h('p', null, r.text));
        if (r.changes && r.changes.length) {
          r.changes.forEach(function (c) { box.appendChild(h('div', { class: 'adj' }, h('div', { class: 'grow' }, h('b', null, c.l), h('small', null, c.why)), h('span', { class: 'mono dim' }, String(c.from)), J.icon('right', 's'), h('b', { class: 'adj-n' }, String(c.to)))); });
          box.appendChild(h('div', { class: 'row wrap' }, U.copyBtn('Copiar', function () { return ['JHÔNATA SENSI · ajuste do assistente', ''].concat(E.sensiLines(r.values)).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Sensibilidade copiada' }),
            U.btn('Salvar como nova', { sm: true, icon: 'star', onClick: function () { X.saveSensi(r.values, X.nameOf(S.rec) + ' · Assistente', 'Ajuste proposto', S.rec); J.toast('Salva em Minhas sensibilidades', 'ok'); } })));
        }
        if (r.links && r.links.length) box.appendChild(h('div', { class: 'row wrap' }, r.links.map(function (l) { return U.link('#/' + l[0], l[1]); })));
        return { node: box, text: r.text };
      }
      function send(text) {
        text = String(text || '').trim().slice(0, 200); if (!text) return;
        inp.value = ''; bubble('me', h('p', null, text));
        var a = reply(text); bubble('bot', a.node);
        log.unshift({ ts: Date.now(), q: text, a: a.text.slice(0, 160) }); log = log.slice(0, 30); J.store.set('assist9', log);
        if (chat.lastChild && chat.lastChild.scrollIntoView) chat.lastChild.scrollIntoView({ block: 'nearest', behavior: J.reducedMotion() ? 'auto' : 'smooth' });
      }
      bubble('bot', h('p', null, 'Oi. O que você está sentindo na mira? Toque em uma sugestão abaixo ou escreva do seu jeito.'));
      if (log.length) {
        page.appendChild(U.sec('', 'Perguntas recentes'));
        var rec = h('div', { class: 'stack tight' });
        log.slice(0, 5).forEach(function (l) { rec.appendChild(h('button', { type: 'button', class: 'item', onClick: function () { send(l.q); } }, h('span', { class: 'ii' }, J.icon('chat')), h('span', { style: { textAlign: 'left' } }, h('b', null, l.q), h('small', null, J.timeAgo(l.ts))), h('span'))); });
        rec.appendChild(U.btn('Limpar perguntas', { kind: 'ghost', sm: true, icon: 'trash', onClick: function () { log = []; J.store.set('assist9', []); J.router.render(); } }));
        page.appendChild(rec);
      }
    }
  });
})();
