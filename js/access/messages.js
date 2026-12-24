/* ACESSO · mensagens — todos os textos de ativação num lugar só. Só aparecem depois de uma resposta REAL do servidor (ou de falha real de conexão). */
(function (root) {
  'use strict';
  var M = {
    inactive: { tone: 'dim', title: 'Sem ativação', text: 'Nenhuma KEY ativada nesta conta.' },
    checking: { tone: 'dim', title: 'Consultando', text: 'Consultando o servidor de acesso…' },
    valid: { tone: 'ok', title: 'KEY válida', text: 'Acesso ativo.' },
    activated: { tone: 'ok', title: 'KEY ativada com sucesso!', text: 'Sua assinatura está ativa.' },
    renewed: { tone: 'ok', title: 'KEY ativada com sucesso!', text: 'Os dias da nova KEY foram somados ao seu acesso.' },
    already_active: { tone: 'ok', title: 'Tudo certo', text: 'Sua conta já possui uma ativação válida.' },
    invalid: { tone: 'bad', title: 'Essa KEY é inválida.', text: 'Confira os caracteres e tente de novo.' },
    used: { tone: 'bad', title: 'Essa KEY já foi utilizada.', text: 'Cada KEY funciona em uma única conta.' },
    expired: { tone: 'warn', title: 'Essa KEY expirou.', text: 'O período desta KEY terminou.' },
    revoked: { tone: 'bad', title: 'KEY revogada', text: 'Esta KEY foi desativada pelo administrador.' },
    rate: { tone: 'warn', title: 'Muitas tentativas', text: 'Aguarde alguns minutos antes de tentar de novo.' },
    offline: { tone: 'warn', title: 'Sem conexão', text: 'Não foi possível conectar ao servidor.' },
    not_configured: { tone: 'dim', title: 'Servidor não configurado', text: 'Informe o endereço do servidor de KEYs para ativar.' },
    account_lost: { tone: 'bad', title: 'Conta não reconhecida', text: 'O servidor não reconhece esta conta. Use "Recuperar conta" com seu ID e código de recuperação.' },
    devices: { tone: 'warn', title: 'Limite de dispositivos atingido', text: 'Todos os dispositivos permitidos para esta KEY já estão em uso. Peça ao administrador para desvincular um aparelho ou aumentar o limite.' },
    unlinked: { tone: 'bad', title: 'Aparelho desvinculado', text: 'O administrador desvinculou este aparelho. Entre de novo com seu ID e código de recuperação, se ainda houver vaga.' },
    error: { tone: 'bad', title: 'Erro na consulta', text: 'O servidor respondeu com um erro. Tente novamente em instantes.' }
  };
  var API = { get: function (code) { return M[code] || M.error; }, all: M };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  var J = root.JS; if (J) { J.access = J.access || {}; J.access.messages = API; }
})(typeof window !== 'undefined' ? window : globalThis);
