/* JHÔNATA AI — endereço do backend (Cloudflare Worker). Não é segredo: a chave/IA fica só no servidor. */
(function () {
  'use strict';
  var J = window.JS;
  J.ia = J.ia || {};
  J.ia.ENDPOINT = 'https://jhonata-sensi-ia.jhonata-sensi.workers.dev';
  J.ia.TIMEOUT = 25000;
})();
