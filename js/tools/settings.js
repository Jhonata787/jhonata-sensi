/* CONFIGURAÇÕES — tema, animações, vibração, dados, instalação e atualização. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui;

  var KEYS_RESET = ['settings'];
  function wipeAll() {
    var rm = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('jhs.') === 0) rm.push(k); } rm.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* ignore */ }
    ['settings', 'saved', 'history', 'sensi.last', 'hud.cfg', 'hud.custom', 'device.last', 'devices.custom', 'optimize.checks', 'regedit.ok', 'regedit.marks', 'regedit.params', 'liso.goals', 'fullred.last', 'optimize.last', 'evo', 'dpi.cfg', 'player.cfg', 'calib.bias', 'calib.log', 'hud.demo', 'calib.seed', 'stats', 'profile9', 'dpi.hist', 'hud9', 'lab', 'train9', 'assist9', 'weapon9', 'learn.log', 'notices9', 'perf9', 'health9', 'brev9', 'conn9', 'backup.last', 'backup.auto', 'backup.v2', 'release9.seen', 'release10.seen', 'app.ver', 'app.first', 'ia.conversas', 'ia.mem', 'ia.atual', 'meus.disp', 'atalhos', 'release11.seen', 'novidades.cache'].forEach(function (k) { J.store.remove(k); });
  }

  J.router.add('config', {
    title: 'Configurações', parent: 'menu', tab: 'config',
    render: function (page) {
      J.append(page, U.head('Preferências', ['Confi', h('em', null, 'gurações')]));
      var s = J.settings.get();

      page.appendChild(U.sec('01', 'Aparência'));
      page.appendChild(U.field('Tema', U.seg([{ v: 'dark', l: 'Escuro' }, { v: 'amoled', l: 'Preto total' }], s.theme, function (v) { J.settings.set({ theme: v }); J.router.render(); }), 'O preto total economiza bateria em telas AMOLED.'));
      page.appendChild(h('div', { class: 'mt2' }, U.field('Animações', U.seg([{ v: 'auto', l: 'Automático' }, { v: 'full', l: 'Completas' }, { v: 'reduced', l: 'Reduzidas' }], s.motion, function (v) { J.settings.set({ motion: v }); J.router.render(); }), 'Automático segue a configuração de acessibilidade do celular.')));
      page.appendChild(h('div', { class: 'mt1' }, U.switchRow('Vibração leve ao copiar e tocar', 'Só funciona em aparelhos e navegadores que permitem.', s.haptics, function (v) { J.settings.set({ haptics: v }); if (v) J.vibe(15); })));

      page.appendChild(U.sec('02', 'Instalação e atualização'));
      var ver = h('dd', null, 'v' + J.VERSION), upd = h('div', { class: 'row wrap mt1' });
      page.appendChild(h('div', { class: 'panel' }, U.kv([
        ['Versão', ver],
        ['Como está aberto', J.isStandalone() ? 'App instalado' : 'No navegador'],
        ['Modo offline', window.JS_NO_SW ? 'Indisponível nesta versão de teste' : 'serviceWorker' in navigator ? (navigator.serviceWorker.controller ? 'Ativo' : 'Ativa depois do primeiro carregamento') : 'Não suportado neste navegador']
      ]), upd));
      J.sw.version().then(function (v) { if (v) ver.textContent = 'v' + J.VERSION + ' · cache ' + v; });
      function drawUpd() {
        J.empty(upd);
        upd.appendChild(U.btn('Verificar atualização', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () {
          J.toast('Procurando atualização…'); J.sw.check().then(function (has) { J.toast(has ? 'Atualização pronta. Toque em "Aplicar".' : 'Você já está na versão mais recente.', has ? 'ok' : ''); drawUpd(); });
        } }));
        if (J.sw.waiting || (J.sw.reg && J.sw.reg.waiting)) upd.appendChild(U.btn('Aplicar atualização', { sm: true, icon: 'download', onClick: function () { J.sw.apply(); } }));
        if (!J.isStandalone()) upd.appendChild(U.link('#/instalar', 'Como instalar'));
      }
      drawUpd();
      var off = J.bus.on('sw-update', drawUpd);

      page.appendChild(U.sec('03', 'Seus dados'));
      page.appendChild(h('div', { class: 'stack tight' },
        h('a', { class: 'item', href: '#/minha-key' }, h('span', { class: 'ii' }, J.icon('shield')), h('span', null, h('b', null, 'Minha KEY'), h('small', null, 'Acesso, validade, conta e progresso')), J.icon('chevron', 's')),
        h('a', { class: 'item', href: '#/salvos' }, h('span', { class: 'ii' }, J.icon('bookmark')), h('span', null, h('b', null, 'Gerenciar favoritos'), h('small', null, J.saved.all().length + ' salvos · exportar e importar')), J.icon('chevron', 's')),
        h('button', { type: 'button', class: 'item', onClick: function () { J.confirm('Limpar o histórico?', 'Os favoritos continuam salvos.', 'Limpar', true).then(function (ok) { if (ok) { J.history.clear(); J.toast('Histórico limpo', 'ok'); } }); } }, h('span', { class: 'ii' }, J.icon('history')), h('span', { style: { textAlign: 'left' } }, h('b', null, 'Limpar histórico'), h('small', null, J.history.all().length + ' itens')), h('span')),
        h('button', { type: 'button', class: 'item', onClick: function () { J.confirm('Restaurar configurações?', 'Tema, animações e vibração voltam ao padrão. Seus salvos e histórico não são apagados.', 'Restaurar').then(function (ok) { if (ok) { J.settings.reset(); J.toast('Configurações restauradas', 'ok'); J.router.render(); } }); } }, h('span', { class: 'ii' }, J.icon('refresh')), h('span', { style: { textAlign: 'left' } }, h('b', null, 'Restaurar configurações'), h('small', null, 'Só as preferências desta tela')), h('span'))));
      page.appendChild(h('div', { class: 'mt2' }, h('button', { type: 'button', class: 'ghost danger block', onClick: function () {
        J.confirm('Apagar todos os dados?', 'Remove favoritos, histórico, aparelho escolhido, layouts e configurações guardados neste aparelho. Não dá para desfazer.', 'Apagar tudo', true).then(function (ok) { if (ok) { wipeAll(); J.settings.apply(); J.toast('Tudo apagado', 'ok'); J.router.go('menu'); } });
      } }, J.icon('trash', 's'), 'Apagar todos os dados')));
      page.appendChild(h('p', { class: 'note dim mt1' }, J.store.persistent ? 'Os dados ficam no armazenamento local do navegador, só neste aparelho.' : 'O armazenamento do navegador está bloqueado: o que você salvar some ao fechar o app.'));

      page.appendChild(U.sec('04', 'Sobre o app'));
      page.appendChild(h('div', { class: 'stack tight' },
        h('a', { class: 'item', href: '#/privacidade' }, h('span', { class: 'ii' }, J.icon('shield')), h('span', null, h('b', null, 'Política de privacidade'), h('small', null, 'O que é guardado e o que é lido')), J.icon('chevron', 's')),
        h('a', { class: 'item', href: '#/sobre' }, h('span', { class: 'ii' }, J.icon('info')), h('span', null, h('b', null, 'Sobre o Jhônata Sensi'), h('small', null, 'Versão, limites e créditos')), J.icon('chevron', 's')),
        h('a', { class: 'item', href: '#/instalar' }, h('span', { class: 'ii' }, J.icon('download')), h('span', null, h('b', null, 'Como instalar no celular'), h('small', null, 'Passo a passo pelo Chrome')), J.icon('chevron', 's'))));
      return off;
    }
  });
})();
