/* DADOS DA VERSÃO 9.0 — perfis, armas, treino, ajuda, novidades, auditoria do Brevent, modelos de HUD e temas.
 * Só Free Fire, escala 0–200. Ordem dos vetores: [Geral, Ponto Vermelho, Mira 2x, Mira 4x, Mira AWM, Olhadinha]
 * Nada aqui é valor oficial do jogo. Onde algo é estimativa ou regra do app, o texto diz isso.
 */
(function () {
  var root = typeof window !== 'undefined' ? window : globalThis;
  var J = (root.JS = root.JS || {});
  var D = (J.data = J.data || {});

  /* ----------------------------------------------------------- perfis */
  D.PROFILE9_ORDER = ['capa', 'x1', 'ranqueada', 'agressivo', 'precisao', 'personalizado'];
  D.PROFILES9 = {
    capa: {
      label: 'Capa', gen: 'capa', icon: 'crosshair', cat: 'Sensi de capa',
      focus: ['Foco em puxada para a cabeça', 'Resposta rápida', 'Controle da mira', 'Equilíbrio para não passar da cabeça'],
      logic: 'Ponto Vermelho bem acima da Geral, movimento rápido e teto de segurança mais baixo para a mira não passar da cabeça.'
    },
    x1: {
      label: 'X1', gen: 'x1', icon: 'duel', cat: 'Sensi de X1',
      focus: ['Foco em confrontos individuais', 'Movimentação rápida', 'Controle em curta distância', 'Boa resposta durante as trocas de tiro'],
      logic: 'Ponto Vermelho e 2x soltos para puxar capa de perto; 4x e AWM bem mais contidas.'
    },
    ranqueada: {
      label: 'Ranqueada', gen: 'ranqueada', icon: 'rank', cat: 'Sensi de ranqueada',
      focus: ['Configuração equilibrada', 'Controle em diferentes distâncias', 'Estabilidade', 'Versatilidade'],
      logic: 'Geral e Ponto Vermelho próximos, sem extremos; as miras de zoom seguem a proporção padrão.'
    },
    agressivo: {
      label: 'Agressivo', gen: 'agressivo', icon: 'bolt', cat: 'Sensi personalizada',
      focus: ['Para quem avança bastante', 'Movimentação rápida', 'Ajustes voltados para combate próximo', 'Olhadinha solta para conferir flancos'],
      logic: 'Teto de segurança mais folgado, piso de velocidade na Geral e na Olhadinha.'
    },
    precisao: {
      label: 'Precisão', gen: 'precisao', icon: 'fire', cat: 'Sensi de precisão',
      focus: ['Controle mais cuidadoso', 'Movimentação equilibrada', 'Prioridade para precisão', 'Limite que cai em aparelho instável'],
      logic: 'Valores mais baixos, zoom bem decrescente e limite da Geral e do Ponto Vermelho que cai quando o aparelho é menos estável.'
    },
    personalizado: {
      label: 'Personalizado', gen: '', icon: 'sliders', cat: 'Sensi personalizada',
      focus: ['Você responde algumas perguntas', 'O app escolhe a base e a velocidade', 'Resultado explicado passo a passo'],
      logic: 'Suas respostas escolhem o modo de geração, o nível de velocidade, o estilo e os hábitos que entram na conta.'
    }
  };
  D.CUSTOM_Q = {
    speed: { l: 'Velocidade que você prefere', opts: null },
    priority: { l: 'O que pesa mais para você?', opts: [['puxada', 'Puxar capa'], ['equil', 'Equilíbrio'], ['controle', 'Controle da mira']] },
    dist: { l: 'Distância em que você mais luta', opts: [['curta', 'Curta'], ['media', 'Média'], ['longa', 'Longa'], ['mista', 'Mista']] },
    move: { l: 'Como você se movimenta', opts: [['agressiva', 'Avanço sempre'], ['equil', 'Alterno'], ['cautelosa', 'Espero e posiciono']] }
  };

  /* --------------------------------------------- calibração 9.0 (perguntas extras) */
  D.CALIB_Q9 = [
    { k: 'passando', q: 'Sua mira está passando da cabeça?' },
    { k: 'baixa', q: 'Sua mira está ficando no peito?' },
    { k: 'capa', q: 'Está difícil puxar capa?' },
    { k: 'rapida', q: 'A mira está muito rápida?' },
    { k: 'lenta', q: 'A mira está muito lenta?' },
    { k: 'pv', q: 'Está difícil controlar o Ponto Vermelho?' },
    { k: 'movel', q: 'Está difícil acertar alvos em movimento?' },
    { k: 'distancia', q: 'Está difícil controlar a mira em distâncias maiores?' }
  ];

  /* ------------------------------------------------------------ armas */
  /* Não existe sensibilidade por arma no jogo: ela é por mira. Aqui cada arma só aponta QUAL campo manda nela. */
  D.WEAPON_STYLES = {
    puxada: { label: 'Puxada rápida', d: [2, 3], desc: 'Sobe mais fácil. Se passar da cabeça, volte 3 pontos.' },
    equil: { label: 'Equilibrado', d: [0, 0], desc: 'Mantém os valores do seu perfil.' },
    controle: { label: 'Controle', d: [-2, -3], desc: 'Mais firme. Se ficar no peito, suba 3 pontos.' }
  };
  D.WEAPONS = [
    { id: 'ump', n: 'UMP', cls: 'Submetralhadora', range: 'curta a média', field: ['redDot'], tip: 'Combate próximo: o Ponto Vermelho manda. Para mira sem luneta, o campo Geral também pesa.' },
    { id: 'mp40', n: 'MP40', cls: 'Submetralhadora', range: 'curta', field: ['redDot'], tip: 'Luta de perto e rajada curta: foque no Ponto Vermelho e no controle da subida.' },
    { id: 'm1887', n: 'M1887', cls: 'Escopeta', range: 'curta', field: ['redDot'], tip: 'Tiros lentos e de curta distância: o que conta é achar o alvo rápido, então Ponto Vermelho e Geral.' },
    { id: 'desert', n: 'Desert Eagle (Águia do Deserto)', cls: 'Pistola', range: 'curta a média', field: ['redDot'], tip: 'A Desert Eagle e a Águia do Deserto são a mesma arma, só muda o nome em português. Tiro a tiro: Ponto Vermelho.' },
    { id: 'scar', n: 'SCAR', cls: 'Fuzil de assalto', range: 'média', field: ['redDot', 'scope2x', 'scope4x'], tip: 'Serve em várias distâncias: o campo certo depende da mira que você coloca na arma.' },
    { id: 'xm8', n: 'XM8', cls: 'Fuzil de assalto', range: 'média', field: ['redDot', 'scope2x', 'scope4x'], tip: 'Fuzil versátil: use Ponto Vermelho de perto, 2x e 4x para ir mais longe.' },
    { id: 'ak', n: 'AK', cls: 'Fuzil de assalto', range: 'média', field: ['redDot', 'scope2x', 'scope4x'], tip: 'Pega bem em média distância. Se a rajada sobe demais, abaixe o campo da mira em uso de 3 em 3.' },
    { id: 'm4a1', n: 'M4A1', cls: 'Fuzil de assalto', range: 'média', field: ['redDot', 'scope2x', 'scope4x'], tip: 'Fuzil de uso geral: ajuste o campo da mira em uso e teste no treino com rajadas de 3 a 5 tiros.' },
    { id: 'groza', n: 'Groza', cls: 'Fuzil de assalto', range: 'média a longa', field: ['redDot', 'scope2x', 'scope4x'], tip: 'Costuma ser usada com zoom: confira o 2x e o 4x além do Ponto Vermelho.' },
    { id: 'awm', n: 'AWM', cls: 'Sniper', range: 'longa', field: ['awm'], tip: 'O campo da AWM é o que manda: precisão e firmeza valem mais que velocidade.' },
    { id: 'o-smg', n: 'Outras submetralhadoras', cls: 'Submetralhadora', range: 'curta', field: ['redDot'], tip: 'Armas de curta distância seguem a mesma lógica da UMP e da MP40.' },
    { id: 'o-sg', n: 'Outras escopetas', cls: 'Escopeta', range: 'curta', field: ['redDot'], tip: 'Mesma lógica da M1887.' },
    { id: 'o-ar', n: 'Outros fuzis', cls: 'Fuzil de assalto', range: 'média', field: ['redDot', 'scope2x', 'scope4x'], tip: 'Escolha o campo pela mira que você usa na arma.' },
    { id: 'o-dmr', n: 'Outros fuzis de precisão', cls: 'Fuzil de precisão', range: 'média a longa', field: ['scope4x', 'awm'], tip: 'Usados com zoom: o 4x e o campo da AWM costumam mandar.' },
    { id: 'o-pistol', n: 'Outras pistolas', cls: 'Pistola', range: 'curta', field: ['redDot'], tip: 'Mesma lógica da Desert Eagle.' },
    { id: 'o-lmg', n: 'Outras metralhadoras', cls: 'Metralhadora', range: 'média', field: ['redDot', 'scope2x'], tip: 'Rajada longa: priorize o controle da subida.' }
  ];

  /* ----------------------------------------------------------- treino */
  D.TRAIN_CATS = [['mov', 'Movimentação'], ['ctl', 'Controle de mira'], ['prec', 'Precisão'], ['pux', 'Puxada'], ['ajs', 'Ajuste de sensibilidade'], ['adp', 'Adaptação às miras']];
  D.TRAIN = [
    { id: 't1', cat: 'mov', stage: 1, n: 'Aquecimento de movimento', area: 'Movimentação da mira', min: 3,
      goal: 'Girar a câmera em círculos suaves, sem atirar, para soltar o dedo.',
      steps: ['Entre no treino e fique parado.', 'Gire a câmera devagar para a direita e para a esquerda por 1 minuto.', 'Depois faça arrastos curtos, de 1 a 2 cm, em todas as direções.'],
      check: 'Consegui parar a mira exatamente onde quis, sem corrigir duas vezes.' },
    { id: 't2', cat: 'pux', stage: 2, n: 'Puxadas curtas', area: 'Puxadas curtas', min: 5,
      goal: 'Subir do peito até a cabeça com um arrasto curto e firme.',
      steps: ['Escolha um alvo parado a uns 10 passos.', 'Com a mira no peito, dê um arrasto curto para cima e atire 3 tiros.', 'Repita 20 vezes. Conte quantas terminaram na cabeça.'],
      check: 'Pelo menos metade das puxadas terminou na cabeça ou muito perto dela.' },
    { id: 't3', cat: 'ctl', stage: 3, n: 'Controle do Ponto Vermelho', area: 'Controle do Ponto Vermelho', min: 5,
      goal: 'Manter a mira estável em rajadas com o Ponto Vermelho.',
      steps: ['Use sua arma de sempre com o Ponto Vermelho.', 'Atire rajadas de 5 tiros em um alvo próximo.', 'Observe: a mira passa da cabeça, fica no peito ou fica certa? Anote.'],
      check: 'A maior parte das rajadas ficou entre o peito e a cabeça, sem passar por cima.' },
    { id: 't4', cat: 'prec', stage: 4, n: 'Precisão em alvo parado', area: 'Precisão', min: 5,
      goal: 'Acertar a cabeça de um alvo parado com tiros isolados.',
      steps: ['Atire tiros isolados, um por vez.', 'Dê uma pausa entre eles e reposicione a mira.', 'Conte os acertos na cabeça em 20 tiros.'],
      check: 'Acertei mais de um terço na cabeça, sem pressa.' },
    { id: 't5', cat: 'mov', stage: 5, n: 'Curta distância em movimento', area: 'Movimentação em curta distância', min: 5,
      goal: 'Acompanhar um alvo que se move, de perto.',
      steps: ['Fique a poucos passos do alvo e ande de lado.', 'Mantenha a mira no alvo enquanto se move.', 'Atire rajadas curtas e confira onde caem.'],
      check: 'Consegui manter a mira no alvo por mais da metade do tempo.' },
    { id: 't6', cat: 'ctl', stage: 6, n: 'Média distância', area: 'Controle em média distância', min: 5,
      goal: 'Controlar a rajada em alvos a uns 30 passos.',
      steps: ['Afaste-se do alvo até uns 30 passos.', 'Use o 2x ou o 4x, se tiver.', 'Rajadas de 3 a 5 tiros, sem puxar demais.'],
      check: 'Os tiros ficaram agrupados perto da cabeça ou do peito, sem sair do alvo.' }
    ,{ id: 't7', cat: 'ajs', stage: 7, n: 'Ajuste de sensibilidade, um campo por vez', area: 'Ajuste de sensibilidade', min: 8,
      goal: 'Encontrar o valor que combina com a sua mão mexendo em um único campo de cada vez.',
      steps: ['Anote a sensibilidade atual (ou salve no app) antes de começar.', 'Treine 2 minutos com um alvo parado e veja se a mira passa da cabeça ou fica curta.', 'Mude só o campo envolvido, de 3 em 3 pontos, e repita o mesmo treino.', 'Fique com o valor em que você erra menos e salve a versão.'],
      check: 'Consegui repetir o mesmo resultado em dois treinos seguidos com os valores anotados.' },
    { id: 't8', cat: 'adp', stage: 8, n: 'Adaptação entre os tipos de mira', area: 'Adaptação às miras', min: 6,
      goal: 'Sentir a diferença entre Ponto Vermelho, 2x, 4x e AWM sem perder o controle.',
      steps: ['No treino, escolha uma arma e atire 10 tiros em um alvo parado com o Ponto Vermelho.', 'Troque para a 2x e repita; depois a 4x; depois a AWM (um tiro por vez).', 'Observe em qual mira a câmera parece mais rápida ou mais lenta que as outras.', 'Se uma se destacar muito, ajuste só o campo dela na tela de resultado, de 3 em 3.'],
      check: 'Consigo mirar em todas as miras sem a câmera parecer de outra configuração.' }
  ];

  /* --------------------------------------------------- modelos de HUD */
  /* x, y = centro do elemento (0–1 da tela deitada); size = % do tamanho padrão */
  D.HUD9_EL = {
    fire1: { l: 'Tiro principal', t: 'fire', size: 100 }, fire2: { l: 'Tiro esquerdo', t: 'fire', size: 85 }, fire3: { l: 'Tiro extra', t: 'fire', size: 75 },
    joy: { l: 'Movimento', t: 'joy', size: 100, ref: true }, jump: { l: 'Pular', t: 'btn', size: 90 }, crouch: { l: 'Agachar', t: 'btn', size: 80 },
    prone: { l: 'Deitar', t: 'btn', size: 75 }, reload: { l: 'Recarregar', t: 'btn', size: 80 }, scope: { l: 'Mira', t: 'btn', size: 85 },
    grenade: { l: 'Granada', t: 'btn', size: 75 }, swap: { l: 'Trocar arma', t: 'btn', size: 75 }, mini: { l: 'Mapa', t: 'mini', size: 100, ref: true }
  };
  D.HUD9_ORDER = ['fire1', 'fire2', 'fire3', 'joy', 'jump', 'crouch', 'prone', 'reload', 'scope', 'grenade', 'swap', 'mini'];
  D.HUD9_TPL = {
    2: { label: '2 dedos', desc: 'Só os polegares: andar com um e mirar e atirar com o outro.',
      els: { fire1: [0.84, 0.6, 105, 1], fire2: [0.2, 0.4, 85, 0], fire3: [0.86, 0.24, 75, 0], joy: [0.15, 0.72, 100, 1], jump: [0.94, 0.8, 90, 1], crouch: [0.72, 0.87, 80, 1], prone: [0.66, 0.74, 75, 1], reload: [0.6, 0.87, 80, 1], scope: [0.74, 0.42, 85, 1], grenade: [0.9, 0.42, 75, 1], swap: [0.5, 0.89, 75, 1], mini: [0.09, 0.17, 100, 1] } },
    3: { label: '3 dedos', desc: 'Polegares e o indicador esquerdo, que atira acima do movimento.',
      els: { fire1: [0.84, 0.62, 100, 1], fire2: [0.17, 0.46, 90, 1], fire3: [0.86, 0.24, 75, 0], joy: [0.14, 0.75, 100, 1], jump: [0.94, 0.8, 90, 1], crouch: [0.72, 0.87, 80, 1], prone: [0.66, 0.74, 75, 1], reload: [0.6, 0.87, 80, 1], scope: [0.74, 0.44, 85, 1], grenade: [0.9, 0.42, 75, 1], swap: [0.5, 0.89, 75, 1], mini: [0.09, 0.17, 100, 1] } },
    4: { label: '4 dedos', desc: 'Polegares e os dois indicadores: tiro dos dois lados e um tiro extra no alto.',
      els: { fire1: [0.84, 0.64, 95, 1], fire2: [0.17, 0.44, 90, 1], fire3: [0.87, 0.26, 80, 1], joy: [0.14, 0.76, 100, 1], jump: [0.94, 0.82, 88, 1], crouch: [0.72, 0.88, 80, 1], prone: [0.66, 0.76, 75, 1], reload: [0.6, 0.88, 80, 1], scope: [0.72, 0.44, 85, 1], grenade: [0.93, 0.5, 75, 1], swap: [0.5, 0.89, 75, 1], mini: [0.09, 0.17, 100, 1] } },
    5: { label: '5 dedos', desc: 'Quatro dedos nos botões e um a mais para as ações, que sobem para as bordas de cima.',
      els: { fire1: [0.84, 0.64, 95, 1], fire2: [0.17, 0.44, 90, 1], fire3: [0.87, 0.26, 80, 1], joy: [0.14, 0.76, 100, 1], jump: [0.94, 0.82, 88, 1], crouch: [0.72, 0.88, 80, 1], prone: [0.66, 0.76, 75, 1], reload: [0.3, 0.14, 80, 1], scope: [0.7, 0.14, 85, 1], grenade: [0.58, 0.14, 75, 1], swap: [0.42, 0.14, 75, 1], mini: [0.09, 0.4, 85, 1] } }
  };

  /* ------------------------------------------- auditoria do Brevent 9.0 */
  /* Para cada comando da biblioteca: veredito, motivo e o que mudou. Nada foi mantido só por já existir. */
  D.BREV9_CATS = [
    { id: 'mem', l: 'Memória', icon: 'chip', d: 'Reduzir o que ocupa RAM antes de jogar, sem apagar dados.' },
    { id: 'cpu', l: 'Processamento', icon: 'bolt', d: 'Reduzir atividade desnecessária e usar os recursos do Android pensados para jogos.' },
    { id: 'bat', l: 'Bateria', icon: 'phone', d: 'Evitar consumo desnecessário e saber o que pode limitar o desempenho.' },
    { id: 'bg', l: 'Segundo plano', icon: 'modes', d: 'Encerrar ou restringir apps opcionais. Nada do sistema.' },
    { id: 'est', l: 'Estabilidade do Free Fire', icon: 'fire', d: 'Leituras e preparos que ajudam a evitar travamentos e calor.' }
  ];
  /* perms: o que o comando exige. effect: o efeito esperado, dito sem promessa. */
  D.BREV9 = [
    { id: 'sys-mem', cats: ['mem', 'est'], goal: 'Ver quanta memória o Free Fire está usando agora.', perms: 'Shell (ADB ou Brevent)', effect: 'Só leitura. Mostra números reais; não libera memória.' },
    { id: 'sys-meminfo', cats: ['mem', 'bg'], goal: 'Listar os processos que mais ocupam memória e identificar candidatos a encerrar.', perms: 'Shell (ADB ou Brevent)', effect: 'Só leitura. Cole a saída no app para ver a lista organizada.' },
    { id: 'bg-stop', cats: ['mem', 'bg'], goal: 'Fechar agora os apps que você marcar.', perms: 'Shell (ADB ou Brevent)', effect: 'Libera a memória desses apps neste momento. Eles voltam ao abrir. Efeito temporário.' },
    { id: 'bg-killall', cats: ['mem', 'bg'], goal: 'Limpar processos em cache que o Android já pode descartar.', perms: 'Shell (ADB ou Brevent)', effect: 'Libera um pouco de RAM agora. O Android faz isso sozinho quando precisa.' },
    { id: 'bg-appops', cats: ['bg', 'bat', 'mem'], goal: 'Impedir que apps marcados rodem em segundo plano.', perms: 'Shell (ADB ou Brevent)', effect: 'Menos atividade em segundo plano. Notificações desses apps podem atrasar. Dá para desfazer.' },
    { id: 'bg-trim', cats: ['mem'], goal: 'Apagar só arquivos de cache dos apps.', perms: 'Shell (ADB ou Brevent)', effect: 'Libera espaço de armazenamento, não RAM. Dados e contas não são tocados. Alguns apps abrem mais devagar uma vez.' },
    { id: 'sys-compile', cats: ['cpu'], goal: 'Pedir ao Android para otimizar o código de um app com base no uso.', perms: 'Shell (ADB ou Brevent)', effect: 'Pode ajudar a abertura de apps comuns. No Free Fire o efeito tende a ser pequeno. Faça carregando.' },
    { id: 'game-mode', cats: ['cpu', 'bat', 'est'], goal: 'Pedir ao Android o modo de jogo (Desempenho, Padrão ou Bateria).', perms: 'Shell (ADB ou Brevent) · Android 12 ou superior', effect: 'Só vale se o jogo e o fabricante suportarem. O modo Desempenho pode esquentar mais. Dá para desfazer.' },
    { id: 'anim-all', cats: ['cpu'], goal: 'Reduzir as animações do sistema Android.', perms: 'Shell (ADB ou Brevent)', effect: 'O sistema parece mais rápido. Não aumenta o FPS do jogo. Dá para desfazer.' },
    { id: 'hz-max', cats: ['cpu', 'bat'], goal: 'Manter a tela na maior taxa de atualização que ela realmente tem.', perms: 'Shell (ADB ou Brevent) · Android 10 ou superior', effect: 'Tela mais fluida, com mais bateria e mais calor. Alguns fabricantes ignoram. Não cria FPS no jogo. Dá para desfazer.' },
    { id: 'touch-haptic', cats: ['bat'], goal: 'Desligar a vibração de toque do sistema.', perms: 'Shell (ADB ou Brevent)', effect: 'Economiza um pouco de bateria e tira distração. Não deixa o toque mais rápido. Dá para desfazer.' },
    { id: 'touch-timeout', cats: ['bat'], goal: 'Definir por quanto tempo a tela fica ligada sem toque.', perms: 'Shell (ADB ou Brevent)', effect: 'Tela acesa por menos tempo gasta menos bateria. Dá para desfazer.' },
    { id: 'sys-thermal', cats: ['est', 'bat'], goal: 'Ver o estado térmico informado pelo Android.', perms: 'Shell (ADB ou Brevent) · Android 10 ou superior', effect: 'Só leitura. Ajuda a saber se o celular está limitando por calor.' },
    { id: 'sys-battery', cats: ['bat', 'est'], goal: 'Ler nível, temperatura e estado de carga da bateria.', perms: 'Shell (ADB ou Brevent)', effect: 'Só leitura. Cole a saída no app para ver a temperatura real.' },
    { id: 'sys-diag', cats: ['est'], goal: 'Ver modelo, Android, tela, memória e bateria.', perms: 'Shell (ADB ou Brevent)', effect: 'Só leitura, para conferir a ficha técnica do aparelho.' }
  ];
  D.BREV9_AUDIT = [
    ['anim-all', 'ok', 'Mantido. As três escalas de animação existem em qualquer Android 8+ e são as mesmas das Opções do desenvolvedor. Exige shell. Muda só o sistema, não o FPS do jogo.'],
    ['anim-window', 'lib', 'Mantido só na biblioteca (versão individual do anterior).'],
    ['anim-transition', 'lib', 'Mantido só na biblioteca (versão individual do anterior).'],
    ['anim-animator', 'lib', 'Mantido só na biblioteca (versão individual do anterior).'],
    ['anim-read', 'lib', 'Mantido só na biblioteca (leitura).'],
    ['hz-max', 'ok', 'Mantido com aviso. As chaves de Hz mudam por fabricante e podem ser ignoradas. Hz é da tela, FPS é do jogo. Gasta mais bateria.'],
    ['hz-read', 'lib', 'Mantido só na biblioteca (leitura).'],
    ['game-mode', 'ok', 'Mantido. "cmd game mode" existe a partir do Android 12. O efeito depende do jogo e do fabricante, e o app diz isso.'],
    ['bg-stop', 'ok', 'Mantido. "am force-stop" existe em todas as versões. Só apps escolhidos por você, nunca do sistema.'],
    ['bg-killall', 'ok', 'Mantido. "am kill-all" só encerra processos que o Android já considera descartáveis.'],
    ['bg-appops', 'ok', 'Mantido. RUN_ANY_IN_BACKGROUND existe a partir do Android 9 e é desfeito com o valor default.'],
    ['bg-trim', 'ok', 'Mantido com texto corrigido: libera espaço de armazenamento, não RAM. Não apaga dados.'],
    ['sys-compile', 'ok', 'Mantido. Comando oficial do ART; o app avisa que no Free Fire o efeito é pequeno.'],
    ['sys-diag', 'ok', 'Mantido (leitura).'],
    ['sys-thermal', 'ok', 'Mantido (leitura). "dumpsys thermalservice" existe a partir do Android 10.'],
    ['sys-mem', 'ok', 'Mantido (leitura).'],
    ['touch-long', 'fora', 'Fora da central: muda um ajuste de acessibilidade do sistema que não tem relação comprovada com o jogo.'],
    ['touch-show', 'fora', 'Fora da central: é ferramenta de teste (mostra toques), não otimização. Continua na biblioteca.'],
    ['touch-haptic', 'ok', 'Mantido em Bateria, com a nota de que só tira a vibração e economiza pouco.'],
    ['touch-timeout', 'ok', 'Mantido em Bateria, com a nota de que tela acesa gasta bateria.'],
    ['dpi-read', 'lib', 'Mantido só na biblioteca (leitura). A Central de DPI explica como ler o seu DPI.'],
    ['dpi-set', 'fora', 'Removido do Brevent 9.0. Mudar o DPI do Android pode deixar a interface difícil de usar e não é sensibilidade do jogo. Continua apenas no Regedit, como cópia manual com comando de reset.']
  ];
  /* apps que a leitura de memória nunca marca como candidato (sistema, segurança, chamadas e conectividade) */
  D.PROTECTED_PKG = /^(android$|system$|system_server|com\.android\.|com\.google\.android\.(gms|gsf|webview|inputmethod|permissioncontroller|packageinstaller|providers|ext|apps\.nexuslauncher|dialer|telephony)|com\.samsung\.android\.(incallui|dialer|messaging|app\.telephonyui|bluetooth|spay)|com\.sec\.|com\.miui\.(home|securitycenter|systemui)|com\.xiaomi\.(finddevice|xmsf)|com\.motorola\.|org\.codeaurora|vendor\.|\/system\/|\/vendor\/|surfaceflinger|media\.|zygote|\.launcher|systemui|keyboard|dialer|phone$|\.phone|bluetooth|nfc|telecom|wifi|dts\.free|com\.dts\.)/i;
  /* apps sociais e de mídia comuns: bons candidatos a encerrar antes de jogar */
  D.OPTIONAL_PKG = /whatsapp|instagram|facebook|messenger|tiktok|musically|kwai|youtube|telegram|discord|spotify|netflix|twitter|snapchat|chrome|pinterest|shein|shopee|mercadolivre|amazon|uber|ifood|twitch|deezer|globoplay|picpay|nubank/i;

  /* ------------------------------------------------------------- ajuda */
  D.HELP = [
    { id: 'gerar', t: 'Como gerar sensibilidade', ill: 'gerar', steps: [
      'Abra Sensibilidade e escolha o seu celular. Se ele não estiver na lista, digite o Hz e o tamanho da tela na ficha manual.',
      'Escolha o perfil: Capa, X1, Ranqueada, Agressivo, Precisão ou Personalizado.',
      'Toque em Gerar. Os seis valores aparecem na escala 0 a 200 do Free Fire.',
      'Digite cada valor no campo de mesmo nome dentro do jogo e teste no treino.'], note: 'O valor é um ponto de partida estimado. Ajuste de 3 em 3 pontos.' },
    { id: 'calibrar', t: 'Como calibrar a mira', ill: 'calib', steps: [
      'Abra Calibração 9.0 e escolha a sensibilidade que você usa.',
      'Responda as 8 perguntas: Não, Às vezes ou Muito.',
      'O app propõe no máximo 3 ajustes pequenos. Compare o antes e o depois.',
      'Aplique, treine 5 minutos e calibre de novo se precisar. A calibração fica salva no histórico.'], note: 'Poucos ajustes por vez deixam você sentir o efeito de cada um.' },
    { id: 'brevent', t: 'Como utilizar o Brevent', ill: 'brevent', steps: [
      'Abra Otimização, Brevent 9.0. Escolha uma categoria.',
      'Marque as operações que quer. O app mostra o que cada uma faz e pede confirmação.',
      'Toque em Executar otimização para gerar o script, copie e cole no Brevent ou no ADB.',
      'Para voltar atrás, use Restaurar. O backup dos valores originais fica no próprio celular.'], note: 'O navegador não executa comandos do Android. O app prepara o script, você roda com a ferramenta que tem permissão.' },
    { id: 'diag', t: 'Como interpretar os diagnósticos', ill: 'diag', steps: [
      'Em Desempenho e Saúde do aparelho, o que o navegador informa aparece com o selo "medido".',
      'O que o navegador não informa (temperatura, por exemplo) aparece como "indisponível". Para ter o valor real, rode o comando de leitura e cole a saída no app.',
      'Estimativas da base de aparelhos vêm com o selo "estimado".'], note: 'Nenhum valor é inventado: se faltar, o app diz que faltou.' },
    { id: 'hud', t: 'Como personalizar o HUD', ill: 'hud', steps: [
      'Abra Personalização, HUD. Escolha 2, 3, 4 ou 5 dedos para carregar um modelo.',
      'Arraste os botões com o dedo. Toque em um botão para mudar tamanho e opacidade.',
      'Toque em Salvar layout e dê um nome. Cada quantidade de dedos pode ter o seu layout.',
      'No jogo, reproduza as posições pelo editor do próprio Free Fire.'], note: 'O app não altera o HUD do jogo: serve para planejar e guardar o layout.' },
    { id: 'dpi', t: 'Como configurar o DPI', ill: 'dpi', steps: [
      'Veja o seu DPI em Configurações do Android, Opções do desenvolvedor, "Menor largura".',
      'Digite o valor na Central de DPI. O app guarda o histórico.',
      'Gere a sensibilidade de novo: o DPI entra como um fator pequeno e estimado.'], note: 'DPI não é a sensibilidade do Free Fire e o app nunca altera o DPI do celular.' },
    { id: 'salvar', t: 'Como salvar uma sensibilidade', ill: 'salvar', steps: [
      'Depois de gerar, toque em Salvar configuração ou na estrela.',
      'Em Minhas sensibilidades, dê um nome, escolha a categoria, escreva observações e avalie.',
      'Use Copiar, Comparar, Favoritar ou Apagar quando quiser.'], note: 'Tudo fica guardado só neste aparelho.' },
    { id: 'backup', t: 'Como restaurar um backup', ill: 'backup', steps: [
      'Abra Minha conta, Backup 9.0 e toque em Exportar. Guarde o arquivo.',
      'Para restaurar, toque em Importar e escolha o arquivo.',
      'O app valida o arquivo e mostra o que vai mudar. Escolha Mesclar (não apaga nada) ou Substituir (pede confirmação).'], note: 'Antes de substituir, o app guarda uma cópia automática dos dados atuais.' },
    { id: 'lab', t: 'Como utilizar o SENSI LAB', ill: 'lab', steps: [
      'Abra Laboratório, Sensi LAB. Comece de uma sensibilidade sua ou da recomendada.',
      'Mexa nos controles de A e B e compare no gráfico.',
      'Salve o experimento, dê uma nota depois de jogar e marque os favoritos.'], note: 'O laboratório ajuda a achar uma configuração confortável. Ele não calcula a sensibilidade perfeita.' }
  ];

  /* ---------------------------------------------------------- novidades */
  D.CHANGELOG = [
    { v: '11.0', date: '29/12/2026', title: 'Nova fase', items: [
      ['Novo', 'Identidade visual, ícone, abertura e tela inicial novos.'],
      ['Novo', 'JHÔNATA AI: conversa com histórico, análise de print e chamada de voz.'],
      ['Novo', 'Biblioteca, Meus aparelhos, Estatísticas, Conquistas e exportação em PDF.'],
      ['Melhoria', 'Atalhos personalizáveis e geração mais rápida.']
    ] },
    { v: '10.3.0', date: '2026-12-24', title: 'Visual em vidro', items: [
      ['Novo', 'Barra inferior flutuante em vidro, com cinco ícones redesenhados e um indicador que desliza suavemente até a aba escolhida.'],
      ['Novo', 'Cor roxa como identidade padrão (quem já escolheu outra cor mantém a sua em Configurações).'],
      ['Melhoria', 'Topo em vidro, cartões e botões arredondados, tipografia mais limpa e transições de página mais suaves.']
    ] },
    { v: '10.2.0', date: '2026-12-24', title: 'Perfil, aparelhos e atualização automática', items: [
      ['Novo', 'Foto e nome do seu perfil (definidos pelo administrador) aparecem numa bolinha no topo; toque para abrir seu perfil completo.'],
      ['Novo', 'Meu perfil mostra plano, ativação, vencimento, dias restantes, dispositivos e Minhas estatísticas (contagens reais do app).'],
      ['Novo', 'Cada KEY tem um limite de dispositivos controlado pelo servidor; ao atingir, o app explica que todos já estão em uso.'],
      ['Melhoria', 'O app se atualiza sozinho e tem a tela Atualizar app em Mais.']
    ] },
    { v: '10.1.0', date: '2026-12-23', title: 'Sistema oficial de KEYs', items: [
      ['Novo', 'Tela "Ative seu acesso": a KEY é conferida pelo servidor KEY Manager, nunca no aparelho.'],
      ['Novo', 'Aba Minha KEY com status, plano, dias restantes, ID da conta e histórico de renovações.'],
      ['Novo', 'Conta com código de recuperação e progresso salvo no servidor, para reinstalar ou trocar de aparelho.'],
      ['Melhoria', 'Atualizar o app não apaga seus dados nem pede a KEY de novo quando o acesso continua válido.'],
      ['Melhoria', 'Sem servidor configurado, nenhuma função é bloqueada.']
    ] },
    { v: '10.0.0', date: '2026-12-22', title: 'JHÔNATA SENSI 10.0', items: [
      ['Novo', 'Tela inicial redesenhada: cartão principal do gerador, atalhos e indicadores com os seus dados reais.'],
      ['Novo', 'Gerador em quatro etapas (aparelho, perfil, ajustes e resumo), com DPI e preferência de mira no próprio fluxo.'],
      ['Novo', 'Resultado em cartões individuais, copiar valor por valor, compartilhar e animação de conclusão.'],
      ['Novo', 'Central de desempenho com seis áreas: desempenho, estabilidade, bateria, armazenamento, recomendações e jogos.'],
      ['Novo', 'Treinamento organizado em seis áreas, agora com oito exercícios (ajuste de sensibilidade e adaptação entre as miras).'],
      ['Melhoria', 'Perfis salvos ganharam o botão Duplicar, além de editar, favoritar, comparar e excluir.'],
      ['Melhoria', 'Base técnica reorganizada para receber novidades futuras sem mudar o que já funciona.']
    ] },
    { v: '9.0.0', date: '2026-12-21', title: 'JHÔNATA SENSI 9.0', items: [
      ['Novo', 'Identidade visual nova, navegação por categorias e painel principal reorganizado.'],
      ['Novo', 'Seis perfis de sensibilidade: Capa, X1, Ranqueada, Agressivo, Precisão e Personalizado.'],
      ['Novo', 'Calibração 9.0 com 8 perguntas, ajustes graduais, comparação antes e depois e histórico.'],
      ['Novo', 'Brevent 9.0: categorias, auditoria dos comandos, execução com confirmação, leitura de saídas e restauração.'],
      ['Novo', 'Desempenho 9.0, Central de FPS e Estabilidade, Saúde do aparelho e Diagnóstico de conexão.'],
      ['Novo', 'Editor de HUD horizontal com modelos de 2 a 5 dedos e layouts salvos.'],
      ['Novo', 'SENSI LAB, Sensi por arma, Teste de toque, Treinamento de capa, Comparador de aparelhos e Analisador de sensi.'],
      ['Novo', 'Assistente Jhônata, Meu perfil com estatísticas reais, Backup 9.0, Compartilhar sensi com QR Code, temas e avisos internos.'],
      ['Melhoria', 'A Central de DPI ganhou histórico, explicações e comparação entre valores.'],
      ['Melhoria', 'O gerador passou a usar o que você avaliou para propor ajustes graduais.'],
      ['Correção', 'Comandos antigos foram auditados. O ajuste de DPI saiu do Brevent, e o texto de limpeza de cache agora diz que libera armazenamento, não RAM.'],
      ['Mantido', 'Seus dados da versão 2.0 continuam aqui: salvos, histórico, avaliações, DPI, estilo, HUD e calibração.']
    ] },
    { v: '2.0.0', date: '2026-12-16', title: 'Mega atualização 2.0', items: [
      ['Novo', 'Modos de geração, calibração, comparação, DPI, estilo de jogo, evolução, guia de capa e HUD.']
    ] }
  ];

  /* --------------------------------------------------------- aparência */
  D.ACCENTS = {
    red: { l: 'Vermelho', c: '#e5222b', c2: '#ff4650', d: '#6d1117', g: 'rgba(229,34,43,.16)' },
    blue: { l: 'Azul', c: '#2f7bf5', c2: '#6aa7ff', d: '#14315f', g: 'rgba(47,123,245,.18)' },
    green: { l: 'Verde', c: '#1fae6e', c2: '#3ecf8e', d: '#0e4a31', g: 'rgba(31,174,110,.18)' },
    orange: { l: 'Laranja', c: '#f08a1c', c2: '#ffab4a', d: '#5d3407', g: 'rgba(240,138,28,.18)' },
    neon: { l: 'Neon 11', c: '#3b82f6', c2: '#22d3ee', d: '#10275c', g: 'rgba(34,211,238,.18)' },
    violet: { l: 'Violeta', c: '#8b5cf6', c2: '#b093ff', d: '#35206b', g: 'rgba(139,92,246,.18)' },
    gold: { l: 'Dourado VIP', vip: true, c: '#c9962f', c2: '#f2c867', d: '#4a3408', g: 'rgba(242,200,103,.2)' }
  };
})();
