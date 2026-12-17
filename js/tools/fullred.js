/* FULL VERMELHO — cinco perfis com sensibilidade calculada para o aparelho, mira, visual, precisão e capa.
 * Não existe "código mágico": cada perfil é um conjunto de ajustes coerentes + hábitos de treino.
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data;

  function list(arr) { var ul = h('ul', { class: 'bul' }); arr.forEach(function (t) { ul.appendChild(h('li', null, t)); }); return ul; }

  J.router.add('fullred', {
    title: 'Full Vermelho', parent: 'menu', tab: 'menu',
    render: function (page, ctx) {
      var pid = D.FULLRED[ctx.query.p] ? ctx.query.p : (J.store.get('fullred.last', 'rank'));
      if (!D.FULLRED[pid]) pid = 'rank';
      var dev = E.lastState(), P = D.FULLRED[pid];
      J.store.set('fullred.last', pid);

      J.append(page, U.head('Perfis de mira', ['Full ', h('em', null, 'Vermelho')], 'Escolha o perfil que combina com o seu jogo. Cada um traz sensibilidade calculada para o seu aparelho, ajustes de mira e hábitos de treino.'));
      page.appendChild(U.callout('warn', 'info', h('b', null, 'Não existe código mágico. '), 'Full Vermelho aqui é um conjunto de ajustes coerentes para você testar e treinar. Nenhum perfil garante capa.'));

      var rail = h('div', { class: 'rail mt2', role: 'tablist', 'aria-label': 'Perfis' });
      D.FULLRED_ORDER.forEach(function (k) {
        rail.appendChild(h('button', { type: 'button', role: 'tab', 'aria-selected': k === pid ? 'true' : 'false', class: 'chip' + (k === pid ? ' on' : ''), onClick: function () { J.router.go('fullred?p=' + k, true); } }, D.FULLRED[k].short, h('small', null, D.FULLRED[k].tag)));
      });
      page.appendChild(rail);

      page.appendChild(U.sec('01', 'Seu aparelho'));
      var bar = h('div'); page.appendChild(bar);
      U.deviceBar(bar, { onChange: function () { J.router.render(); } });

      var d = dev || E.defaultState();
      var res = E.generateSensi({ device: d, mode: P.mode, purpose: P.purpose, style: P.style, player: P.player, level: 5, variant: 0 });
      var text = ['JHÔNATA SENSI · ' + P.name, 'Aparelho: ' + d.name + ' (' + d.hz + ' Hz' + (d.ram ? ', ' + d.ram + ' GB' : '') + ')', ''].concat(E.sensiLines(res.values)).concat(['', 'Botão de tiro sugerido: ' + D.HUD_PRESETS[P.hud].label + '. Recomendação estimada: teste no treino.']).join('\n');

      page.appendChild(U.sec('02', P.name));
      page.appendChild(h('p', { class: 'lead' }, P.resumo));
      var box = h('div', { class: 'panel brk mt2' });
      box.appendChild(h('div', { class: 'kicker' }, h('b', null, '■ '), 'Sensibilidade do perfil'));
      var grid = h('div', { class: 'svg-grid mt1' });
      D.FIELDS.forEach(function (f) {
        var v = res.values[f.k];
        grid.appendChild(h('button', { type: 'button', class: 'sv', 'aria-label': f.l + ': ' + v + '. Toque para copiar.', onClick: function () { J.copy(String(v), f.l + ': ' + v + ' copiado'); } },
          h('span', { class: 'sv-l' }, f.l), h('span', { class: 'sv-n' }, String(v)), h('span', { class: 'meter' }, h('i', { style: { width: v / 2 + '%' } }))));
      });
      box.appendChild(grid);
      if (!dev || dev.estimated) box.appendChild(h('p', { class: 'note mt1' }, dev ? 'Aparelho com dados estimados: ' : 'Sem aparelho escolhido: usei um intermediário genérico. ', 'a recomendação é estimada.'));
      var item = function () { return { type: 'fullred', key: J.hash(pid + JSON.stringify(res.values) + d.id), title: P.name, sub: d.name, data: { p: pid, values: res.values, device: d.name, text: text } }; };
      var star = U.star(item);
      box.appendChild(h('div', { class: 'row wrap mt2' },
        U.copyBtn('Copiar perfil', function () { J.history.add(item()); return text; }, { cls: 'grow', msg: 'Perfil copiado' }),
        U.btn('Ajustar no gerador', { kind: 'ghost', icon: 'sliders', onClick: function () { J.store.set('sensi.last', { mode: P.mode, purpose: P.purpose, style: P.style, player: P.player, level: 5 }); J.router.go('sensi?modo=' + P.mode); } }),
        star.el));
      page.appendChild(box);

      var hp = D.HUD_PRESETS[P.hud];
      page.appendChild(U.sec('03', 'Botão de tiro sugerido'));
      page.appendChild(h('a', { class: 'item', href: '#/hud', onClick: function () { J.store.set('hud.pending', P.hud); } }, h('span', { class: 'ii' }, J.icon('fire')), h('span', null, h('b', null, hp.label), h('small', null, hp.desc)), J.icon('chevron', 's')));

      page.appendChild(U.sec('04', 'Ponto Vermelho')); page.appendChild(list(P.redDot));
      page.appendChild(U.sec('05', 'Mira (2x, 4x e AWM)')); page.appendChild(list(P.aim));
      page.appendChild(U.sec('06', 'Visual no jogo')); page.appendChild(list(P.visual));
      page.appendChild(U.sec('07', 'Dicas de precisão')); page.appendChild(list(P.precision));
      page.appendChild(U.sec('08', 'Dicas de capa')); page.appendChild(list(P.capa));
      page.appendChild(h('p', { class: 'note dim mt3' }, 'Os nomes das opções do jogo mudam conforme a versão. Se não achar uma, procure por termos parecidos em Configurações.'));
    }
  });
})();
