/* DEIXAR MEU CELULAR LISO — objetivos em poucos toques, montados com os mesmos itens do Regedit. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, R = J.reg, UI = J.regUI;

  var GOALS = [
    { id: 'fluidez', l: 'Fluidez', d: 'Mantém a tela na taxa máxima real e deixa as animações enxutas.' },
    { id: 'anim', l: 'Reduzir animações', d: 'Animações do Android em 0,5x (metade do tempo).' },
    { id: 'bg', l: 'Organizar segundo plano', d: 'Encerra os apps que você marcar e limpa processos em cache.' },
    { id: 'jogos', l: 'Desempenho em jogos', d: 'Pede o modo Desempenho do Android ao Free Fire (quando houver suporte).' },
    { id: 'efeitos', l: 'Reduzir efeitos', d: 'Animações desligadas e vibração de toque desligada.' }
  ];
  function entriesFor(goals) {
    var map = {}, order = [];
    function put(id, p, on, why) { if (!map[id]) { order.push(id); map[id] = { id: id, p: p, on: on, why: why }; } else { Object.assign(map[id].p, p); map[id].on = map[id].on || on; map[id].why = why || map[id].why; } }
    if (goals.indexOf('fluidez') > -1) { put('hz-max', { mode: 'fixa' }, true, 'Tela na maior taxa suportada.'); put('anim-all', { scale: '0.5' }, true, 'Interface mais ágil.'); }
    if (goals.indexOf('anim') > -1) put('anim-all', { scale: '0.5' }, true, 'Animações em 0,5x.');
    if (goals.indexOf('bg') > -1) { put('bg-stop', { apps: [] }, true, 'Fecha os apps que você escolher.'); put('bg-killall', {}, true, 'Limpa processos em cache.'); put('bg-appops', { apps: [] }, false, 'Opcional: restringe apps escolhidos em segundo plano.'); }
    if (goals.indexOf('jogos') > -1) { put('game-mode', { mode: 'performance' }, true, 'Modo Desempenho do Android (pode aquecer).'); put('sys-compile', { pkg: 'com.dts.freefireth' }, false, 'Opcional: pré-compila o app (leva alguns minutos).'); }
    if (goals.indexOf('efeitos') > -1) { put('anim-all', { scale: '0' }, true, 'Animações desligadas.'); put('touch-haptic', {}, true, 'Sem vibração ao tocar.'); }
    return order.map(function (id) { return map[id]; });
  }

  J.router.add('liso', {
    title: 'Celular liso', parent: 'menu', tab: 'menu',
    render: function (page) {
      J.append(page, U.head('Fluidez sem promessa mágica', ['Deixar meu celular ', h('em', null, 'liso')],
        'Escolha o que quer melhorar. O app monta os comandos certos para o seu aparelho e a sua versão do Android.'));
      if (!UI.confirmed()) {
        page.appendChild(h('div', { class: 'mt2' }, U.callout('', 'info', 'Antes, identifique o aparelho. Os comandos mudam por modelo e por versão do Android.')));
        UI.gate(page, function () { J.router.render(); });
        return;
      }
      var st = E.lastState(), ctx = R.ctx(st);
      var bar = h('div', { class: 'mt2' }); page.appendChild(bar);
      U.deviceBar(bar, { extended: true, onChange: function () { var s = E.lastState(); if (s) J.store.set('regedit.ok', { id: s.id, ts: Date.now() }); J.router.render(); } });
      if (ctx.ios) { page.appendChild(h('div', { class: 'mt2' }, U.callout('red', 'warn', 'iPhone não usa Android: estes comandos não se aplicam.'))); return; }
      page.appendChild(h('div', { class: 'mt1' }, U.callout('warn', 'info', h('b', null, 'Sem promessa de FPS. '), 'Isto reduz o que atrapalha a sensação de fluidez (animações, apps em segundo plano). Calor, bateria e FPS do jogo dependem do aparelho.')));

      var goals = J.store.get('liso.goals', ['fluidez']);
      page.appendChild(U.sec('01', 'O que você quer?'));
      var gbox = h('div', { class: 'stack tight' }), out = h('div', { class: 'mt2' });
      page.appendChild(gbox);
      function drawGoals() {
        J.empty(gbox);
        GOALS.forEach(function (g) {
          var on = goals.indexOf(g.id) > -1;
          gbox.appendChild(h('button', { type: 'button', class: 'item gl' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onClick: function () {
            var i = goals.indexOf(g.id); if (i > -1) goals.splice(i, 1); else goals.push(g.id);
            J.store.set('liso.goals', goals); drawGoals(); drawPlan();
          } }, h('span', { class: 'ii' }, J.icon(on ? 'check' : 'plus')), h('span', { style: { textAlign: 'left' } }, h('b', null, g.l), h('small', null, g.d)), h('span')));
        });
      }
      page.appendChild(out);
      function drawPlan() {
        J.empty(out);
        if (!goals.length) { out.appendChild(h('div', { class: 'empty' }, h('b', null, 'Escolha um objetivo'), 'Toque em pelo menos um item acima para gerar os comandos.')); return; }
        out.appendChild(U.sec('02', 'Seu pacote'));
        out.appendChild(UI.profileBlock({ id: 'liso-' + goals.slice().sort().join('-'), title: 'Celular liso', entries: entriesFor(goals), ctx: ctx }));
        out.appendChild(h('div', { class: 'mt2' }, UI.hzExplainer()));
        out.appendChild(h('div', { class: 'row wrap mt2' }, U.link('#/regedit-reset', 'Reset total'), U.link('#/regedit-adb', 'Como autorizar'), U.link('#/brevent-lib', 'Biblioteca')));
      }
      drawGoals(); drawPlan();
    }
  });
})();
