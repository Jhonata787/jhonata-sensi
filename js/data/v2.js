/* DADOS DA MEGA ATUALIZAÇÃO — modos de geração, estilo de jogo, DPI, calibração e guia.
 * Só Free Fire, escala 0–200. Ordem dos vetores: [Geral, Ponto Vermelho, Mira 2x, Mira 4x, Mira AWM, Olhadinha]
 * Tudo aqui é ponto de partida estimado, não valor oficial.
 */
(function () {
  var J = (window.JS = window.JS || {});
  var D = (J.data = J.data || {});

  /* Cada modo muda a conta de verdade: deslocamento, folga do Ponto Vermelho, proporção das miras,
     peso dos fatores do aparelho, teto de segurança, ordem entre zoom e uma regra final própria (post). */
  D.GEN_ORDER = ['capa', 'precisao', 'agressivo', 'ranqueada', 'x1'];
  D.GEN = {
    capa: {
      label: 'Modo Capa', short: 'Capa', icon: 'crosshair',
      desc: 'Facilita a puxada para a cabeça: Ponto Vermelho bem acima da Geral, movimento rápido e teto de segurança mais baixo para não passar da cabeça.',
      off: [5, 7, 3, 1, -1, 1], gap: 9, ratio: [0, 0, 0.9, 0.8, 0.58, 0], blend: 0.4,
      gain: { smooth: 1, touch: 1.15, instab: 1.25 }, ceilAdj: [-6, -6, -4, -3, -2, -2], ord: [4, 4, 8], post: 'capa'
    },
    precisao: {
      label: 'Modo Precisão', short: 'Precisão', icon: 'fire',
      desc: 'Controle e estabilidade: valores mais baixos, zoom bem decrescente e limite que cai quando o aparelho é instável.',
      off: [-8, -8, -6, -4, -3, -6], gap: 4, ratio: [0, 0, 0.86, 0.74, 0.5, 0], blend: 0.5,
      gain: { smooth: 0.9, touch: 0.8, instab: 1.6 }, ceilAdj: [-2, -2, 0, 0, 0, 0], ord: [5, 6, 10], post: 'precisao'
    },
    agressivo: {
      label: 'Modo Agressivo', short: 'Agressivo', icon: 'bolt',
      desc: 'Movimentação e puxadas rápidas para quem joga avançando. Teto de segurança mais folgado e piso de velocidade na Geral.',
      off: [9, 8, 5, 2, 0, 8], gap: 6, ratio: [0, 0, 0.92, 0.84, 0.62, 0], blend: 0.35,
      gain: { smooth: 1.2, touch: 1.2, instab: 0.6 }, ceilAdj: [3, 3, 2, 1, 0, 2], ord: [3, 3, 6], post: 'agressivo'
    },
    ranqueada: {
      label: 'Modo Ranqueada', short: 'Ranqueada', icon: 'rank',
      desc: 'Equilibrado para partidas competitivas: Geral e Ponto Vermelho próximos, sem extremos, bom em várias situações.',
      off: [1, 2, 1, 0, 0, 1], gap: 6, ratio: [0, 0, 0.885, 0.8, 0.6, 0], blend: 0.4,
      gain: { smooth: 1, touch: 1, instab: 1 }, ceilAdj: [0, 0, 0, 0, 0, 0], ord: [4, 4, 8], post: 'ranqueada'
    },
    x1: {
      label: 'Modo X1', short: 'X1', icon: 'duel',
      desc: 'Duelos individuais: Ponto Vermelho e 2x soltos para puxar capa rápido de perto, 4x e AWM bem mais contidas.',
      off: [4, 8, 5, -2, -5, 3], gap: 10, ratio: [0, 0, 0.93, 0.7, 0.46, 0], blend: 0.4,
      gain: { smooth: 1.1, touch: 1.1, instab: 1 }, ceilAdj: [-1, 0, 0, -2, -3, 0], ord: [3, 6, 10], post: 'x1'
    }
  };

  /* Estilo de jogo: dedos e hábitos (ajustes pequenos, somados) */
  D.FINGERS = {
    2: { label: '2 dedos', desc: 'Só os polegares: mirar, andar e atirar no mesmo toque.', off: [-3, -3, -2, -1, 0, -2] },
    3: { label: '3 dedos', desc: 'Polegares + indicador esquerdo no tiro.', off: [0, 0, 0, 0, 0, 0] },
    4: { label: '4 dedos', desc: 'Polegares + os dois indicadores (tiro e ações).', off: [2, 2, 1, 1, 0, 2] },
    5: { label: '5 dedos', desc: 'Quatro dedos nos botões e mais um para ações extras.', off: [3, 3, 2, 1, 0, 3] }
  };
  D.PLAYSTYLES = {
    puxada: { label: 'Puxada rápida', off: [3, 4, 1, 0, -1, 0] },
    controle: { label: 'Controle de mira', off: [-3, -3, -2, -1, 1, -2] },
    agressiva: { label: 'Movimentação agressiva', off: [3, 2, 1, 0, 0, 4] },
    curta: { label: 'Combate de curta distância', off: [1, 3, 1, -3, -4, 1] },
    media: { label: 'Combate de média distância', off: [-1, -1, 2, 3, 3, -1] }
  };
  D.DPI = { min: 120, max: 800, presets: [320, 360, 400, 420, 440, 480, 540, 560], weight: [1, 0.9, 0.6, 0.4, 0.2, 0.8], maxEffect: 4 };

  /* Calibração: perguntas e intensidade (0 = não, 1 = às vezes, 2 = muito) */
  D.CALIB_Q = [
    { k: 'passando', q: 'Você sente que sua mira está passando da cabeça?' },
    { k: 'baixa', q: 'Sua mira está ficando muito baixa?' },
    { k: 'capa', q: 'Está difícil puxar capa?' },
    { k: 'rapida', q: 'A mira está muito rápida?' },
    { k: 'lenta', q: 'A mira está muito lenta?' },
    { k: 'pv', q: 'Você sente dificuldade para controlar o Ponto Vermelho?' }
  ];
  D.CALIB_LEVELS = [{ v: 0, l: 'Não' }, { v: 1, l: 'Às vezes' }, { v: 2, l: 'Muito' }];

  /* Avaliação da evolução */
  D.EVO_CRIT = [
    { k: 'capa', l: 'Facilidade para subir capa' },
    { k: 'controle', l: 'Controle da mira' },
    { k: 'precisao', l: 'Precisão' },
    { k: 'velocidade', l: 'Velocidade' },
    { k: 'conforto', l: 'Conforto durante a partida' }
  ];

  /* Guia de capa */
  D.GUIDE = [
    { t: 'Como testar a sensibilidade no treinamento', p: [
      'Entre no treino com o mesmo botão de tiro e a mesma arma que você usa nas partidas.',
      'Atire em um alvo parado, perto e longe, em rajadas de 3 a 5 tiros. Repita pelo menos 5 minutos sem mudar nada.',
      'Anote onde os tiros caem: na cabeça, acima dela ou no peito. É isso que diz o que ajustar.'] },
    { t: 'Como identificar uma sensibilidade muito alta', p: [
      'A mira passa da cabeça com frequência quando você puxa.',
      'Você corrige para baixo toda hora e perde o alvo ao rastrear.',
      'Pequenos movimentos do dedo viram giros grandes. Abaixe o campo envolvido de 3 em 3 pontos.'] },
    { t: 'Como identificar uma sensibilidade muito baixa', p: [
      'A mira fica no peito e você precisa arrastar o dedo até o limite da tela.',
      'O giro é lento demais para acompanhar um inimigo que se move.',
      'Suba o campo envolvido de 3 em 3 pontos e teste de novo.'] },
    { t: 'Como ajustar o Ponto Vermelho', p: [
      'O Ponto Vermelho decide o combate de perto. Mude só ele primeiro.',
      'Passando da cabeça: abaixe. Ficando baixo: suba. Sempre de 3 em 3.',
      'Mantenha ele um pouco acima da Geral para a capa subir parecido com a mira aberta e fechada.'] },
    { t: 'Como controlar a puxada', p: [
      'Puxe com movimento curto e firme para cima, sem balançar para os lados.',
      'Deixe espaço livre acima do botão de tiro. Se o dedo bate na borda, mova o botão para baixo.',
      'Treine arrastos de 1 a 2 cm. Arrasto longo costuma passar da cabeça.'] },
    { t: 'Como encontrar uma configuração confortável', p: [
      'Mude um campo por vez e anote o resultado na Evolução da Sensi.',
      'Use a mesma configuração por algumas partidas antes de julgar. Cansaço faz a mira tremer mais do que a sensibilidade.',
      'Use Calibrar Minha Sensi quando algo estiver errado: ele sugere poucos ajustes por rodada.'] }
  ];
})();
