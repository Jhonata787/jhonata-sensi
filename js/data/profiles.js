/* DADOS DE CONFIGURAÇÃO — estilos, finalidades, perfis Full Vermelho e predefinições de botão de tiro.
 * SENSIBILIDADE: tudo aqui é só para o FREE FIRE, na escala dele (0 a 200). Nenhuma escala de outro jogo é usada.
 * Tudo aqui é "ponto de partida" calculado pelo motor (lib/engine.js). Nada é valor garantido nem oficial.
 * Ordem dos campos nos vetores:  [Geral, Ponto Vermelho, Mira 2x, Mira 4x, Mira AWM, Olhadinha]
 */
(function () {
  var J = (window.JS = window.JS || {});
  J.data = J.data || {};

  J.data.GAME = 'Free Fire';
  J.data.SCALE = { min: 0, max: 200 };

  J.data.FIELDS = [
    { k: 'geral', l: 'Geral', w: 1, d: 'Movimento da mira e da câmera sem zoom. É o campo que mais manda na puxada para subir capa.' },
    { k: 'redDot', l: 'Ponto Vermelho', w: 1, d: 'Controle em combate próximo. Acompanha a Geral para a capa subir igual com a mira aberta.' },
    { k: 'scope2x', l: 'Mira 2x', w: 0.9, d: 'Lunetas de zoom baixo: equilíbrio entre velocidade e precisão.' },
    { k: 'scope4x', l: 'Mira 4x', w: 0.8, d: 'Lunetas de zoom médio: controle em distância maior, sem passar do alvo.' },
    { k: 'awm', l: 'Mira AWM', w: 0.6, d: 'Mira de sniper (AWM e similares). Precisa de precisão e estabilidade.' },
    { k: 'look', l: 'Olhadinha', w: 1, d: 'Giro rápido e confortável ao olhar em volta sem mudar a direção do personagem.' }
  ];

  /* ------------------------------------------------------------------
     MODELO DO FREE FIRE (escala 0–200)
     Pontos de referência = faixas que jogadores costumam usar (referência de comunidade, NÃO oficial),
     para um celular intermediário de 90 Hz. O motor desloca cada campo por aparelho e por função.
     ------------------------------------------------------------------ */
  J.data.ANCHOR = [166, 174, 154, 140, 104, 64];       /* ponto de partida equilibrado */
  J.data.CAPA_BIAS = [4, 5, 2, 0, -1, 0];              /* foco fixo do app: subir capa */
  J.data.FLOOR = [90, 95, 75, 55, 30, 10];             /* abaixo disso o campo fica sem uso prático */
  J.data.CEIL = [198, 198, 190, 176, 150, 100];        /* teto base (antes do ajuste por aparelho) */
  J.data.CEIL_OVERSHOOT = [28, 28, 26, 24, 20, 14];    /* quanto a instabilidade derruba o teto */
  J.data.CEIL_TOUCH = [10, 10, 8, 6, 6, 6];            /* quanto um toque lento derruba o teto */
  J.data.ZOOM_RATIO = [0, 0, 0.885, 0.80, 0.60, 0];    /* proporção típica em relação ao Ponto Vermelho */
  /* peso de cada fator do aparelho em cada campo */
  J.data.DEV_W = {
    smooth: [1, 0.8, 0.6, 0.45, 0.25, 0.9],
    touch: [1, 0.6, 0.3, 0, -0.4, 0.8],
    dens: [1, 0.9, 0.7, 0.5, 0.3, 0.8],
    instab: [1, 1, 0.9, 0.8, 0.7, 0.5]
  };
  /* tendência de uso por marca (referência de comunidade, já reduzida pela metade) */
  J.data.BRAND_TREND = {
    apple: [3.5, 1, 0, -2, -1, -3.5],
    samsung: [0, 0, 0, 0.5, 1.5, 1.5],
    xiaomi: [2.3, 2.3, 2.5, 3, -1, 1.5],
    motorola: [-5, -3, -2.5, -2, 1.5, 1.5],
    realme: [0, 0, 0, 0.5, -1, -1]
  };
  J.data.BRAND_LABEL = { apple: 'iPhone', samsung: 'Samsung', xiaomi: 'Xiaomi / Redmi / POCO', motorola: 'Motorola', realme: 'Realme / Tecno / Infinix' };
  J.data.GAMING_RX = /rog phone|\brog\b|red ?magic|nubia|iqoo|black ?shark|legion/;

  /* ordem real das etapas do cálculo (a tela de processamento mostra estas mesmas etapas) */
  J.data.STEPS = [
    { id: 'identify', w: 8, phrase: 'Identificando seu dispositivo...' },
    { id: 'touch', w: 10, phrase: 'Analisando as características da tela...' },
    { id: 'perf', w: 12, phrase: 'Estudando o desempenho do dispositivo...' },
    { id: 'profile', w: 8, phrase: 'Lendo seu estilo de jogo e seu DPI...' },
    { id: 'geral', w: 12, phrase: 'Calculando os parâmetros de sensibilidade...' },
    { id: 'redDot', w: 10, phrase: 'Ajustando o Ponto Vermelho...' },
    { id: 'scopes', w: 14, phrase: 'Ajustando o equilíbrio das miras...' },
    { id: 'balance', w: 10, phrase: 'Equilibrando velocidade e precisão...' },
    { id: 'capa', w: 10, phrase: 'Preparando a configuração para subir capa...' },
    { id: 'final', w: 8, phrase: 'Finalizando sua sensibilidade personalizada...' }
  ];

  J.data.STYLES = {
    muito: { label: 'Muito rápida', short: 'Muito rápida', desc: 'Câmera gira bastante com pouco arrasto. Exige controle fino.', off: [14, 13, 13, 12, 10, 14] },
    rapida: { label: 'Rápida', short: 'Rápida', desc: 'Giro ágil, ainda controlável para a maioria.', off: [8, 7, 7, 6, 5, 8] },
    equil: { label: 'Equilibrada', short: 'Equilibrada', desc: 'Meio-termo entre velocidade e firmeza. Bom para começar.', off: [0, 0, 0, 0, 0, 0] },
    precisa: { label: 'Precisa', short: 'Precisa', desc: 'Giro mais curto, favorece mira estável e movimentos pequenos.', off: [-16, -15, -14, -12, -10, -14] },
    custom: { label: 'Personalizada', short: 'Personalizada', desc: 'Você escolhe o nível de velocidade de 1 a 10.', off: null }
  };
  /* âncoras do nível "Personalizada" (1 a 10) */
  J.data.CUSTOM_ANCHORS = [[1, 'precisa'], [5, 'equil'], [7.5, 'rapida'], [10, 'muito']];

  J.data.PLAYERS = {
    rush: { label: 'Agressivo / rush', desc: 'Entra rápido nos combates.', off: [4, 5, 3, 1, 0, 4] },
    equil: { label: 'Equilibrado', desc: 'Alterna entre entrar e esperar.', off: [0, 0, 0, 0, 0, 0] },
    cauto: { label: 'Cauteloso', desc: 'Prefere posição e tiros calculados.', off: [-4, -4, -2, 0, 2, -3] },
    longa: { label: 'Longa distância', desc: 'Usa mais 4x e AWM.', off: [-6, -7, 0, 6, 9, -4] }
  };

  /* gap = quanto o Ponto Vermelho costuma ficar acima da Geral nessa finalidade */
  J.data.PURPOSES = {
    ranked: {
      label: 'Rankeada', icon: 'rank', desc: 'Partidas ranqueadas de Battle Royale',
      items: {
        capa: { label: 'Subir capa', desc: 'Prioriza o arrasto vertical rápido do ponto vermelho até a cabeça.', off: [6, 7, 3, 1, -2, 0], gap: 8 },
        mov: { label: 'Movimentação rápida', desc: 'Giro ágil e olhadinha solta para conferir os flancos.', off: [8, 3, 2, 0, -2, 9], gap: 5 },
        curta: { label: 'Curta distância', desc: 'Foco em combate próximo: ponto vermelho mais solto, miras de zoom mais contidas.', off: [4, 8, 3, -5, -9, 3], gap: 10 },
        equil: { label: 'Equilibrada', desc: 'Sem inclinação: serve para todo tipo de combate.', off: [0, 0, 0, 0, 0, 0], gap: 7 },
        agress: { label: 'Jogador agressivo', desc: 'Entradas rápidas e trocação de tiro intensa.', off: [10, 9, 5, 2, 0, 5], gap: 8 }
      }
    },
    x1: {
      label: 'X1', icon: 'duel', desc: 'Duelos um contra um',
      items: {
        puxada: { label: 'Puxadas rápidas', desc: 'Prioriza subir a mira rápido no ponto vermelho.', off: [7, 10, 4, 0, -4, 3], gap: 9 },
        capa: { label: 'Capa no X1', desc: 'Ponto vermelho e 2x mais soltos para corrigir a altura da mira em duelo.', off: [5, 9, 5, 1, -3, 1], gap: 9 },
        mov: { label: 'Movimentação', desc: 'Giro e olhadinha ágeis para acompanhar o adversário.', off: [8, 3, 2, 0, -3, 9], gap: 5 },
        prec: { label: 'Precisão', desc: 'Valores mais contidos para corrigir a mira com calma.', off: [-7, -5, -4, -3, -4, -5], gap: 4 },
        proximo: { label: 'Combates próximos', desc: 'Foco em curtíssima distância.', off: [5, 8, 3, -6, -10, 3], gap: 10 }
      }
    },
    all: {
      label: 'Todos os modos', icon: 'modes', desc: 'Um ponto de partida para cada modo',
      items: {
        br: { label: 'Battle Royale', desc: 'Mais zoom e distâncias maiores: 4x e AWM um pouco mais soltos.', off: [-2, 1, 3, 4, 4, 0], gap: 6 },
        cs: { label: 'Contra Squad', desc: 'Combates curtos e rápidos: ponto vermelho solto, zoom contido.', off: [5, 6, 3, -5, -8, 4], gap: 9 },
        rank: { label: 'Ranqueada', desc: 'Pequena inclinação para rapidez de decisão.', off: [3, 3, 2, 0, 0, 2], gap: 7 },
        casual: { label: 'Casual', desc: 'Valores mais folgados e confortáveis.', off: [-6, -5, -4, -3, -3, -4], gap: 4 },
        x1: { label: 'X1', desc: 'Duelo: ponto vermelho mais solto.', off: [5, 7, 4, 0, -3, 3], gap: 9 },
        custom: { label: 'Personalizado', desc: 'Sem inclinação de modo: vale o que você escolher em velocidade.', off: [0, 0, 0, 0, 0, 0], gap: 6 }
      }
    }
  };

  /* Variações calculadas para "gerar outra configuração". Valores em "passos" (1 passo = 2 a 4 pontos,
     o tamanho depende da estabilidade do aparelho: celular instável varia menos). */
  J.data.VARIANTS = [
    { name: 'Base recomendada', desc: 'O ponto de partida calculado.', off: [0, 0, 0, 0, 0, 0] },
    { name: 'Mais firme', desc: 'Tudo um pouco mais baixo, para ganhar controle.', off: [-2, -2, -2, -2, -1.5, -2] },
    { name: 'Mais solta', desc: 'Tudo um pouco mais alto, para ganhar velocidade.', off: [2, 2, 2, 2, 1.5, 2] },
    { name: 'Geral alta, miras contidas', desc: 'Gira rápido sem mira e fica firme ao usar zoom.', off: [3, 1.5, -0.5, -2, -2, 1.5] },
    { name: 'Geral contida, miras soltas', desc: 'Gira com calma sem mira e acompanha melhor com zoom.', off: [-2.5, 1, 2.5, 2.5, 2, -1] },
    { name: 'Capa reforçada', desc: 'Geral e Ponto Vermelho um pouco mais soltos para a capa subir mais fácil, com as miras de zoom no mesmo lugar.', off: [2, 3, 1, 0, -1, 0] }
  ];

  J.data.TIER_LABELS = ['', 'Básico', 'Intermediário baixo', 'Intermediário', 'Intermediário alto', 'Topo de linha'];
  J.data.TIER_HELP = [
    '',
    'Costuma travar em jogos pesados; poucas opções gráficas altas.',
    'Roda jogos leves e médios; trava em cenas pesadas.',
    'Roda a maioria dos jogos em gráficos médios com fluidez razoável.',
    'Roda bem gráficos altos na maioria dos jogos.',
    'Aguenta gráficos máximos e taxa de quadros alta.'
  ];

  J.data.RESOLUTIONS = [
    { id: 'hd', label: 'HD+ (1600×720)', aspect: 2.22 },
    { id: 'fhd', label: 'Full HD+ (2400×1080)', aspect: 2.22 },
    { id: 'fhd2', label: 'Full HD+ (2340×1080)', aspect: 2.17 },
    { id: 'fhd3', label: 'Full HD+ (2532×1170, iPhone)', aspect: 2.16 },
    { id: 'qhd', label: 'Quad HD+ (3200×1440)', aspect: 2.22 },
    { id: 'tab', label: 'Tablet / dobrável (16:10)', aspect: 1.6 },
    { id: 'old', label: 'Antigo 16:9 (1920×1080)', aspect: 1.78 }
  ];

  /* ------------------------------------------------------------------
     Predefinições do botão de tiro (coordenadas = centro do botão, 0..1)
     size: % relativo ao botão padrão da prévia · op: opacidade em %
     ------------------------------------------------------------------ */
  J.data.HUD_PRESETS = {
    x1: { label: 'X1', fingers: 3, mode: 'x1', desc: 'Botão grande e baixo para puxar rápido no duelo. Segundo botão opcional à esquerda.',
      b: { fire1: { on: 1, x: 0.85, y: 0.64, size: 110, op: 100 }, fire2: { on: 0, x: 0.11, y: 0.44, size: 80, op: 100 }, fire3: { on: 0, x: 0.9, y: 0.33, size: 72, op: 100 } } },
    rank: { label: 'Rankeada', fingers: 3, mode: 'rank', desc: 'Tamanho médio e centralizado no alcance do polegar. Bom para trocar entre combate e movimentação.',
      b: { fire1: { on: 1, x: 0.86, y: 0.62, size: 100, op: 100 }, fire2: { on: 0, x: 0.11, y: 0.44, size: 80, op: 100 }, fire3: { on: 0, x: 0.9, y: 0.33, size: 72, op: 100 } } },
    cs: { label: 'Contra Squad', fingers: 3, mode: 'cs', desc: 'Dois botões de tiro para trocar tiro rápido em espaço curto.',
      b: { fire1: { on: 1, x: 0.84, y: 0.6, size: 104, op: 100 }, fire2: { on: 1, x: 0.12, y: 0.44, size: 78, op: 100 }, fire3: { on: 0, x: 0.9, y: 0.33, size: 72, op: 100 } } },
    f2: { label: '2 dedos', fingers: 2, mode: 'rank', desc: 'Só os polegares: um único botão de tiro maior e bem posicionado.',
      b: { fire1: { on: 1, x: 0.86, y: 0.62, size: 112, op: 100 }, fire2: { on: 0, x: 0.11, y: 0.44, size: 80, op: 100 }, fire3: { on: 0, x: 0.9, y: 0.33, size: 72, op: 100 } } },
    f3: { label: '3 dedos', fingers: 3, mode: 'rank', desc: 'Polegares + indicador esquerdo no segundo botão de tiro.',
      b: { fire1: { on: 1, x: 0.87, y: 0.6, size: 94, op: 100 }, fire2: { on: 1, x: 0.11, y: 0.44, size: 80, op: 100 }, fire3: { on: 0, x: 0.9, y: 0.33, size: 72, op: 100 } } },
    f4: { label: '4 dedos', fingers: 4, mode: 'rank', desc: 'Polegares + os dois indicadores em botões de tiro (esquerdo e direito alto).',
      b: { fire1: { on: 1, x: 0.88, y: 0.58, size: 90, op: 100 }, fire2: { on: 1, x: 0.11, y: 0.44, size: 80, op: 100 }, fire3: { on: 1, x: 0.9, y: 0.33, size: 72, op: 100 } } },
    custom: { label: 'HUD personalizado', fingers: 3, mode: 'rank', desc: 'Começa do seu último layout salvo (ou do padrão Rankeada).',
      b: { fire1: { on: 1, x: 0.86, y: 0.62, size: 100, op: 100 }, fire2: { on: 0, x: 0.11, y: 0.44, size: 80, op: 100 }, fire3: { on: 0, x: 0.9, y: 0.33, size: 72, op: 100 } } }
  };

  /* ------------------------------------------------------------------
     Perfis Full Vermelho — conjunto de recomendações coerentes.
     Nenhum perfil "garante" capa: são pontos de partida e hábitos de treino.
     ------------------------------------------------------------------ */
  var COMMON_VISUAL = [
    'Qualidade gráfica: escolha o nível que mantém o FPS estável no seu aparelho. FPS estável ajuda mais a mirar do que gráfico alto.',
    'Taxa de quadros: use a maior opção que o seu aparelho segura sem engasgar durante a partida inteira.',
    'Brilho: se você perde inimigos em áreas escuras, aumente um pouco o brilho do jogo.',
    'Película e capinha: tire o que atrapalha o deslize do dedo; limpe a tela antes de jogar.',
    'Os nomes das opções mudam conforme a versão e a região do jogo. Procure por termos parecidos em Configurações.'
  ];
  J.data.FULLRED = {
    x1: {
      name: 'Full Vermelho X1', short: 'X1', tag: 'Duelo', mode: 'x1', purpose: 'capa', style: 'rapida', player: 'rush', hud: 'x1',
      resumo: 'Para duelos um contra um: ponto vermelho solto, botão de tiro grande e treino de puxada curta.',
      redDot: [
        'Dê prioridade ao Ponto Vermelho: ele é quem decide o duelo de curta distância.',
        'Antes de entrar, deixe a mira na altura da cabeça. Assim a puxada precisa subir pouco.',
        'No treino, atire rajadas de 3 a 5 tiros em um alvo parado e observe se passam da cabeça ou ficam no peito.'
      ],
      aim: [
        'Mira 2x: use para duelos um pouco mais longos; se perder o alvo ao rastrear, suba 2 a 3 pontos.',
        'Mira 4x e AWM: mantenha mais baixas. No X1 quase não se usa, então a prioridade é o ponto vermelho.'
      ],
      visual: COMMON_VISUAL,
      precision: [
        'Mova-se em zigue-zague curto enquanto mira, em vez de ficar parado.',
        'Faça 10 minutos de treino por dia com o mesmo valor antes de trocar a sensibilidade.',
        'Mude só um campo por vez (por exemplo só o Ponto Vermelho) e anote o resultado.'
      ],
      capa: [
        'Puxada de capa: toque no botão de tiro e arraste o dedo para cima, em movimento curto, enquanto atira.',
        'Deixe espaço livre acima do botão de tiro. Se o dedo bate na borda da tela, mova o botão para baixo.',
        'Treine arrastos de 1 a 2 cm. Arrastos longos costumam passar da cabeça.'
      ]
    },
    rank: {
      name: 'Full Vermelho Rankeada', short: 'Rankeada', tag: 'Ranked', mode: 'ranked', purpose: 'capa', style: 'equil', player: 'equil', hud: 'rank',
      resumo: 'Para ranqueada: equilibrado entre curta e média distância, sem exagerar na velocidade.',
      redDot: [
        'Ponto Vermelho levemente acima das miras de zoom, para combates próximos sem perder estabilidade.',
        'Ao andar, mantenha a mira alinhada com a cabeça: isso poupa a puxada e reduz erros.',
        'Compare duas versões (A e B) no comparador do app e fique com a que você acerta mais no treino.'
      ],
      aim: [
        'Mira 2x e 4x: valores decrescentes ajudam a manter estabilidade em média distância.',
        'Mira AWM: mais baixa. Pequenos movimentos fazem mais diferença do que arrastos longos.'
      ],
      visual: COMMON_VISUAL,
      precision: [
        'Prefira rajadas curtas e controladas a segurar o gatilho por muito tempo.',
        'Use cobertura para recarregar e para voltar a pré-mirar a altura da cabeça.',
        'Teste a mesma sensibilidade por algumas partidas antes de julgar.'
      ],
      capa: [
        'Puxe a mira para cima com o polegar no botão de tiro em movimentos curtos e consistentes.',
        'Se você usa dois botões de tiro, treine alternar sem perder a mira.',
        'Ajuste o tamanho do botão: grande demais atrapalha o giro, pequeno demais dificulta acertar o toque.'
      ]
    },
    cs: {
      name: 'Full Vermelho CS', short: 'CS', tag: 'Contra Squad', mode: 'all', purpose: 'cs', style: 'rapida', player: 'rush', hud: 'cs',
      resumo: 'Para Contra Squad: combates curtos e rápidos, ponto vermelho solto e zoom contido.',
      redDot: [
        'Ponto Vermelho mais solto: os confrontos são perto e rápidos.',
        'Faça pré-mira em cantos e portas na altura da cabeça.'
      ],
      aim: [
        'Mira 4x e AWM ficam bem mais baixas, pois quase não são usadas no CS.',
        'Mira 2x serve para corredores mais longos; mantenha um valor intermediário.'
      ],
      visual: COMMON_VISUAL,
      precision: [
        'Mantenha o movimento lateral curto, para continuar acertando.',
        'Evite mudar a sensibilidade no meio de uma sequência de partidas.',
        'Veja onde você erra mais (passa da cabeça, fica baixo ou perde o alvo) e ajuste um campo por vez.'
      ],
      capa: [
        'Dois botões de tiro ajudam a trocar tiros rápido; use o segundo só se você realmente usa.',
        'Puxada curta para cima logo no início do tiro funciona melhor que puxada longa no CS.'
      ]
    },
    agress: {
      name: 'Full Vermelho Agressivo', short: 'Agressivo', tag: 'Rush', mode: 'ranked', purpose: 'agress', style: 'muito', player: 'rush', hud: 'f4',
      resumo: 'Para quem entra rápido: giro muito solto. Pede mais treino de controle.',
      redDot: [
        'Valores altos exigem arrastos muito curtos. Treine em alvo parado antes de levar para a partida.',
        'Se passar da cabeça com frequência, reduza o Ponto Vermelho de 3 em 3 até estabilizar.'
      ],
      aim: [
        'Mantenha 4x e AWM abaixo das demais: mira aberta com velocidade alta perde o alvo fácil.'
      ],
      visual: COMMON_VISUAL,
      precision: [
        'Comece pelo botão "Mais firme" do gerador se sentir a mira "escapar".',
        'Combine com botão de tiro grande para ter toque preciso apesar da velocidade.',
        'Aqueça o dedo com 5 minutos de treino antes de partidas importantes.'
      ],
      capa: [
        'Puxadas bem curtas. Com sensibilidade alta, 0,5 a 1 cm já move bastante a câmera.',
        'Posicione o botão mais baixo para ter espaço de arrasto acima dele.'
      ]
    },
    equil: {
      name: 'Full Vermelho Equilibrado', short: 'Equilibrado', tag: 'Versátil', mode: 'ranked', purpose: 'equil', style: 'equil', player: 'equil', hud: 'rank',
      resumo: 'Perfil neutro e versátil, bom para começar e fazer seus próprios ajustes.',
      redDot: [
        'Use como base e ajuste de 2 em 2 pontos conforme o treino.',
        'Se estiver na dúvida entre dois valores, escolha o menor e suba depois.'
      ],
      aim: [
        'Zoom decrescente: 2x acima de 4x, e 4x acima de AWM, para manter estabilidade.'
      ],
      visual: COMMON_VISUAL,
      precision: [
        'Mantenha um caderno ou use os Salvos do app para registrar qual ajuste ficou melhor.',
        'Descanse as mãos: cansaço faz a mira tremer mais do que a sensibilidade.',
        'Treine em horários em que você está calmo e descansado.'
      ],
      capa: [
        'Puxada curta e firme para cima, sem balançar para os lados.',
        'Escolha um tamanho de botão confortável e não mude toda hora.'
      ]
    }
  };
  J.data.FULLRED_ORDER = ['x1', 'rank', 'cs', 'agress', 'equil'];
})();
