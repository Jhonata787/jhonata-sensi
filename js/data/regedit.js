/* REGEDIT — biblioteca de comandos.
 *
 * Regras que esta biblioteca segue:
 *  - Só entra comando que existe no Android (shell: settings, cmd, am, pm, dumpsys, wm, getprop).
 *  - `verified: 'doc'`  = confirmado em documentação oficial (developer.android.com / source.android.com)
 *                         durante o desenvolvimento do app.
 *    `verified: 'aosp'` = comando/chave padrão do Android (AOSP) que NÃO foi reconferido na documentação
 *                         oficial. O app avisa isso e só libera sem saber o Android se for 'doc'.
 *  - Nada aqui apaga dados, desativa serviços do sistema, mexe em arquivos do Free Fire,
 *    troca resolução ou finge aumentar a taxa de atualização além do que a tela suporta.
 *  - Todo item que muda um estado tem DESFAZER correspondente (restaura o valor original guardado no backup do celular).
 *
 * Cada item:  id, cat, name, short, desc, does, min (Android mínimo), verified, risk, tag, params, build(p, ctx)
 * build() devolve: { settings:[[ns,chave,valor,padrão]], marks:['G pkg', ...], apply:[linhas], undo:[linhas], reads:[linhas], notes:[...], ok:false, reason }
 */
(function () {
  'use strict';
  var J = (window.JS = window.JS || {});
  var R = (J.reg = J.reg || {});

  R.FF = [
    { id: 'com.dts.freefireth', n: 'Free Fire' },
    { id: 'com.dts.freefiremax', n: 'Free Fire MAX' }
  ];
  R.APPS = [
    { id: 'com.whatsapp', n: 'WhatsApp' }, { id: 'com.whatsapp.w4b', n: 'WhatsApp Business' }, { id: 'com.instagram.android', n: 'Instagram' },
    { id: 'com.facebook.katana', n: 'Facebook' }, { id: 'com.facebook.orca', n: 'Messenger' }, { id: 'com.zhiliaoapp.musically', n: 'TikTok' },
    { id: 'com.kwai.video', n: 'Kwai' }, { id: 'com.google.android.youtube', n: 'YouTube' }, { id: 'org.telegram.messenger', n: 'Telegram' },
    { id: 'com.discord', n: 'Discord' }, { id: 'com.spotify.music', n: 'Spotify' }, { id: 'com.netflix.mediaclient', n: 'Netflix' },
    { id: 'com.twitter.android', n: 'X (Twitter)' }, { id: 'com.snapchat.android', n: 'Snapchat' }, { id: 'com.android.chrome', n: 'Chrome' }
  ];
  /* pacotes do sistema/fabricante que NUNCA entram em force-stop ou restrição */
  R.BLOCK = /^(android$|com\.android\.(?!chrome$)|com\.google\.android\.(gms|gsf|inputmethod|packageinstaller|permissioncontroller|webview)|com\.sec\.|com\.samsung\.|com\.miui\.|com\.xiaomi\.|com\.motorola\.|com\.oppo\.|com\.coloros\.|com\.oplus\.|com\.vivo\.|com\.bbk\.|com\.huawei\.|com\.mediatek|com\.qualcomm|com\.qti\.|org\.codeaurora)/;
  R.validPkg = function (s) { return /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/.test(s) && !R.BLOCK.test(s); };

  R.CATS = [
    { id: 'fluidez', n: 'Máxima fluidez', d: 'Taxa de atualização máxima, animações e segundo plano num pacote só.', icon: 'bolt', kind: 'bundle' },
    { id: 'ffperf', n: 'Free Fire Performance', d: 'Cinco perfis de ajuste do aparelho para jogar: ranqueada, X1 e mais.', icon: 'fire', kind: 'hub' },
    { id: 'mira', n: 'Mira precisa', d: 'Animações, tela, resposta do sistema, DPI e sensibilidade para quem puxa capa.', icon: 'crosshair', kind: 'bundle' },
    { id: 'toque', n: 'Toque rápido', d: 'Ajustes reais de interface, acessibilidade e comportamento da tela.', icon: 'reddot', kind: 'list' },
    { id: 'sistema', n: 'Otimização do sistema', d: 'Diagnóstico, compilação do app e limpeza de cache.', icon: 'chip', kind: 'list' },
    { id: 'animacoes', n: 'Redução de animações', d: 'Escalas de animação do Android: janela, transição e animador.', icon: 'sliders', kind: 'list' },
    { id: 'segundo', n: 'Segundo plano', d: 'Encerrar ou restringir apps que você escolher. Nada do sistema.', icon: 'modes', kind: 'list' },
    { id: 'perfil-rank', n: 'Perfil ranqueada', d: 'Atalho para o perfil de ranqueada.', icon: 'rank', kind: 'profile', profile: 'rank' },
    { id: 'perfil-x1', n: 'Perfil X1', d: 'Atalho para o perfil de X1.', icon: 'duel', kind: 'profile', profile: 'x1' },
    { id: 'reset', n: 'Reset total', d: 'Volta ao que era antes: restaura só o que o app alterou.', icon: 'refresh', kind: 'reset' }
  ];

  var NEEDPKG = { ok: false, empty: true, reason: 'Informe o pacote do app (ex.: com.dts.freefireth). Apps do sistema não são aceitos.' };
  var items = (R.items = {});
  function add(d) { items[d.id] = d; return d; }
  function S(ns, key, val, def) { return [ns, key, String(val), def == null ? '' : String(def)]; }
  function pkgParam(def) {
    return { k: 'pkg', label: 'Aplicativo', type: 'pkg', def: def || 'com.dts.freefireth' };
  }

  /* ============================== ANIMAÇÕES ============================== */
  var SCALE_OPTS = [['0.5', '0,5x (recomendado)'], ['0', 'Desligada'], ['1.0', '1x (padrão)']];
  var ANIM_MANUAL = 'Configurações → Sobre o telefone → toque 7 vezes em "Número da versão" → volte e abra Opções do desenvolvedor → ajuste "Escala de animação da janela", "Escala de animação de transição" e "Escala de duração do Animator".';
  function animRisk(p) { return p.scale === '0' ? 'attention' : 'safe'; }

  add({
    id: 'anim-all', cat: 'animacoes', name: 'Animações do Android (as 3 juntas)', tag: 'settings', verified: 'doc', min: 8, need: 'shell', risk: animRisk, manual: ANIM_MANUAL,
    short: 'Reduz ou desliga as animações de janela, transição e animador.',
    desc: 'Define as três escalas de animação do Android ao mesmo tempo. Com 0,5x as telas e menus do sistema levam metade do tempo para animar; com "Desligada" não há animação. É exatamente o ajuste das Opções do desenvolvedor, só que por comando.',
    does: 'Altera window_animation_scale, transition_animation_scale e animator_duration_scale (Settings.Global).',
    honest: 'Melhora a sensação de rapidez do sistema. Não aumenta o FPS do Free Fire.',
    params: [{ k: 'scale', label: 'Escala das animações', type: 'chips', def: '0.5', opts: SCALE_OPTS }],
    build: function (p) { var s = p.scale || '0.5'; return { settings: [S('global', 'window_animation_scale', s, '1.0'), S('global', 'transition_animation_scale', s, '1.0'), S('global', 'animator_duration_scale', s, '1.0')],
      notes: s === '0' ? ['Com animações desligadas, alguns apps podem parecer "seco" ou piscar. Se incomodar, volte para 0,5x.'] : [] }; }
  });
  [['window', 'janela', 'window_animation_scale'], ['transition', 'transição', 'transition_animation_scale'], ['animator', 'animador (Animator)', 'animator_duration_scale']].forEach(function (a) {
    add({
      id: 'anim-' + a[0], cat: 'animacoes', name: 'Animação de ' + a[1], tag: 'settings', verified: 'doc', min: 8, need: 'shell', risk: animRisk, manual: ANIM_MANUAL,
      short: 'Escala individual: ' + a[2] + '.',
      desc: 'Ajusta somente a escala "' + a[2] + '". Use se quiser mexer em uma animação de cada vez.',
      does: 'Altera ' + a[2] + ' (Settings.Global).', honest: 'Só muda a velocidade das animações do sistema.',
      params: [{ k: 'scale', label: 'Escala', type: 'chips', def: '0.5', opts: SCALE_OPTS }],
      build: function (p) { return { settings: [S('global', a[2], p.scale || '0.5', '1.0')] }; }
    });
  });
  add({
    id: 'anim-read', cat: 'animacoes', name: 'Ver valores atuais das animações', tag: 'leitura', verified: 'doc', min: 8, need: 'shell', risk: 'safe', readonly: true,
    short: 'Só lê. Não altera nada.', desc: 'Mostra o valor de cada escala de animação agora. "null" significa que a chave não está definida (vale o padrão do sistema).',
    does: 'Lê as três escalas. Nenhuma alteração.', params: [],
    build: function () { return { apply: ['settings get global window_animation_scale', 'settings get global transition_animation_scale', 'settings get global animator_duration_scale'], noUndo: true }; }
  });

  /* ============================== TELA / HZ ============================== */
  add({
    id: 'hz-max', cat: 'tela', name: 'Forçar máxima taxa de atualização', tag: 'settings', verified: 'aosp', min: 10, need: 'shell', risk: 'limited',
    short: 'Mantém a tela na maior taxa que o aparelho realmente tem.',
    desc: 'Pede ao Android para usar a maior taxa de atualização suportada pela SUA tela (a do modelo escolhido). Não cria Hz que a tela não tem: uma tela de 60 Hz continua em 60 Hz. Em alguns fabricantes essas chaves são ignoradas; nesse caso use a opção de tela do próprio sistema.',
    does: 'Altera peak_refresh_rate e, no modo fixo (Android 11+), min_refresh_rate (Settings.System).',
    honest: 'Hz é a capacidade da tela; FPS é o que o jogo gera. Esta opção não aumenta o FPS do jogo.',
    manual: 'Configurações → Tela → Taxa de atualização (também aparece como "Suavidade de movimento" ou "Exibição suave", conforme o fabricante).',
    params: [
      { k: 'hz', label: 'Taxa a manter (até o máximo da sua tela)', type: 'hz', def: 0 },
      { k: 'mode', label: 'Modo', type: 'chips', def: 'fixa', opts: [['fixa', 'Fixa (mínimo = máximo)'], ['adapt', 'Adaptativa (só o máximo)']], help: 'Fixa mantém sempre a taxa alta (mais consistente, gasta mais bateria). Adaptativa deixa o sistema baixar quando a tela está parada.' }
    ],
    build: function (p, ctx) {
      var hz = Math.min(Math.round(p.hz || ctx.hz || 60), ctx.hz || 60), v = hz + '.0', notes = [], st = [S('system', 'peak_refresh_rate', v, '')];
      var fixed = (p.mode || 'fixa') === 'fixa';
      if (p._undo) { st.push(S('system', 'min_refresh_rate', v, '')); return { settings: st }; }
      if (fixed) {
        if (ctx.android && ctx.android < 11) notes.push('Android ' + ctx.android + ': o modo fixo (min_refresh_rate) exige Android 11+. Foi aplicado só o máximo.');
        else if (!ctx.android) notes.push('Versão do Android não informada: foi aplicado só o máximo. Informe a versão para liberar o modo fixo.');
        else st.push(S('system', 'min_refresh_rate', v, ''));
      }
      if (hz <= 60) notes.push('Sua tela é de 60 Hz (o máximo dela). Este ajuste apenas fixa 60 Hz: não existe taxa maior para forçar.');
      else notes.push('Taxa usada: ' + hz + ' Hz (máximo do modelo escolhido). Se o seu aparelho for diferente, corrija o Hz na ficha técnica.');
      return { settings: st, notes: notes };
    }
  });
  add({
    id: 'hz-read', cat: 'tela', name: 'Ver taxa de atualização configurada', tag: 'leitura', verified: 'aosp', min: 10, need: 'shell', risk: 'limited', readonly: true,
    short: 'Só lê as chaves de Hz.', desc: '"null" significa que a chave não está definida e o sistema decide sozinho.', does: 'Lê peak_refresh_rate e min_refresh_rate.', params: [],
    build: function () { return { apply: ['settings get system peak_refresh_rate', 'settings get system min_refresh_rate'], noUndo: true }; }
  });

  /* ============================== MODO JOGO ============================== */
  add({
    id: 'game-mode', cat: 'sistema', name: 'Modo de jogo do Android', tag: 'cmd', verified: 'doc', min: 12, need: 'shell', risk: 'limited',
    short: 'Pede ao Android o modo Padrão, Desempenho ou Bateria para o app.',
    desc: 'Usa o recurso Game Mode do Android. Só tem efeito se o jogo declarar suporte a ele e se o fabricante implementar. No Android 12 só aparelhos selecionados; do Android 13 em diante é mais comum.',
    does: 'Executa "cmd game mode <modo> <app>".',
    honest: 'O modo Desempenho pode aquecer mais e gastar mais bateria. Nada garante mais FPS.',
    params: [pkgParam(), { k: 'mode', label: 'Modo', type: 'chips', def: 'performance', opts: [['performance', 'Desempenho'], ['standard', 'Padrão'], ['battery', 'Bateria']] }],
    build: function (p) {
      var pkg = p.pkg, mode = p.mode || 'performance';
      if (!R.validPkg(pkg || '')) return NEEDPKG;
      return { apply: ['cmd game mode ' + mode + ' ' + pkg], marks: mode === 'standard' ? [] : ['G ' + pkg], undo: ['cmd game mode standard ' + pkg], unmarks: ['G ' + pkg],
        notes: mode === 'performance' ? ['Se o celular esquentar demais, volte para o modo Padrão (botão DESATIVAR).'] : [] };
    }
  });

  /* ============================== SEGUNDO PLANO ============================== */
  add({
    id: 'bg-stop', cat: 'segundo', name: 'Encerrar apps escolhidos', tag: 'am', verified: 'doc', min: 8, need: 'shell', risk: 'attention', oneShot: true,
    short: 'Fecha agora os apps que você marcar.',
    desc: 'Encerra os processos dos apps que você escolher, liberando memória antes de jogar. Só entram os apps da lista (ou pacotes que você digitar e que não sejam do sistema).',
    does: 'Executa "am force-stop <app>" para cada app marcado.',
    honest: 'Um app encerrado desse jeito não recebe notificações até você abri-lo de novo (ex.: WhatsApp). Ação pontual: não há o que desfazer.',
    params: [{ k: 'apps', label: 'Apps para encerrar', type: 'apps', def: [] }],
    build: function (p) {
      var apps = (p.apps || []).filter(R.validPkg);
      if (!apps.length) return { ok: false, reason: 'Marque pelo menos um app para gerar o comando.', empty: true };
      return { apply: apps.map(function (a) { return 'am force-stop ' + a; }), oneShotNote: 'Ação pontual: nada a desfazer. Abra o app normalmente para voltar a usá-lo.' };
    }
  });
  add({
    id: 'bg-killall', cat: 'segundo', name: 'Encerrar processos em cache', tag: 'am', verified: 'doc', min: 8, need: 'shell', risk: 'attention', oneShot: true,
    short: 'Limpa processos em segundo plano que o Android já considera descartáveis.',
    desc: 'Encerra processos de segundo plano que o Android pode matar com segurança. Apps que você abriu há pouco podem demorar mais para abrir na próxima vez.',
    does: 'Executa "am kill-all".', honest: 'Ação pontual. O Android já faz isso sozinho quando precisa de memória.', params: [],
    build: function () { return { apply: ['am kill-all'], oneShotNote: 'Ação pontual: nada a desfazer.' }; }
  });
  add({
    id: 'bg-appops', cat: 'segundo', name: 'Restringir segundo plano de apps escolhidos', tag: 'cmd', verified: 'aosp', min: 9, need: 'shell', risk: 'attention',
    short: 'Impede os apps marcados de rodar em segundo plano.',
    desc: 'Equivale a escolher "Restrito" na bateria do app: ele não roda em segundo plano até você abri-lo. Funciona só para os apps que você marcar.',
    does: 'Executa "cmd appops set <app> RUN_ANY_IN_BACKGROUND ignore". DESATIVAR volta ao padrão (default).',
    honest: 'Notificações desses apps podem atrasar ou não chegar enquanto estiverem restritos.',
    manual: 'Configurações → Apps → (app) → Bateria → Restrito (o nome muda por fabricante).',
    params: [{ k: 'apps', label: 'Apps para restringir', type: 'apps', def: [] }],
    build: function (p) {
      var apps = (p.apps || []).filter(R.validPkg);
      if (!apps.length) return { ok: false, reason: 'Marque pelo menos um app para gerar o comando.', empty: true };
      return {
        apply: apps.map(function (a) { return 'cmd appops set ' + a + ' RUN_ANY_IN_BACKGROUND ignore'; }), marks: apps.map(function (a) { return 'A ' + a + ' RUN_ANY_IN_BACKGROUND'; }),
        undo: apps.map(function (a) { return 'cmd appops set ' + a + ' RUN_ANY_IN_BACKGROUND default'; }), unmarks: apps.map(function (a) { return 'A ' + a + ' RUN_ANY_IN_BACKGROUND'; })
      };
    }
  });
  add({
    id: 'bg-trim', cat: 'segundo', name: 'Limpar caches dos apps', tag: 'pm', verified: 'doc', min: 8, need: 'shell', risk: 'attention', oneShot: true,
    short: 'Apaga arquivos de cache (não apaga dados nem contas).',
    desc: 'Pede ao sistema para liberar o espaço ocupado por caches de apps. Caches são arquivos temporários: dados, contas e progresso dos apps não são tocados.',
    does: 'Executa "pm trim-caches 999G" (pede muito espaço livre para o sistema limpar todos os caches).',
    honest: 'Libera espaço de armazenamento, não memória RAM. Na primeira abertura depois disso, alguns apps carregam mais devagar para refazer o cache. Ação pontual.', params: [],
    build: function () { return { apply: ['pm trim-caches 999G'], oneShotNote: 'Ação pontual: nada a desfazer. Os caches se refazem sozinhos com o uso.' }; }
  });

  /* ============================== SISTEMA ============================== */
  add({
    id: 'sys-compile', cat: 'sistema', name: 'Pré-compilar o app (speed-profile)', tag: 'cmd', verified: 'doc', min: 8, need: 'shell', risk: 'safe',
    short: 'Pede ao Android para otimizar o código do app com base no seu uso.',
    desc: 'Executa a compilação guiada por perfil do ART no app escolhido. Pode melhorar um pouco a abertura de apps Android comuns. O Free Fire é um jogo nativo, então o efeito nele tende a ser pequeno.',
    does: 'Executa "cmd package compile -m speed-profile -f <app>". DESATIVAR usa "pm compile --reset <app>".',
    honest: 'Pode levar alguns minutos e esquentar um pouco: faça com o celular carregando, fora do jogo.',
    params: [pkgParam()],
    build: function (p) { var pkg = p.pkg; if (!R.validPkg(pkg || '')) return NEEDPKG; return { apply: ['cmd package compile -m speed-profile -f ' + pkg], undo: ['pm compile --reset ' + pkg] }; }
  });
  add({
    id: 'sys-diag', cat: 'sistema', name: 'Diagnóstico do aparelho', tag: 'leitura', verified: 'aosp', min: 8, need: 'shell', risk: 'safe', readonly: true,
    short: 'Só lê: modelo, Android, tela, memória e bateria.', desc: 'Mostra informações reais do aparelho para você conferir a ficha técnica do Jhônata Sensi. Não altera nada.',
    does: 'Lê propriedades e estado do sistema.', params: [],
    build: function () { return { apply: ['getprop ro.product.model', 'getprop ro.build.version.release', 'wm size', 'wm density', 'head -n 3 /proc/meminfo', 'dumpsys battery'], noUndo: true }; }
  });
  add({
    id: 'sys-thermal', cat: 'sistema', name: 'Ver temperatura e estado térmico', tag: 'leitura', verified: 'aosp', min: 10, need: 'shell', risk: 'limited', readonly: true,
    short: 'Só lê o serviço térmico do sistema.', desc: 'Mostra o estado térmico informado pelo Android (status e sensores). Útil para ver se o celular está limitando desempenho por calor.',
    does: 'Executa "dumpsys thermalservice".', params: [],
    build: function () { return { apply: ['dumpsys thermalservice'], noUndo: true }; }
  });
  add({
    id: 'sys-mem', cat: 'sistema', name: 'Ver memória usada pelo app', tag: 'leitura', verified: 'aosp', min: 8, need: 'shell', risk: 'safe', readonly: true,
    short: 'Só lê o uso de memória do app escolhido.', desc: 'Mostra quanta memória o app está usando agora. Rode com o jogo aberto.', does: 'Executa "dumpsys meminfo <app>".', params: [pkgParam()],
    build: function (p) { if (!R.validPkg(p.pkg || '')) return NEEDPKG; return { apply: ['dumpsys meminfo ' + p.pkg], noUndo: true }; }
  });

  add({
    id: 'sys-meminfo', cat: 'sistema', name: 'Ver os processos que mais usam memória', tag: 'leitura', verified: 'aosp', min: 8, need: 'shell', risk: 'safe', readonly: true,
    short: 'Só lê: lista os processos por uso de memória.', desc: 'Mostra a memória total e livre e a lista "Total PSS by process". Cole a saída no Brevent 9.0 do app para ver os candidatos a encerrar e os protegidos.',
    does: 'Executa "dumpsys meminfo" sem argumentos (somente leitura).', params: [],
    build: function () { return { apply: ['dumpsys meminfo'], noUndo: true }; }
  });
  add({
    id: 'sys-battery', cat: 'sistema', name: 'Ver bateria e temperatura', tag: 'leitura', verified: 'aosp', min: 8, need: 'shell', risk: 'safe', readonly: true,
    short: 'Só lê: nível, temperatura e estado de carga da bateria.', desc: 'A temperatura vem em décimos de grau (412 = 41,2 °C). Cole a saída em Saúde do aparelho para ver o valor já convertido.',
    does: 'Executa "dumpsys battery" (somente leitura).', params: [],
    build: function () { return { apply: ['dumpsys battery'], noUndo: true }; }
  });

  /* ============================== TOQUE ============================== */
  add({
    id: 'touch-long', cat: 'toque', name: 'Tempo de toque e retenção', tag: 'settings', verified: 'aosp', min: 8, need: 'shell', risk: 'safe',
    short: 'Reduz o tempo do Android para reconhecer "tocar e segurar".',
    desc: 'É a mesma configuração de acessibilidade "Tempo de toque e retenção". Quanto menor, mais rápido o Android entende que você está segurando um item (ex.: abrir menus e arrastar ícones).',
    does: 'Altera long_press_timeout (Settings.Secure). Padrão do Android: 400 ms; alguns fabricantes usam outro valor.',
    honest: 'Vale para o sistema e apps comuns. Não muda o toque dentro do Free Fire nem o tempo físico de resposta do painel.',
    manual: 'Configurações → Acessibilidade → Tempo de toque e retenção (ou "Atraso de toque e retenção").',
    params: [{ k: 'ms', label: 'Tempo', type: 'chips', def: '300', opts: [['250', '250 ms'], ['300', '300 ms'], ['400', '400 ms (padrão)']] }],
    build: function (p) { return { settings: [S('secure', 'long_press_timeout', p.ms || '300', '400')] }; }
  });
  add({
    id: 'touch-show', cat: 'toque', name: 'Mostrar toques na tela', tag: 'settings', verified: 'aosp', min: 8, need: 'shell', risk: 'safe',
    short: 'Mostra pontos onde seus dedos tocam. Bom para testar o botão de tiro.',
    desc: 'Liga os indicadores visuais de toque (e, se quiser, a trilha de coordenadas). Serve para você enxergar onde o dedo realmente encosta e se o botão de tiro está bem posicionado.',
    does: 'Altera show_touches e, opcionalmente, pointer_location (Settings.System).',
    honest: 'É uma ferramenta de teste: não deixa o toque mais rápido. Desative quando terminar.',
    manual: 'Opções do desenvolvedor → "Mostrar toques" e "Local do ponteiro".',
    params: [{ k: 'lvl', label: 'O que mostrar', type: 'chips', def: 'toques', opts: [['toques', 'Só pontos de toque'], ['trilha', 'Pontos + coordenadas']] }],
    build: function (p) { var st = [S('system', 'show_touches', '1', '0')]; if (p.lvl === 'trilha' || p._undo) st.push(S('system', 'pointer_location', '1', '0')); return { settings: st }; }
  });
  add({
    id: 'touch-haptic', cat: 'toque', name: 'Vibração ao tocar', tag: 'settings', verified: 'aosp', min: 8, need: 'shell', risk: 'safe',
    short: 'Desliga a vibração de teclas e toques do sistema.',
    desc: 'Remove a vibração de feedback do sistema ao tocar em botões e teclado. Reduz distrações e economiza um pouco de bateria.',
    does: 'Altera haptic_feedback_enabled (Settings.System).', honest: 'Não deixa o toque mais rápido; só tira a vibração.',
    manual: 'Configurações → Sons e vibração → Vibração ao toque.',
    params: [],
    build: function () { return { settings: [S('system', 'haptic_feedback_enabled', '0', '1')] }; }
  });
  add({
    id: 'touch-timeout', cat: 'toque', name: 'Tempo de tela ligada', tag: 'settings', verified: 'doc', min: 8, need: 'shell', risk: 'safe',
    short: 'Define por quanto tempo a tela fica ligada sem toque.',
    desc: 'Útil para não apagar a tela na espera da sala ou no lobby. Dentro das partidas o jogo já mantém a tela acesa.',
    does: 'Altera screen_off_timeout (Settings.System).', honest: 'Tela ligada por mais tempo gasta mais bateria. Volte ao normal depois.',
    manual: 'Configurações → Tela → Tempo limite da tela.',
    params: [{ k: 'ms', label: 'Tempo', type: 'chips', def: '300000', opts: [['120000', '2 min'], ['300000', '5 min'], ['600000', '10 min']] }],
    build: function (p) { return { settings: [S('system', 'screen_off_timeout', p.ms || '300000', '60000')] }; }
  });

  /* ============================== DPI (leitura + ajuste cauteloso) ============================== */
  add({
    id: 'dpi-read', cat: 'mira', name: 'Ver DPI e resolução atuais', tag: 'leitura', verified: 'aosp', min: 8, need: 'shell', risk: 'safe', readonly: true,
    short: 'Só lê. Mostra o DPI nativo e se há alteração.', desc: 'O comando mostra "Physical density" (o DPI nativo da tela) e "Override density" se alguém tiver mudado.',
    does: 'Executa "wm size" e "wm density" sem argumentos (somente leitura).', params: [],
    build: function () { return { apply: ['wm size', 'wm density'], noUndo: true }; }
  });
  add({
    id: 'dpi-set', cat: 'mira', name: 'Ajustar DPI (avançado)', tag: 'wm', verified: 'aosp', min: 8, need: 'shell', risk: 'attention',
    short: 'Muda o tamanho da interface do Android. Faixa limitada a ±10% do nativo.',
    desc: 'Altera a densidade (DPI) da interface do Android. Isso muda o tamanho de textos e botões do sistema; não muda a sensibilidade do Free Fire. O app só gera valores perto do DPI nativo que você leu e sempre mostra o comando de volta ao padrão.',
    does: 'Executa "wm density <valor>". DESATIVAR executa "wm density reset" (volta ao DPI original de fábrica).',
    honest: 'DPI não torna a mira mais precisa. Se mexer e a tela ficar ruim, use DESATIVAR. Se você já tinha um DPI personalizado, o reset volta ao de fábrica.',
    params: [
      { k: 'native', label: 'DPI nativo (Physical density lido acima)', type: 'number', def: 0, help: 'Rode "Ver DPI e resolução atuais" e digite aqui o número de "Physical density".' },
      { k: 'dpi', label: 'DPI desejado', type: 'number', def: 0, help: 'Aceita de 90% a 110% do nativo.' }
    ],
    build: function (p) {
      var d = Math.round(+p.dpi || 0), nat = Math.round(+p.native || 0);
      if (p._undo) return { undo: ['wm density reset'], unmarks: ['D'] };
      if (!nat) return { ok: false, reason: 'Primeiro rode "Ver DPI e resolução atuais" e digite o "Physical density" no campo DPI nativo.', empty: true };
      if (nat < 200 || nat > 700) return { ok: false, reason: 'DPI nativo fora do intervalo esperado (200 a 700). Confira o número lido.', empty: true };
      if (!d) return { ok: false, reason: 'Digite o DPI desejado (entre ' + Math.round(nat * 0.9) + ' e ' + Math.round(nat * 1.1) + ').', empty: true };
      if (d < nat * 0.9 || d > nat * 1.1) return { ok: false, reason: 'Fora da faixa segura (90% a 110% do nativo): ' + Math.round(nat * 0.9) + ' a ' + Math.round(nat * 1.1) + '.', empty: true };
      return { apply: ['wm density ' + d], marks: ['D'], undo: ['wm density reset'], unmarks: ['D'] };
    }
  });

  /* ------------------------------------------------------------------
     Perfis e pacotes. Cada entrada: id do item, params, ligado por padrão, motivo opcional.
     Os perfis ajustam as entradas conforme o aparelho (nível, Hz, Android).
     ------------------------------------------------------------------ */
  var P = (R.profiles = {});
  P.fluidez = {
    id: 'fluidez', name: 'Máxima fluidez', kicker: 'Regedit', icon: 'bolt',
    resumo: 'Busca a melhor fluidez que o SEU aparelho consegue: taxa máxima da tela, animações enxutas e menos coisa rodando por trás.',
    entries: function (c) {
      return [
        { id: 'hz-max', p: { mode: 'fixa' }, on: true, why: 'Mantém a tela na maior taxa suportada.' },
        { id: 'anim-all', p: { scale: '0.5' }, on: true, why: 'Interface do sistema mais ágil.' },
        { id: 'bg-stop', p: { apps: [] }, on: true, why: 'Libera memória fechando apps que você escolher.' },
        { id: 'game-mode', p: { mode: 'performance' }, on: false, why: 'Opcional: pede o modo Desempenho ao Android (pode aquecer).' }
      ];
    }
  };
  P.rank = {
    id: 'rank', name: 'Ranqueada', kicker: 'Free Fire Performance', icon: 'rank',
    resumo: 'Para partidas longas: consistência da tela e do sistema sem exagerar no calor.',
    entries: function (c) {
      return [
        { id: 'anim-all', p: { scale: '0.5' }, on: true, why: 'Interface mais rápida entre partidas.' },
        { id: 'hz-max', p: { mode: c.tier >= 3 ? 'fixa' : 'adapt' }, on: true, why: c.tier >= 3 ? 'Taxa fixa deixa a resposta consistente.' : 'Em aparelhos básicos, o modo adaptativo poupa calor e bateria.' },
        { id: 'bg-stop', p: { apps: [] }, on: true, why: 'Menos apps competindo por memória.' },
        { id: 'bg-appops', p: { apps: [] }, on: false, why: 'Opcional: restringe apps escolhidos em segundo plano.' },
        { id: 'game-mode', p: { mode: 'performance' }, on: false, why: 'Opcional: em partidas longas pode aquecer.' }
      ];
    }
  };
  P.x1 = {
    id: 'x1', name: 'X1', kicker: 'Free Fire Performance', icon: 'duel',
    resumo: 'Para duelos curtos: resposta máxima por pouco tempo.',
    entries: function (c) {
      return [
        { id: 'anim-all', p: { scale: '0.5' }, on: true, why: 'Interface mais rápida.' },
        { id: 'hz-max', p: { mode: 'fixa' }, on: true, why: 'Taxa fixa para duelos consistentes.' },
        { id: 'game-mode', p: { mode: 'performance' }, on: true, why: 'Sessões curtas: o modo Desempenho esquenta menos.' },
        { id: 'bg-stop', p: { apps: [] }, on: true, why: 'Libera memória antes do duelo.' }
      ];
    }
  };
  P.max = {
    id: 'max', name: 'Desempenho máximo', kicker: 'Free Fire Performance', icon: 'bolt',
    resumo: 'Tudo que o app oferece em favor da resposta. Gasta mais bateria e pode aquecer.',
    warn: function (c) { return c.tier <= 2 ? 'Seu aparelho é de nível ' + c.tier + ': este perfil pode aquecer e travar mais. Prefira o perfil Estabilidade.' : ''; },
    entries: function (c) {
      return [
        { id: 'anim-all', p: { scale: '0' }, on: true, why: 'Animações do sistema desligadas.' },
        { id: 'hz-max', p: { mode: 'fixa' }, on: true, why: 'Taxa máxima fixa.' },
        { id: 'game-mode', p: { mode: 'performance' }, on: true, why: 'Pede o modo Desempenho.' },
        { id: 'bg-stop', p: { apps: [] }, on: true, why: 'Encerra apps escolhidos.' },
        { id: 'bg-killall', p: {}, on: true, why: 'Limpa processos em cache.' },
        { id: 'bg-trim', p: {}, on: true, why: 'Libera caches.' },
        { id: 'sys-compile', p: { pkg: 'com.dts.freefireth' }, on: false, why: 'Opcional: pré-compila o app (leva alguns minutos).' }
      ];
    }
  };
  P.estab = {
    id: 'estab', name: 'Estabilidade', kicker: 'Free Fire Performance', icon: 'shield',
    resumo: 'Prioriza FPS e temperatura estáveis: taxa de atualização fixa numa faixa que o aparelho sustenta.',
    entries: function (c) {
      var stable = c.tier <= 2 ? Math.min(c.hz || 60, 60) : c.tier === 3 ? Math.min(c.hz || 60, 90) : (c.hz || 60);
      return [
        { id: 'anim-all', p: { scale: '0.5' }, on: true, why: 'Interface enxuta.' },
        { id: 'hz-max', p: { mode: 'fixa', hz: stable }, on: true, why: 'Taxa fixa em ' + stable + ' Hz: ' + (stable < (c.hz || 60) ? 'abaixo do máximo, para o aparelho aguentar sem oscilar.' : 'o máximo do seu aparelho nível ' + c.tier + '.') },
        { id: 'bg-stop', p: { apps: [] }, on: true, why: 'Menos concorrência por memória.' },
        { id: 'bg-appops', p: { apps: [] }, on: true, why: 'Restringe apps escolhidos em segundo plano.' },
        { id: 'bg-trim', p: {}, on: true, why: 'Libera caches.' },
        { id: 'game-mode', p: { mode: 'standard' }, on: false, why: 'Opcional: garante o modo Padrão (sem forçar desempenho).' }
      ];
    }
  };
  P.equil = {
    id: 'equil', name: 'Equilibrado', kicker: 'Free Fire Performance', icon: 'modes',
    resumo: 'Meio-termo: tela na taxa máxima de forma adaptativa e animações enxutas.',
    entries: function (c) {
      return [
        { id: 'anim-all', p: { scale: '0.5' }, on: true, why: 'Interface mais ágil.' },
        { id: 'hz-max', p: { mode: 'adapt' }, on: true, why: 'Adaptativa: alta quando precisa, economiza quando a tela está parada.' },
        { id: 'bg-stop', p: { apps: [] }, on: false, why: 'Opcional: encerra apps escolhidos.' }
      ];
    }
  };
  P.mira = {
    id: 'mira', name: 'Mira precisa', kicker: 'Regedit', icon: 'crosshair',
    resumo: 'Para quem puxa capa: animações, tela e resposta do sistema consistentes. A mira em si depende de sensibilidade e treino.',
    entries: function (c) {
      return [
        { id: 'anim-all', p: { scale: '0.5' }, on: true, why: 'Menos atraso visual nas telas do sistema.' },
        { id: 'hz-max', p: { mode: 'fixa' }, on: true, why: 'Tela na taxa máxima, de forma fixa, para movimento consistente.' },
        { id: 'touch-long', p: { ms: '300' }, on: true, why: 'Reconhece "tocar e segurar" mais rápido no sistema.' },
        { id: 'touch-show', p: { lvl: 'toques' }, on: false, why: 'Teste: mostra onde seus dedos tocam. Desligue depois.' },
        { id: 'touch-haptic', p: {}, on: false, why: 'Opcional: tira a vibração ao tocar.' }
      ];
    }
  };
  R.PROFILE_ORDER = ['rank', 'x1', 'max', 'estab', 'equil'];

  /* ------------------------------------------------------------------
     Notas por fabricante (só o que é conhecido; sem inventar chaves)
     ------------------------------------------------------------------ */
  R.brandNotes = function (ctx) {
    var b = (ctx.brand || '').toLowerCase(), n = (ctx.name || '').toLowerCase(), out = [];
    function is() { for (var i = 0; i < arguments.length; i++) if (b.indexOf(arguments[i]) > -1 || n.indexOf(arguments[i]) > -1) return true; return false; }
    if (ctx.ios) return ['iPhone não usa Android: Brevent e ADB não se aplicam. Use o gerador de sensibilidade e o botão de tiro, que funcionam normalmente.'];
    if (is('motorola', 'moto')) out.push('Motorola usa um Android próximo do original: as chaves padrão do Android costumam funcionar. O app Moto Gametime tem ajustes de jogo próprios.');
    else if (is('samsung', 'galaxy')) out.push('Samsung (One UI): as chaves de taxa de atualização podem ser ignoradas. Prefira Configurações → Tela → Suavidade de movimento. O Game Booster também tem modo de desempenho próprio.');
    else if (is('xiaomi', 'redmi', 'poco')) out.push('Xiaomi/Redmi/POCO: o sistema pode encerrar apps por conta própria. Para manter um app vivo, use Configurações → Apps → Gerenciar apps → (app) → Economia de bateria → Sem restrições. O Game Turbo é o modo de jogo do sistema.');
    else if (is('realme', 'oppo', 'oneplus')) out.push('Realme/OPPO/OnePlus: têm modo de jogo próprio (Game Space/Assistente de jogo, conforme o modelo). A taxa de atualização fica em Configurações → Tela e brilho.');
    else if (is('vivo', 'iqoo')) out.push('Vivo/iQOO: têm modo jogo próprio no sistema. A taxa de atualização fica em Configurações → Tela.');
    else if (is('infinix', 'tecno')) out.push('Infinix/Tecno: o sistema costuma ter modo de jogo e opção de taxa de atualização em Configurações → Tela, conforme o modelo.');
    else if (is('asus', 'rog')) out.push('ASUS/ROG: o X Mode e o Armoury Crate controlam desempenho e taxa de atualização. Use essas opções do sistema junto com os ajustes daqui.');
    else if (is('pixel', 'google')) out.push('Pixel: use Configurações → Tela → Exibição suave. O Android é próximo do original, então as chaves padrão costumam funcionar.');
    else if (is('sony', 'xperia')) out.push('Sony: o Android é próximo do original. O Game Enhancer tem ajustes de jogo próprios.');
    else if (is('huawei', 'honor')) out.push('Huawei/Honor recentes podem não ter serviços Google; instale o Brevent por uma fonte confiável. Os comandos de shell seguem iguais.');
    else out.push('Sem nota específica para esta marca. O app libera só o que é padrão do Android e informa quando algo precisa da versão correta.');
    return out;
  };

  R.HZ_FPS = [
    ['Hz (taxa de atualização)', 'É quantas vezes por segundo a TELA consegue mostrar uma imagem nova. É uma característica do hardware: 60, 90, 120, 144 Hz...'],
    ['FPS (quadros por segundo)', 'É quantos quadros o JOGO consegue produzir por segundo. Depende do jogo, do processador, da GPU, do calor e das opções gráficas.'],
    ['Como se relacionam', 'A tela só mostra o que o jogo entrega. Se o jogo roda a 60 FPS numa tela de 120 Hz, cada quadro aparece duas vezes: a tela não "dobra" o FPS. E uma tela de 60 Hz nunca mostra mais que 60 quadros por segundo.'],
    ['O que este app faz', 'Mantém a tela na maior taxa que ela realmente suporta, quando o Android permite. Não existe comando que transforme 60 Hz em 120 Hz, e o app não finge isso.']
  ];
})();
