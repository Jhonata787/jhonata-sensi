/* ACESSO · mensagens — todos os textos de ativação num lugar só (para a futura tela de KEY e para o servidor). */
(function (root) {
  'use strict';
  var M = {
    inactive: { tone: 'dim', title: 'Sem ativação', text: 'Nenhuma KEY ativada neste aparelho.' },
    checking: { tone: 'dim', title: 'Consultando', text: 'Consultando o servidor de acesso…' },
    valid: { tone: 'ok', title: 'KEY válida', text: 'Acesso ativo.' },
    invalid: { tone: 'bad', title: 'KEY inválida', text: 'Esta KEY não foi reconhecida. Confira os caracteres e tente de novo.' },
    expired: { tone: 'warn', title: 'KEY expirada', text: 'O período desta KEY terminou.' },
    revoked: { tone: 'bad', title: 'KEY revogada', text: 'Esta KEY foi desativada pelo administrador.' },
    offline: { tone: 'warn', title: 'Sem conexão', text: 'Não foi possível consultar o servidor agora. Tente novamente com internet.' },
    not_configured: { tone: 'dim', title: 'Ativação indisponível', text: 'O servidor de ativação ainda não foi configurado nesta versão.' },
    error: { tone: 'bad', title: 'Erro na consulta', text: 'O servidor respondeu com um erro. Tente novamente em instantes.' }
  };
  var API = { get: function (code) { return M[code] || M.error; }, all: M };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  var J = root.JS; if (J) { J.access = J.access || {}; J.access.messages = API; }
})(typeof window !== 'undefined' ? window : globalThis);
