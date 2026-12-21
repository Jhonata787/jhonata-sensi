/* MENU, SOBRE, INSTALAR e PRIVACIDADE */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine;

  var GROUPS = [
    { g: 'Sensibilidade', items: [
      { href: 'sensi', icon: 'crosshair', t: 'Gerar sensibilidade', d: 'Escolha o celular e o modo (Capa, Precisão, Agressivo, Ranqueada, X1).', hero: true },
      { href: 'calibrar', icon: 'sliders', t: 'Calibrar minha sensi', d: 'Responda 6 perguntas e receba poucos ajustes por rodada.' },
      { href: 'comparar', icon: 'compare', t: 'Comparar sensi', d: 'Duas configurações lado a lado: o que subiu e o que desceu.' },
      { href: 'minhas', icon: 'star', t: 'Minhas sensibilidades', d: 'Histórico, favoritas com nome e recuperação de antigas.' },
      { href: 'evolucao', icon: 'history', t: 'Evolução da sensi', d: 'Avalie capa, controle, precisão, velocidade e conforto.' },
      { href: 'dpi', icon: 'phone', t: 'Configuração de DPI', d: 'Informe seu DPI como fator extra. Não é a sensibilidade do jogo.' },
      { href: 'estilo', icon: 'fire', t: 'Meu estilo de jogo', d: 'Dedos e hábitos de jogo para personalizar a conta.' },
      { href: 'guia', icon: 'info', t: 'Guia de capa', d: 'Como testar, identificar sensi alta ou baixa e ajustar.' }
    ] },
    { g: 'Controles', items: [
      { href: 'hud', icon: 'fire', t: 'Personalizar HUD', d: 'Prévia do HUD: arraste o tiro e outros elementos, redimensione e restaure.' }
    ] },
    { g: 'Atalhos por modo de jogo', items: [
      { href: 'sensi?modo=ranked', icon: 'rank', t: 'Sensibilidade para Rankeada', d: 'Subir capa, movimentação rápida, curta distância.' },
      { href: 'sensi?modo=x1', icon: 'duel', t: 'Sensibilidade para X1', d: 'Puxadas rápidas, capa no X1, combates próximos.' },
      { href: 'sensi?modo=all', icon: 'modes', t: 'Todos os modos', d: 'Battle Royale, Contra Squad, Casual e mais.' }
    ] },
    { g: 'Sistema', items: [
      { href: 'regedit', icon: 'terminal', t: 'Regedit', d: 'Comandos por aparelho: fluidez, animações, perfis e reset total.', blue: true },
      { href: 'brevent', icon: 'terminal', t: 'Gerador de códigos Brevent', d: 'Biblioteca de comandos por categoria, com risco e compatibilidade.', blue: true },
      { href: 'liso', icon: 'bolt', t: 'Deixar meu celular liso', d: 'Fluidez, animações, segundo plano e jogos em poucos passos.', blue: true },
      { href: 'otimizar', icon: 'chip', t: 'Otimização de celular', d: 'Analise o aparelho e veja recomendações reais.' }
    ] },
    { g: 'Perfis', items: [
      { href: 'fullred', icon: 'reddot', t: 'Full Vermelho', d: 'Cinco perfis com sensibilidade, mira, visual e dicas de capa.' }
    ] },
    { g: 'App', items: [
      { href: 'config', icon: 'gear', t: 'Configurações', d: 'Tema, animações, favoritos, instalação e privacidade.' },
      { href: 'sobre', icon: 'info', t: 'Sobre', d: 'Versão, limites do app e créditos.' }
    ] }
  ];

  function row(it) {
    return h('a', { class: 'mrow' + (it.blue ? ' blue' : ''), href: '#/' + it.href },
      h('span', { class: 'mn' }, it.n),
      h('span', { class: 'mi' }, J.icon(it.icon)),
      h('span', { class: 'mt' }, h('b', null, it.t), h('small', null, it.d)),
      h('span', { class: 'mgo', 'aria-hidden': 'true' }, J.icon('chevron', 's')));
  }
  function hero(it) {
    var st = E.lastState();
    return h('a', { class: 'hero brk', href: '#/' + it.href },
      h('span', { class: 'hero-mark', 'aria-hidden': 'true' }),
      h('div', { class: 'kicker' }, h('b', null, it.n + ' · '), 'Ferramenta principal'),
      h('h3', { class: 'hero-t' }, 'Gerar ', h('em', null, 'sensibilidade')),
      h('p', { class: 'lead' }, it.d),
      st ? h('p', { class: 'hero-dev' }, J.icon('phone', 's'), 'Último aparelho: ', h('b', null, st.name)) : null,
      h('span', { class: 'btn block mt2', role: 'presentation' }, J.icon('crosshair', 's'), h('span', { class: 't' }, 'Abrir gerador')));
  }

  function installStrip(host) {
    if (J.isStandalone()) return;
    var box = h('div', { class: 'istrip' });
    host.appendChild(box);
    function paint() {
      J.empty(box);
      var can = !!J.install.deferred;
      box.appendChild(J.icon('download'));
      box.appendChild(h('div', { class: 'grow' }, h('b', null, 'Instale como app'), h('small', null, can ? 'Um toque e ele vai para a tela inicial.' : 'Veja como adicionar à tela inicial pelo Chrome.')));
      if (can) box.appendChild(h('button', { type: 'button', class: 'btn sm', onClick: function () { J.install.prompt().then(function (o) { if (o === 'accepted') J.toast('Instalando…', 'ok'); }); } }, 'Instalar'));
      else box.appendChild(h('a', { class: 'ghost sm', href: '#/instalar' }, 'Como'));
    }
    paint();
    var off = J.bus.on('installable', paint), off2 = J.bus.on('installed', function () { box.remove(); });
    return function () { off(); off2(); };
  }

  J.router.add('menu', {
    title: '', tab: 'menu',
    render: function (page) {
      page.appendChild(h('div', { class: 'mhead' },
        h('div', { class: 'kicker' }, h('b', null, '■ '), 'Painel'),
        h('h2', { class: 'h-page' }, 'O que vamos ', h('em', null, 'calibrar'), ' hoje?')));
      var off = installStrip(page);
      var num = 0;
      GROUPS.forEach(function (g) {
        var box = h('section', { class: 'mgroup' }, h('div', { class: 'mgroup-t' }, g.g));
        g.items.forEach(function (it) { it.n = (++num < 10 ? '0' : '') + num; box.appendChild(it.hero ? hero(it) : row(it)); });
        page.appendChild(box);
      });
      page.appendChild(h('p', { class: 'note dim mt3 center-t' }, 'Os valores são pontos de partida estimados. Teste no treino e ajuste.'));
      return off;
    }
  });

  /* ------------------------------------------------------------ SOBRE */
  J.router.add('sobre', {
    title: 'Sobre', parent: 'menu', tab: 'menu',
    render: function (page) {
      J.append(page, U.head('Sobre', [h('span', null, 'JHÔNATA '), h('em', null, 'SENSI')], 'Caixa de ferramentas para quem joga Free Fire e outros tiros no celular: sensibilidade, botão de tiro, comandos e otimização.'));
      var ver = h('dd', null, 'v' + J.VERSION);
      page.appendChild(h('div', { class: 'panel brk mt2' }, U.kv([
        ['Versão', ver],
        ['Modo', J.isStandalone() ? 'Instalado (tela cheia)' : 'No navegador'],
        ['Dados', J.store.persistent ? 'Salvos só neste aparelho' : 'Armazenamento bloqueado: nada fica salvo'],
        ['Base de aparelhos', E.count() + ' modelos']
      ])));
      J.sw.version().then(function (v) { if (v) ver.textContent = 'v' + J.VERSION + ' · cache ' + v; });

      page.appendChild(U.sec('01', 'O que o app faz de verdade'));
      page.appendChild(h('ul', { class: 'bul' },
        h('li', null, h('b', null, 'Sensibilidade: '), 'calcula um ponto de partida com regras claras (aparelho, taxa de atualização, estilo, finalidade). Não é número mágico: você testa e ajusta.'),
        h('li', null, h('b', null, 'Botão de tiro: '), 'é uma prévia com recomendação de tamanho e posição. Você aplica à mão dentro do jogo.'),
        h('li', null, h('b', null, 'Regedit e Brevent: '), 'geram comandos Android e copiam. O app não executa nada no seu celular e não sabe se você rodou.'),
        h('li', null, h('b', null, 'Otimização: '), 'lê só o que o navegador informa. O que ele não informa, você preenche.')));

      page.appendChild(U.sec('02', 'Limites, sem enfeite'));
      page.appendChild(h('ul', { class: 'bul' },
        h('li', null, 'Nenhum app de navegador consegue alterar configurações do Android nem do Free Fire. Por isso os comandos são copiados para você colar em uma ferramenta com permissão (ADB ou equivalente).'),
        h('li', null, 'Ficha técnica dos modelos (nível, Hz, tela, RAM) é aproximada. Corrija na ficha se o seu for diferente.'),
        h('li', null, 'Comandos marcados como "padrão do Android" não foram confirmados na documentação oficial pelo app e podem ser ignorados por alguns fabricantes.'),
        h('li', null, 'Não prometemos mais FPS, menos calor ou "mira perfeita". Taxa de atualização (Hz) é da tela; FPS é do jogo.')));

      page.appendChild(U.sec('03', 'Aviso'));
      page.appendChild(U.callout('', 'info', h('b', null, 'Independente. '), 'Este app não é afiliado, patrocinado nem aprovado pela Garena ou pela Free Fire. Os nomes pertencem aos respectivos donos e aparecem aqui apenas para identificar o jogo.'));

      page.appendChild(U.sec('04', 'Créditos'));
      page.appendChild(h('p', { class: 'note' }, 'Fontes incorporadas sob licença SIL OFL: Big Shoulders (Chicago Digital Design Studio), Instrument Sans (Instrument) e JetBrains Mono (JetBrains). As licenças vão junto com os arquivos do app.'));
      page.appendChild(h('div', { class: 'row mt2' }, U.link('#/privacidade', 'Privacidade'), U.link('#/instalar', 'Como instalar')));
    }
  });

  /* --------------------------------------------------------- INSTALAR */
  J.router.add('instalar', {
    title: 'Instalar o app', parent: 'config', tab: 'config',
    render: function (page) {
      J.append(page, U.head('Instalação', ['Coloque na ', h('em', null, 'tela inicial')], 'O Jhônata Sensi é um app web: instala pelo Chrome, ganha ícone próprio, abre em tela cheia e funciona sem internet depois da primeira abertura.'));
      var area = h('div', { class: 'mt2' });
      page.appendChild(area);
      function paint() {
        J.empty(area);
        if (J.isStandalone()) { area.appendChild(U.callout('', 'check', h('b', null, 'Já está instalado. '), 'Você está abrindo o app pela tela inicial.')); return; }
        if (window.top !== window.self) area.appendChild(U.callout('warn', 'warn', h('b', null, 'Você abriu o app dentro de outra página. '), 'O Chrome só oferece "Instalar app" quando o endereço do app é aberto direto, sozinho na aba. Abra o endereço do app no Chrome.'));
        if (J.install.deferred) {
          area.appendChild(U.btn('Instalar agora', { icon: 'download', block: true, onClick: function () { J.install.prompt().then(function (o) { J.toast(o === 'accepted' ? 'Instalando…' : 'Instalação cancelada', o === 'accepted' ? 'ok' : ''); }); } }));
          area.appendChild(h('p', { class: 'note dim mt1' }, 'O Chrome liberou a instalação direta neste aparelho.'));
        } else if (!window.isSecureContext) {
          area.appendChild(U.callout('warn', 'warn', h('b', null, 'Esta página não está em HTTPS. '), 'O Chrome só oferece "Instalar app" em site com HTTPS (cadeado). Abra o endereço seguro do site.'));
        } else {
          area.appendChild(U.callout('', 'info', 'O botão direto não apareceu. Use o menu do Chrome, como nos passos abaixo.'));
        }
      }
      paint();
      var off = J.bus.on('installable', paint);

      page.appendChild(U.sec('01', 'Passo a passo no Android'));
      page.appendChild(h('ol', { class: 'steps' },
        h('li', null, h('b', null, 'Abra o link do site no Google Chrome '), '(não dentro do WhatsApp, Instagram ou outro app).'),
        h('li', null, 'Toque nos ', h('b', null, '3 pontinhos'), ' no canto superior direito.'),
        h('li', null, 'Escolha ', h('b', null, '"Instalar app"'), ' ou ', h('b', null, '"Adicionar à tela inicial"'), '.'),
        h('li', null, 'Confirme em ', h('b', null, 'Instalar'), ' (ou "Adicionar").'),
        h('li', null, 'Abra o ', h('b', null, 'Jhônata Sensi'), ' pelo ícone na tela inicial.')));

      page.appendChild(U.sec('02', 'Não apareceu a opção?'));
      page.appendChild(h('ul', { class: 'bul' },
        h('li', null, 'Confira se o endereço começa com ', h('b', null, 'https://'), '.'),
        h('li', null, 'Não funciona em aba anônima nem dentro de outros apps. Use o Chrome normal.'),
        h('li', null, 'Atualize o Chrome na Play Store.'),
        h('li', null, 'Se já instalou antes, o Chrome mostra "Abrir app" no lugar de "Instalar".'),
        h('li', null, 'Recarregue a página uma vez e espere alguns segundos: o Chrome só oferece depois de carregar tudo.')));
      page.appendChild(h('p', { class: 'note dim mt2' }, 'Depois de instalado, o app abre sem barra do navegador e guarda tudo no próprio aparelho.'));
      return off;
    }
  });

  /* ------------------------------------------------------- PRIVACIDADE */
  J.router.add('privacidade', {
    title: 'Privacidade', parent: 'config', tab: 'config',
    render: function (page) {
      J.append(page, U.head('Política', ['Seus dados ficam ', h('em', null, 'com você')], 'Resumo curto e direto do que o app faz com informações.'));
      page.appendChild(U.sec('01', 'O que é guardado'));
      page.appendChild(h('ul', { class: 'bul' },
        h('li', null, 'Favoritos, histórico, aparelho escolhido, configurações e layouts de botão de tiro ficam no ', h('b', null, 'armazenamento local do navegador'), ', neste aparelho.'),
        h('li', null, 'Nada é enviado para servidores. Não há conta, login, anúncios nem estatísticas de uso.'),
        h('li', null, 'O app só faz requisições para baixar os próprios arquivos (e atualizá-los).')));
      page.appendChild(U.sec('02', 'O que o app lê do aparelho'));
      page.appendChild(h('ul', { class: 'bul' },
        h('li', null, 'Só quando você toca em "Detectar" ou "Analisar": tamanho e resolução da tela, taxa de atualização medida, modelo informado pelo navegador (se informar), memória e núcleos aproximados, bateria (se o navegador permitir) e o nome da GPU.'),
        h('li', null, 'Essas leituras ficam só na tela e no seu armazenamento local.'),
        h('li', null, 'A área de transferência só é usada quando você toca em um botão de copiar.')));
      page.appendChild(U.sec('03', 'Como apagar tudo'));
      page.appendChild(h('p', { class: 'note' }, 'Em Configurações, use "Apagar todos os dados". Também dá para limpar os dados do site nas configurações do Chrome ou desinstalar o app.'));
      page.appendChild(h('div', { class: 'row mt2' }, U.link('#/config', 'Abrir configurações')));
    }
  });
})();
