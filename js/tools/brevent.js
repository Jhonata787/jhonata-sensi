/* GERADOR DE CÓDIGOS BREVENT — biblioteca de comandos por categoria, com risco e compatibilidade.
 * Usa os mesmos itens do Regedit (mesma verificação, mesmo backup, mesmo desfazer).
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, R = J.reg, UI = J.regUI;

  var LIBCATS = [
    ['perf', 'Desempenho'], ['anim', 'Animações do Android'], ['fx', 'Efeitos visuais'], ['ui', 'Interface'], ['resp', 'Responsividade'],
    ['info', 'Informações do sistema'], ['bg', 'Apps em segundo plano'], ['game', 'Para jogos'], ['fluid', 'Fluidez'], ['restore', 'Restaurar']
  ];
  var MAP = {
    'game-mode': ['perf', 'game', 'restore'], 'sys-compile': ['perf', 'game', 'restore'], 'bg-trim': ['perf', 'bg'],
    'anim-all': ['anim', 'fluid', 'fx', 'restore'], 'anim-window': ['anim', 'restore'], 'anim-transition': ['anim', 'restore'], 'anim-animator': ['anim', 'restore'], 'anim-read': ['anim', 'info'],
    'touch-show': ['fx', 'ui'], 'touch-haptic': ['ui', 'fx', 'restore'], 'touch-timeout': ['ui', 'restore'], 'dpi-set': ['ui', 'restore'],
    'touch-long': ['resp', 'restore'], 'hz-max': ['resp', 'fluid', 'game', 'restore'], 'hz-read': ['resp', 'info'],
    'sys-diag': ['info'], 'sys-thermal': ['info', 'game'], 'sys-mem': ['info', 'game'], 'dpi-read': ['info', 'ui'],
    'bg-stop': ['bg', 'game'], 'bg-killall': ['bg'], 'bg-appops': ['bg', 'restore']
  };
  var LEFT_OUT = [
    ['Desativar apps ou serviços do sistema', 'Pode quebrar notificações, chamadas, atualizações ou a segurança do aparelho. Não entra.'],
    ['Apagar dados de apps', 'Faz você perder contas, progresso e conversas. Não entra.'],
    ['Trocar a resolução da tela (wm size)', 'Pode deixar a tela inutilizável. Só o DPI, em faixa curta, entra.'],
    ['Modo Não perturbe, "standby buckets" e energia', 'Os comandos variam muito por versão e fabricante e não foram confirmados.'],
    ['Overclock, governors e arquivos do kernel', 'Exigem root e podem danificar o aparelho.'],
    ['Editar arquivos do Free Fire', 'O app nunca mexe nos arquivos do jogo.'],
    ['Reiniciar o celular por comando', 'Desnecessário para qualquer item aqui.']
  ];

  J.router.add('brevent-lib', {
    title: 'Biblioteca Brevent', parent: 'brevent', tab: 'c-otimizar',
    render: function (page) {
      var st = E.lastState() || E.defaultState();
      var ctx = R.ctx(st);
      J.append(page, U.head('Biblioteca de comandos', ['Códigos ', h('em', null, 'Brevent')],
        'Comandos Android verificados, por categoria, com risco e compatibilidade. Cada um tem ATIVAR, DESATIVAR e copiar em vários formatos.'));
      var bar = h('div', { class: 'mt2' }); page.appendChild(bar);
      U.deviceBar(bar, { extended: true, onChange: function () { J.router.render(); } });
      page.appendChild(h('div', { class: 'mt1' }, UI && R.mode(ctx) === 'restricted' ? U.callout('warn', 'warn', h('b', null, 'Android não informado. '), 'Itens que dependem da versão aparecem bloqueados. Informe o Android na barra acima.') : null));
      page.appendChild(h('div', { class: 'mt1' }, U.callout('', 'shield', h('b', null, 'O app copia, não executa. '), 'Os comandos rodam no ADB ou em um terminal com permissão de shell. ', h('a', { class: 'lnk', href: '#/regedit-adb' }, 'Como autorizar'))));

      var f = { q: '', cat: 'all', risk: 'all' }, list = h('div', { class: 'stack mt2' }), count = h('p', { class: 'lib-n' });
      var qin = h('input', { class: 'in', type: 'search', placeholder: 'Buscar comando (ex.: animação, Hz, jogo)', autocomplete: 'off', 'aria-label': 'Buscar comando' });
      var filt = h('div', { class: 'lib-f mt2' });
      page.appendChild(filt); page.appendChild(count); page.appendChild(list);

      var all = Object.keys(R.items).map(function (k) { return R.items[k]; });
      function defRisk(it) { return R.riskOf(it, R.defaults(it, ctx)); }
      function drawFilters() {
        J.empty(filt);
        filt.appendChild(h('div', { class: 'search' }, J.icon('search'), qin));
        var rail = h('div', { class: 'rail' });
        [['all', 'Todas']].concat(LIBCATS).forEach(function (c) {
          rail.appendChild(h('button', { type: 'button', class: 'chip' + (f.cat === c[0] ? ' on' : ''), onClick: function () { f.cat = c[0]; drawFilters(); draw(); } }, c[1]));
        });
        filt.appendChild(rail);
        filt.appendChild(U.chipRow([{ v: 'all', l: 'Todos os riscos' }, { v: 'safe', l: 'Seguro' }, { v: 'attention', l: 'Requer atenção' }, { v: 'limited', l: 'Compat. limitada' }], f.risk, function (v) { f.risk = v; drawFilters(); draw(); }));
      }
      function draw() {
        J.empty(list);
        var q = J.norm(f.q);
        var res = all.filter(function (it) {
          if (f.cat !== 'all' && (MAP[it.id] || []).indexOf(f.cat) < 0) return false;
          if (f.risk !== 'all' && defRisk(it) !== f.risk) return false;
          if (q && J.norm(it.name + ' ' + it.short + ' ' + it.desc + ' ' + it.does).indexOf(q) < 0) return false;
          return true;
        });
        count.textContent = res.length + (res.length === 1 ? ' comando' : ' comandos');
        if (f.cat === 'restore' || f.cat === 'all') {
          list.appendChild(h('a', { class: 'item', href: '#/regedit-reset' }, h('span', { class: 'ii' }, J.icon('refresh')), h('span', null, h('b', null, 'Reset total'), h('small', null, 'Restaura tudo que o app alterou, usando o backup guardado no celular.')), J.icon('chevron', 's')));
        }
        if (!res.length) { list.appendChild(h('div', { class: 'empty' }, h('b', null, 'Nada encontrado'), 'Tente outra palavra ou limpe os filtros.')); return; }
        res.forEach(function (it) {
          var sup = R.support(it, ctx), rk = R.RISK[defRisk(it)] || R.RISK.limited;
          var open = false, body = h('div', { class: 'hide mt1' });
          var head = h('button', { type: 'button', class: 'item', 'aria-expanded': 'false', onClick: function () {
            open = !open; head.setAttribute('aria-expanded', open ? 'true' : 'false'); body.classList.toggle('hide', !open);
            if (open && !body.firstChild) body.appendChild(UI.itemCard(it, ctx));
          } },
            h('span', { class: 'ii' }, J.icon(it.readonly ? 'search' : 'terminal')),
            h('span', { style: { textAlign: 'left' } }, h('b', null, it.name), h('small', null, it.short),
              h('span', { class: 'dp-specs mt1' }, h('span', { class: 'badge ' + rk[1] }, rk[0]), it.verified === 'doc' ? h('span', { class: 'badge ok' }, 'Doc. oficial') : h('span', { class: 'badge lim' }, 'Padrão Android'), sup.ok ? null : h('span', { class: 'badge red' }, 'Bloqueado'))),
            J.icon('chevron', 's'));
          list.appendChild(h('div', null, head, body));
        });
      }
      qin.addEventListener('input', J.debounce(function () { f.q = qin.value; draw(); }, 120));
      drawFilters(); draw();

      page.appendChild(U.sec('', 'O que ficou de fora e por quê'));
      var ul = h('ul', { class: 'bul' });
      LEFT_OUT.forEach(function (r) { ul.appendChild(h('li', null, h('b', null, r[0] + ': '), r[1])); });
      page.appendChild(ul);
      page.appendChild(h('p', { class: 'note dim mt2' }, 'Classificação: ', h('b', null, 'Seguro'), ' = só lê ou muda algo simples e reversível; ', h('b', null, 'Requer atenção'), ' = tem efeito colateral que você precisa saber; ', h('b', null, 'Compatibilidade limitada'), ' = depende do fabricante ou da versão do Android.'));
    }
  });
})();
