/* PAINEL PRINCIPAL e NAVEGAÇÃO 9.0 — início, páginas de categoria, "Mais", avisos no topo e abertura do lançamento. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data;

  /* ------------------------------------------------------------ mapa de navegação */
  var NAV = {
    sensi: {
      title: 'Sensibilidade', kicker: 'Sensibilidade', head: ['Sua ', 'sensi'], lead: 'Gere, calibre, compare e organize a sensibilidade do Free Fire (escala 0 a 200).',
      groups: [
        { g: 'Principais', items: [
          { href: 'sensi', icon: 'crosshair', t: 'Gerador', d: 'Seis perfis: Capa, X1, Ranqueada, Agressivo, Precisão e Personalizado.' },
          { href: 'calibrar', icon: 'sliders', t: 'Calibração 9.0', d: 'Oito perguntas, ajustes graduais e comparação antes e depois.' },
          { href: 'minhas', icon: 'star', t: 'Perfis salvos', d: 'Suas sensibilidades com nome, nota, observações e favoritas.' },
          { href: 'arma', icon: 'fire', t: 'Sensi por arma', d: 'Qual campo manda em cada arma e um perfil de preferência.' },
          { href: 'analisador', icon: 'gauge', t: 'Analisador de sensi', d: 'Equilíbrio entre as miras, em gráficos, sem julgar valor alto ou baixo.' },
          { href: 'assistente', icon: 'chat', t: 'JHÔNATA AI', d: 'Chat, análise de print e chamada de voz.' }
        ] },
        { g: 'Mais ferramentas', items: [
          { href: 'comparar', icon: 'compare', t: 'Comparar sensi', d: 'Duas configurações lado a lado.' },
          { href: 'evolucao', icon: 'history', t: 'Evolução da sensi', d: 'Avalie capa, controle, precisão, velocidade e conforto.' },
          { href: 'estilo', icon: 'hand', t: 'Meu estilo de jogo', d: 'Dedos e hábitos que entram na conta.' },
          { href: 'guia', icon: 'info', t: 'Guia de capa', d: 'Como testar, identificar sensi alta ou baixa e ajustar.' },
          { href: 'fullred', icon: 'reddot', t: 'Full Vermelho', d: 'Perfis com sensibilidade, mira, visual e dicas.' }
        ] }
      ]
    },
    lab: {
      title: 'Laboratório', kicker: 'Laboratório', head: ['Teste ', 'tudo'], lead: 'Experimente combinações, teste o toque, compare aparelhos e treine o controle da mira.',
      groups: [
        { g: 'Experimentos', items: [
          { href: 'lab', icon: 'flask', t: 'JHÔNATA SENSI LAB', d: 'Compare duas configurações, mexa valor por valor, salve e avalie.' },
          { href: 'lab?aba=hist', icon: 'list', t: 'Experimentos', d: 'Histórico, versões anteriores e favoritos do laboratório.' },
          { href: 'toque', icon: 'hand', t: 'Teste de toque', d: 'Veja seus toques e arrastos em tempo real, com limites explicados.' },
          { href: 'aparelhos', icon: 'compare', t: 'Comparar aparelhos', d: 'Dois celulares lado a lado e a sensibilidade de cada um.' },
          { href: 'treino', icon: 'flag', t: 'Treinamento de capa', d: 'Rotina de exercícios para fazer no jogo, com seu registro.' }
        ] }
      ]
    },
    otimizar: {
      title: 'Otimização', kicker: 'Otimização', head: ['Aparelho ', 'estável'], lead: 'Brevent organizado, desempenho, FPS, bateria e conexão. Tudo sem prometer o que não dá para entregar.',
      groups: [
        { g: 'Central', items: [
          { href: 'central', icon: 'gauge', t: 'Central de desempenho', d: 'Desempenho, estabilidade, bateria, armazenamento, recomendações e jogos.' },
          { href: 'brevent', icon: 'terminal', t: 'Brevent 9.0', d: 'Operações verificadas por categoria, confirmação e restauração.', blue: true },
          { href: 'desempenho', icon: 'gauge', t: 'Desempenho 9.0', d: 'O que o navegador mede do seu aparelho e o que recomendar.' },
          { href: 'fps', icon: 'fire', t: 'FPS e estabilidade', d: 'Guia gráfico, calor, travamentos e limites de hardware.' },
          { href: 'saude', icon: 'battery', t: 'Saúde do aparelho', d: 'Bateria, carga, temperatura e alertas de aquecimento.' },
          { href: 'conexao', icon: 'wifi', t: 'Conexão', d: 'Latência, variação e estabilidade até o servidor do app.' }
        ] },
        { g: 'Ferramentas anteriores', items: [
          { href: 'regedit', icon: 'terminal', t: 'Regedit', d: 'Comandos por aparelho com backup, DESATIVAR e reset total.', blue: true },
          { href: 'liso', icon: 'bolt', t: 'Deixar meu celular liso', d: 'Fluidez, animações e segundo plano em poucos passos.', blue: true },
          { href: 'otimizar', icon: 'chip', t: 'Otimização de celular', d: 'Analise o aparelho e veja recomendações reais.' },
          { href: 'brevent-lib', icon: 'list', t: 'Biblioteca de comandos', d: 'Todos os comandos auditados, com risco e compatibilidade.', blue: true }
        ] }
      ]
    },
    pers: {
      title: 'Personalização', kicker: 'Personalização', head: ['Do seu ', 'jeito'], lead: 'HUD, DPI, perfil de jogador e aparência do aplicativo.',
      groups: [{ g: 'Personalizar', items: [
        { href: 'hud9', icon: 'hud', t: 'Editor de HUD', d: 'Tela horizontal com arrastar, tamanho, layouts e modelos de 2 a 5 dedos.' },
        { href: 'dpi', icon: 'phone', t: 'Central de DPI', d: 'Seu DPI, sugestões, explicação e histórico.' },
        { href: 'perfil', icon: 'user', t: 'Meu perfil', d: 'Nome, aparelho, dedos, estilo, favoritos e estatísticas reais.' },
        { href: 'temas', icon: 'sun', t: 'Personalizar o app', d: 'Tema, cor de destaque, animações e estilo dos cartões.' },
        { href: 'hud', icon: 'fire', t: 'Botão de tiro (clássico)', d: 'O editor da versão 2.0, com recomendação por tamanho de tela.' }
      ] }]
    },
    conta: {
      title: 'Minha conta', kicker: 'Minha conta', head: ['Seus ', 'dados'], lead: 'Histórico, favoritos, backup, compartilhamento e estatísticas. Tudo fica só neste aparelho.',
      groups: [{ g: 'Conta', items: [
        { href: 'minha-key', icon: 'shield', t: 'Minha KEY', d: 'Status do acesso, validade, conta e progresso salvo no servidor.' },
        { href: 'biblioteca', icon: 'bookmark', t: 'Biblioteca', d: 'Sensibilidades, HUDs, testes e recomendações.' },
        { href: 'aparelhos-meus', icon: 'phone', t: 'Meus aparelhos', d: 'Cadastre seus celulares.' },
        { href: 'painel', icon: 'gauge', t: 'Painel', d: 'Gráficos do que você registrou.' },
        { href: 'conquistas', icon: 'flag', t: 'Conquistas', d: 'Medalhas e nível.' },
        { href: 'historico', icon: 'history', t: 'Histórico', d: 'O que você gerou e copiou recentemente.' },
        { href: 'minhas?f=fav', icon: 'star', t: 'Favoritos', d: 'As sensibilidades que você marcou como favoritas.' },
        { href: 'backup', icon: 'upload', t: 'Backup 9.0', d: 'Exportar e importar seus dados, com validação.' },
        { href: 'compartilhar', icon: 'qr', t: 'Compartilhar sensi', d: 'Cartão, imagem, texto e QR Code com só os valores.' },
        { href: 'perfil?v=stats', icon: 'gauge', t: 'Estatísticas', d: 'Só o que o app realmente registrou.' }
      ] }]
    },
    suporte: {
      title: 'Suporte', kicker: 'Suporte', head: ['Precisa de ', 'ajuda?'], lead: 'Tutoriais passo a passo, novidades da versão e avisos do app.',
      groups: [{ g: 'Suporte', items: [
        { href: 'ajuda', icon: 'book', t: 'Tutoriais e ajuda', d: 'Como usar cada ferramenta, em linguagem simples.' },
        { href: 'novidades', icon: 'spark', t: 'Novidades', d: 'Versão atual, o que mudou e o histórico de atualizações.' },
        { href: 'avisos', icon: 'bell', t: 'Avisos', d: 'Avisos internos do app, com marcação de lido.' },
        { href: 'sobre', icon: 'info', t: 'Sobre', d: 'Versão, limites do app e créditos.' },
        { href: 'config', icon: 'gear', t: 'Ajustes', d: 'Tema, animações, dados, instalação e privacidade.' }
      ] }]
    }
  };

  function tool(it, n) {
    return h('a', { class: 'tool' + (it.blue ? ' blue' : ''), href: '#/' + it.href, style: { '--i': n } },
      h('span', { class: 'tool-i' }, J.icon(it.icon)),
      h('span', { class: 'tool-t' }, h('b', null, it.t), h('small', null, it.d)),
      h('span', { class: 'tool-go', 'aria-hidden': 'true' }, J.icon('chevron', 's')));
  }
  function catPage(id) {
    var C = NAV[id];
    J.router.add('c-' + id, {
      title: C.title, tab: 'c-' + id,
      render: function (page) {
        J.append(page, U.head(C.kicker, [C.head[0], h('em', null, C.head[1])], C.lead));
        var n = 0;
        C.groups.forEach(function (g) {
          var box = h('section', { class: 'mgroup stagger' }, h('div', { class: 'mgroup-t' }, g.g));
          g.items.forEach(function (it) { box.appendChild(tool(it, n++)); });
          page.appendChild(box);
        });
      }
    });
  }
  ['sensi', 'lab', 'otimizar', 'pers', 'conta', 'suporte'].forEach(catPage);

  /* "Mais": porta para as outras três categorias */
  J.router.add('mais', {
    title: 'Mais', tab: 'mais',
    render: function (page) {
      J.append(page, U.head('Mais', ['Tudo o que ', h('em', null, 'sobra')], 'Personalização, conta e suporte.'));
      var box = h('div', { class: 'stack stagger mt2' });
      [['pers', 'sun', 'Personalização', 'HUD, DPI, perfil e temas'], ['conta', 'user', 'Minha conta', 'Histórico, favoritos, backup e compartilhar'], ['suporte', 'book', 'Suporte', 'Tutoriais, novidades e avisos']].forEach(function (c, i) {
        box.appendChild(h('a', { class: 'catcard', href: '#/c-' + c[0], style: { '--i': i } }, h('span', { class: 'tool-i' }, J.icon(c[1])),
          h('span', { class: 'tool-t' }, h('b', null, c[2]), h('small', null, c[3])), J.icon('chevron', 's')));
      });
      page.appendChild(box);
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/atualizar', 'Atualizar app'), U.link('#/config', 'Ajustes'), U.link('#/sobre', 'Sobre'), U.link('#/instalar', 'Como instalar')));
    }
  });

  /* ------------------------------------------------------------ início */
  function greeting() {
    var hr = new Date().getHours();
    return hr < 5 ? 'Boa madrugada' : hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
  }
  function lastSensi() {
    var l = J.saved.all().concat(J.history.all()).filter(function (r) { return r.type === 'sensi' && r.data && r.data.values && r.data.meta && r.data.meta.scale; });
    l.sort(function (a, b) { return b.ts - a.ts; });
    return l[0] || null;
  }
  var QUICK = [
    { href: 'sensi', icon: 'crosshair', t: 'Gerar sensi', d: 'Seis perfis', hot: true },
    { href: 'brevent', icon: 'terminal', t: 'Brevent', d: 'Operações verificadas' },
    { href: 'desempenho', icon: 'gauge', t: 'Desempenho', d: 'Seu aparelho' },
    { href: 'calibrar', icon: 'sliders', t: 'Calibração', d: 'Ajuste gradual' },
    { href: 'hud9', icon: 'hud', t: 'HUD', d: '2 a 5 dedos' },
    { href: 'minhas', icon: 'star', t: 'Minhas configs', d: 'Salvas e favoritas' },
    { href: 'lab', icon: 'flask', t: 'SENSI LAB', d: 'Experimentos' },
    { href: 'saude', icon: 'battery', t: 'Diagnóstico', d: 'Saúde do aparelho' }
  ];
  J.router.add('menu', {
    title: '', tab: 'menu',
    render: function (page) {
      var prof = J.store.get('profile9', {}) || {}, st = E.lastState(), ls = lastSensi();
      var name = (prof.name || '').trim();
      var ver = String(J.VERSION || '').split('.').slice(0, 2).join('.');
      var nSaved = J.saved.byType('sensi').length, nFav = J.saved.byType('sensi').filter(function (x) { return x.fav; }).length, nGen = J.stats.get('gen');
      var lastP = (J.store.get('sensi.last', {}) || {}).profile, lastPL = lastP && D.PROFILES9[lastP] ? D.PROFILES9[lastP].label : '';
      var reticle = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rt-o" cx="60" cy="60" r="54"/><circle class="rt-m" cx="60" cy="60" r="38"/><circle class="rt-i" cx="60" cy="60" r="5"/><path class="rt-x" d="M60 2v26M60 92v26M2 60h26M92 60h26"/></svg>';
      var hero = h('section', { class: 'home-hero' },
        h('div', { class: 'kicker' }, h('b', null, '■ '), 'Sensibilidade e desempenho para Free Fire'),
        h('h2', { class: 'hh-hi' }, greeting() + (name ? ', ' : '.'), name ? h('em', null, name + '.') : null));
      page.appendChild(hero);
      var cta = h('section', { class: 'hm-cta' },
        h('div', { class: 'hm-ret', html: reticle }),
        h('div', { class: 'hm-cta-t' },
          h('span', { class: 'kicker' }, h('b', null, '■ '), 'Gerador principal'),
          h('h3', null, 'Gere a sua sensibilidade'),
          h('p', null, st ? [h('b', null, st.name), ' · ' + st.hz + ' Hz. ' + (lastPL ? 'Último perfil: ' + lastPL + '.' : 'Escolha o perfil e gere.')] : 'Escolha seu aparelho, o perfil e receba seis valores de 0 a 200.')),
        h('a', { class: 'btn block cta', href: '#/sensi' }, J.icon('crosshair', 's'), h('span', { class: 't' }, 'Gerar sensibilidade')),
        h('div', { class: 'hm-tags' }, ['Capa', 'X1', 'Ranqueada', 'Agressivo', 'Precisão', 'Personalizado'].map(function (t) { return h('span', null, t); })));
      page.appendChild(cta);
      page.appendChild(h('div', { class: 'hm-stats stagger' },
        h('a', { class: 'hm-stat', href: '#/minhas', style: { '--i': 0 } }, J.icon('bookmark'), h('b', { class: 'mono' }, String(nSaved)), h('small', null, nSaved === 1 ? 'configuração salva' : 'configurações salvas')),
        h('a', { class: 'hm-stat', href: '#/minhas?f=fav', style: { '--i': 1 } }, J.icon('star'), h('b', { class: 'mono' }, String(nFav)), h('small', null, nFav === 1 ? 'favorita' : 'favoritas')),
        h('a', { class: 'hm-stat' + (st ? ' ok' : ''), href: '#/sensi', style: { '--i': 2 } }, J.icon('phone'), h('b', null, st ? 'Definido' : 'Falta'), h('small', null, 'aparelho')),
        h('a', { class: 'hm-stat', href: '#/perfil', style: { '--i': 3 } }, J.icon('flag'), h('b', { class: 'mono' }, String(nGen)), h('small', null, nGen === 1 ? 'geração' : 'gerações'))));
      var off = U.installStrip ? U.installStrip(page) : null;

      page.appendChild(h('div', { class: 'mgroup-t mt3' }, 'Atalhos'));
      var grid = h('div', { class: 'qgrid stagger' });
      QUICK.forEach(function (q, i) {
        grid.appendChild(h('a', { class: 'qcard' + (q.hot ? ' hot' : ''), href: '#/' + q.href, style: { '--i': i } }, h('span', { class: 'qi' }, J.icon(q.icon)), h('b', null, q.t), h('small', null, q.d)));
      });
      page.appendChild(grid);

      if (ls) {
        var v = ls.data.values;
        page.appendChild(h('div', { class: 'mgroup-t mt3' }, 'Sua última sensibilidade'));
        var box = h('div', { class: 'panel last' },
          h('div', { class: 'row between' }, h('b', null, ls.name || ls.title), h('small', { class: 'dim' }, J.timeAgo(ls.ts))),
          h('div', { class: 'rec-v mt1' }, D.FIELDS.map(function (f) { return h('div', null, h('small', null, f.l), h('b', null, String(v[f.k]))); })),
          h('div', { class: 'row wrap mt2' }, U.copyBtn('Copiar', function () { return E.sensiTextV2({ meta: Object.assign({ device: ls.title, hz: 0, ram: 0, modeLabel: '', purposeLabel: '', styleLabel: '', scale: 200 }, ls.data.meta || {}), variantName: (D.VARIANTS[(ls.data.input && ls.data.input.variant) || 0] || D.VARIANTS[0]).name }, v); }, { kind: 'ghost', sm: true, msg: 'Sensibilidade copiada' }),
            U.link('#/analisador', 'Analisar'), U.link('#/compartilhar', 'Compartilhar')));
        page.appendChild(box);
      }

      var items = [['c-sensi', 'Sensibilidade', 'crosshair'], ['c-lab', 'Laboratório', 'flask'], ['c-otimizar', 'Otimização', 'gauge'], ['c-pers', 'Personalização', 'sun'], ['c-conta', 'Minha conta', 'user'], ['c-suporte', 'Suporte', 'book']];
      page.appendChild(h('div', { class: 'mgroup-t mt3' }, 'Categorias'));
      var cats = h('div', { class: 'chips' });
      items.forEach(function (c) { cats.appendChild(h('a', { class: 'chip', href: '#/' + c[0] }, J.icon(c[2], 's'), c[1])); });
      page.appendChild(cats);
      page.appendChild(h('p', { class: 'note dim mt3 center-t' }, 'Os valores são pontos de partida estimados. Teste no treino e ajuste.'));
      return off;
    }
  });

  /* ------------------------------------------------------------ sino de avisos no topo */
  function paintBell() {
    var dot = document.getElementById('bell-dot'); if (!dot) return;
    var n = J.notices ? J.notices.unread() : 0;
    dot.hidden = !n;
    var b = document.getElementById('tb-bell'); if (b) b.setAttribute('aria-label', n ? 'Avisos (' + n + ' não lidos)' : 'Avisos');
  }
  J.bus.on('notices', paintBell);
  J.bus.on('route', paintBell);

  /* ------------------------------------------------------------ aba de cada rota (o menu de baixo mostra onde você está) */
  var TAB = {
    'c-sensi': ['sensi', 'calibrar', 'minhas', 'arma', 'analisador', 'assistente', 'comparar', 'evolucao', 'estilo', 'guia', 'fullred'],
    'c-lab': ['lab', 'toque', 'aparelhos', 'treino'],
    'c-otimizar': ['brevent', 'brevent-lib', 'desempenho', 'fps', 'saude', 'conexao', 'regedit', 'regedit-cat', 'regedit-perfil', 'regedit-reset', 'regedit-adb', 'liso', 'otimizar'],
    mais: ['hud9', 'hud', 'dpi', 'perfil', 'temas', 'historico', 'salvos', 'backup', 'compartilhar', 'ajuda', 'novidades', 'avisos', 'config', 'sobre', 'instalar', 'privacidade', 'c-pers', 'c-conta', 'c-suporte', 'minha-key', 'ativar', 'atualizar']
  };
  Object.keys(TAB).forEach(function (tab) { TAB[tab].forEach(function (p) { if (J.router.routes[p]) J.router.routes[p].tab = tab; }); });

  /* ------------------------------------------------------------ abertura do lançamento (uma vez) */
  J.bus.on('ready', function () {
    try { if (J.release && !J.store.get('release11.seen', false)) setTimeout(J.release.show, 500); } catch (e) { console.error(e); }
  });
})();
