/* JHÔNATA AI — tela de conversa (evolução do Assistente Jhônata; mesma rota #/assistente). */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data, IA = J.ia, X = J.util;
  var SUG = ['Minha mira está passando da cabeça', 'Está difícil puxar capa', 'Minha mira fica no peito', 'Como organizo meu HUD com 3 dedos?', 'Como uso o Brevent no app?', 'Como instalo o aplicativo?', 'Como salvo um backup?'];

  function reduzirImagem(file) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type) || file.size > 15e6) return rej(new Error('img'));
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1024 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.78));
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
      im.src = url;
    });
  }

  J.router.add('assistente', {
    title: 'JHÔNATA AI', parent: 'menu', tab: 'menu',
    render: function (page) {
      var conv = IA.atual(), vivo = true, ocupado = false, imagem = null, abort = new AbortController();
      var chat = h('div', { class: 'chat ai-chat', 'aria-live': 'polite' });
      var chips = h('div', { class: 'chips ai-chips' });
      var inp = h('input', { class: 'in', type: 'text', maxlength: 500, placeholder: 'Conte o que acontece na mira…', 'aria-label': 'Mensagem para o JHÔNATA AI', autocomplete: 'off' });
      var send = h('button', { type: 'submit', class: 'btn sm ai-send', 'aria-label': 'Enviar' }, h('span', { class: 't' }, 'Enviar'));
      var file = h('input', { type: 'file', accept: 'image/*', class: 'hide', 'aria-label': 'Escolher imagem' });
      var anexo = h('div', { class: 'ai-anexo' });
      var clip = h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Enviar captura de tela', onClick: function () { file.click(); } }, J.icon('upload'));
      var form = h('form', { class: 'chatf ai-form', onSubmit: function (e) { e.preventDefault(); enviar(inp.value); } }, inp, send, clip);

      page.appendChild(h('div', { class: 'ai-head' },
        h('div', { class: 'ai-orb', 'aria-hidden': 'true' }, h('i'), h('i'), h('b', null, 'J')),
        h('div', { class: 'grow' }, h('b', null, 'JHÔNATA AI'), h('small', null, 'Especialista em Free Fire e no app')),
        h('a', { class: 'ibtn ai-ligar', href: '#/chamada', 'aria-label': 'Ligar para o JHÔNATA AI' }, J.icon('phone'))));
      page.appendChild(h('div', { class: 'row wrap ai-acoes' },
        U.btn('Nova conversa', { kind: 'ghost', sm: true, icon: 'plus', onClick: function () { if (!conv.msgs.length) return; IA.nova(); J.router.render(); } }),
        U.btn('Histórico', { kind: 'ghost', sm: true, icon: 'history', onClick: historico }),
        U.btn('Limpar', { kind: 'ghost', sm: true, icon: 'trash', onClick: function () { J.confirm('Apagar esta conversa?', 'As mensagens saem deste aparelho.', 'Apagar', true).then(function (ok) { if (ok) { IA.apagar(conv.id); J.router.render(); } }); } })));
      page.appendChild(chat); page.appendChild(chips); page.appendChild(anexo); page.appendChild(form); page.appendChild(file);
      page.appendChild(h('p', { class: 'note dim center-t' }, 'Respostas online usam IA no servidor do app. Sem internet, respondo pelas regras do próprio aparelho. Nada garante capa.'));

      function historico() {
        var box = h('div', { class: 'stack tight' }), folha;
        var list = IA.conversas();
        if (!list.length) box.appendChild(h('p', { class: 'note' }, 'Nenhuma conversa salva ainda.'));
        list.forEach(function (c) { box.appendChild(h('button', { type: 'button', class: 'item', onClick: function () { IA.abrir(c.id); folha.close(); J.router.render(); } }, h('span', { class: 'ii' }, J.icon('chat')), h('span', { style: { textAlign: 'left' } }, h('b', null, c.titulo), h('small', null, J.timeAgo(c.ts))), h('span'))); });
        folha = J.sheet({ title: 'Conversas', body: box, actions: [{ label: 'Fechar' }] });
      }
      function chipsDe() {
        J.empty(chips);
        if (conv.msgs.length > 1) return;
        SUG.forEach(function (q) { chips.appendChild(h('button', { type: 'button', class: 'chip', onClick: function () { enviar(q); } }, q)); });
      }
      function bolha(who, node) { var b = h('div', { class: 'bub ' + who }, node); chat.appendChild(b); return b; }
      function cartao(m) {
        var p = m.prop, box = h('div', { class: 'ai-prop' });
        p.changes.forEach(function (c) { box.appendChild(h('div', { class: 'adj' }, h('div', { class: 'grow' }, h('b', null, c.l), h('small', null, c.why || '')), h('span', { class: 'mono dim' }, String(c.from)), J.icon('right', 's'), h('b', { class: 'adj-n' }, String(c.to)))); });
        var feito = IA.memoria().filter(function (x) { return x.id === m.id; })[0];
        var resumo = p.changes.map(function (c) { return c.l + ' ' + c.from + '→' + c.to; }).join(', ');
        function marcar(res) { IA.registrar({ id: m.id, ts: Date.now(), resumo: resumo, res: res, antes: p.antes, depois: p.values }); J.toast('Anotado. Vou considerar nas próximas respostas.', 'ok'); J.router.render(); }
        box.appendChild(h('div', { class: 'row wrap' },
          U.copyBtn('Copiar', function () { return ['JHÔNATA SENSI · ajuste do JHÔNATA AI', ''].concat(E.sensiLines(p.values)).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Sensibilidade copiada' }),
          U.btn('Salvar como nova', { sm: true, icon: 'star', onClick: function () { X.saveSensi(p.values, 'Ajuste do JHÔNATA AI', 'JHÔNATA AI', IA.sensiAtual()); J.toast('Salva em Minhas sensibilidades', 'ok'); } })));
        box.appendChild(h('div', { class: 'row wrap ai-fb' }, h('small', null, feito ? 'Você marcou: ' + feito.res : 'Depois de testar:'),
          ['melhorou', 'igual', 'piorou'].map(function (r) { return h('button', { type: 'button', class: 'chip' + (feito && feito.res === r ? ' on' : ''), onClick: function () { marcar(r); } }, r); })));
        if (feito && feito.res === 'piorou' && feito.antes) box.appendChild(U.copyBtn('Copiar os valores de antes', function () { return E.sensiLines(feito.antes).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Valores anteriores copiados' }));
        return box;
      }
      function desenhar(m) {
        if (m.de === 'eu') return bolha('me', h('p', null, (m.img ? '[imagem] ' : '') + m.texto));
        var box = h('div', { class: 'stack tight' });
        if (m.aviso && !m.falha) box.appendChild(h('small', { class: 'ai-aviso' }, m.aviso + ' Respondi pelo modo offline.'));
        String(m.texto).split(/\n+/).forEach(function (l) { box.appendChild(h('p', null, l.replace(/\*\*/g, ''))); });
        if (m.links && m.links.length) box.appendChild(h('div', { class: 'row wrap' }, m.links.map(function (l) { return U.link('#/' + l[0], l[1]); })));
        if (m.prop) box.appendChild(cartao(m));
        return bolha('bot', box);
      }
      function rolar() { if (chat.lastChild && chat.lastChild.scrollIntoView) chat.lastChild.scrollIntoView({ block: 'nearest' }); }
      function enviar(t) {
        t = String(t || '').trim();
        if (ocupado || (!t && !imagem)) return;
        if (!t) t = 'Analise esta captura do Free Fire.';
        var img = imagem; imagem = null; J.empty(anexo); inp.value = ''; ocupado = true; send.disabled = true; J.empty(chips);
        var p = IA.perguntar(conv, t, { imagem: img, sinal: abort.signal });
        desenhar(conv.msgs[conv.msgs.length - 1]);
        var dig = bolha('bot ai-dig', h('span', { 'aria-label': 'digitando' }, h('i'), h('i'), h('i'))); rolar();
        p.then(function (m) {
          if (!vivo) return;
          dig.remove(); ocupado = false; send.disabled = false;
          if (m) { desenhar(m); rolar(); }
        });
      }
      file.addEventListener('change', function () {
        var f = file.files[0]; file.value = ''; if (!f) return;
        reduzirImagem(f).then(function (d) {
          imagem = d; J.empty(anexo);
          anexo.appendChild(h('img', { src: d, alt: 'Imagem anexada' }));
          anexo.appendChild(U.btn('Remover', { kind: 'ghost', sm: true, onClick: function () { imagem = null; J.empty(anexo); } }));
        }, function () { J.toast('Não consegui ler essa imagem', 'warn'); });
      });

      bolha('bot', h('p', null, conv.msgs.length ? 'Continuando de onde paramos.' : 'Me conta o que acontece na sua mira, ou pergunte sobre o app.'));
      conv.msgs.forEach(desenhar); chipsDe();
      if (conv.msgs.length) setTimeout(rolar, 50);
      return function () { vivo = false; abort.abort(); };
    }
  });
})();
