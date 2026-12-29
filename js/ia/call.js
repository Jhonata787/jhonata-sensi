/* CHAMADA DE VOZ — ciclo: ouvir → pensando → falar → ouvir. O microfone fica desligado enquanto a IA fala. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, IA = J.ia;

  J.router.add('chamada', {
    title: 'Chamada', parent: 'assistente', tab: 'menu',
    render: function (page) {
      var voz = IA.voz(), conv = IA.atual(), vivo = true, mudo = false, viva = true, turno = 0, silencios = 0, t0 = 0, relogio = 0, fase = '';
      var abort = new AbortController();
      document.body.classList.add('immersive');
      var estado = h('p', { class: 'call-estado', 'aria-live': 'polite' }, 'Conectando…');
      var tempo = h('p', { class: 'call-tempo mono' }, '00:00');
      var legendas = h('div', { class: 'call-leg', 'aria-live': 'polite' });
      var avatar = h('div', { class: 'call-av', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('img', { src: 'images/logo.png', alt: '', width: 112, height: 112 }));
      var interromper = h('button', { type: 'button', class: 'ghost call-int hide', onClick: function () { voz.pararFala(); } }, 'Interromper');
      function botao(icone, rotulo, cls, fn) { return h('button', { type: 'button', class: 'call-b ' + cls, onClick: fn }, J.icon(icone), h('span', null, rotulo)); }
      var bMudo = botao('close', 'Mutar', 'mudo', function () {
        mudo = !mudo; bMudo.classList.toggle('on', mudo); bMudo.lastChild.textContent = mudo ? 'Ativar mic' : 'Mutar';
        if (mudo) { if (fase === 'ouvindo') { turno++; voz.pararEscuta(); set('mudo', 'Microfone desligado'); } }
        else if (fase === 'mudo') escutar();
      });
      var bViva = botao('up', 'Viva-voz', 'viva', function () { viva = !viva; voz.vivaVoz(viva); bViva.classList.toggle('on', viva); });
      if (voz.podeVivaVoz) bViva.classList.add('on'); else { bViva.disabled = true; bViva.title = 'Disponível no APK; no navegador o Android escolhe a saída de som.'; }
      var bDesl = botao('phone', 'Desligar', 'desl', function () { encerrar(); J.router.go('assistente'); });
      var bVoltar = h('button', { type: 'button', class: 'ghost sm call-tocar hide', onClick: function () { silencios = 0; bVoltar.classList.add('hide'); escutar(); } }, 'Tocar para falar');

      page.appendChild(h('section', { class: 'call' },
        h('h2', null, 'JHÔNATA AI'), tempo, avatar, estado, legendas,
        h('div', { class: 'call-extra' }, interromper, bVoltar),
        h('div', { class: 'call-bar' }, bMudo, bDesl, bViva)));

      function set(f, txt) { fase = f; estado.textContent = txt; page.firstChild.setAttribute('data-fase', f); interromper.classList.toggle('hide', f !== 'falando'); }
      function legenda(quem, texto, el) {
        if (!el) { el = h('p', { class: 'leg ' + quem }, h('b', null, quem === 'eu' ? 'Você: ' : 'IA: '), h('span')); legendas.appendChild(el); }
        el.lastChild.textContent = texto; legendas.scrollTop = legendas.scrollHeight; return el;
      }
      function parou(msg) { set('parado', msg); bVoltar.classList.remove('hide'); }
      function falar(texto, depois) {
        turno++; var meu = turno;
        voz.pararEscuta(); set('falando', 'Falando…');
        voz.falar(texto).then(function (r) {
          if (!vivo || meu !== turno) return;
          if (r.erro === 'sem_voz') { J.toast('Voz em português não instalada. Instale em Ajustes do Android → Saída de texto em voz.', 'warn', 6000); set('falando', 'Sem voz pt-BR: leia a legenda'); setTimeout(function () { if (vivo && meu === turno) depois(); }, 2500); return; }
          setTimeout(function () { if (vivo && meu === turno) depois(); }, 250);
        });
      }
      function escutar() {
        if (!vivo) return;
        if (mudo) return set('mudo', 'Microfone desligado');
        turno++; var meu = turno, leg = null;
        bVoltar.classList.add('hide'); set('ouvindo', 'Ouvindo…');
        voz.ouvir(function (p) { if (vivo && meu === turno && p) leg = legenda('eu', p, leg); }).then(function (r) {
          if (!vivo || meu !== turno) return;
          if (r.texto) { silencios = 0; legenda('eu', r.texto, leg); return pensar(r.texto, meu); }
          if (leg) leg.remove();
          if (r.erro === 'negado') return semMic('negado');
          if (r.erro === 'rede') return parou('Sem internet para reconhecer a voz');
          if (r.erro === 'cancelado') return;
          if (++silencios >= 3) return parou('Não entendi. Toque para tentar de novo');
          set('ouvindo', 'Não entendi, pode repetir?'); setTimeout(function () { if (vivo && meu === turno) escutar(); }, 500);
        });
      }
      function pensar(texto, meu) {
        set('pensando', 'Pensando…');
        IA.perguntar(conv, texto, { voz: true, sinal: abort.signal }).then(function (m) {
          if (!vivo || !m || meu !== turno) return;
          var dito = (m.aviso ? m.aviso + ' ' : '') + String(m.texto).replace(/\*\*/g, '');
          legenda('ia', dito); falar(dito, escutar);
        });
      }
      function semMic(st) {
        set('parado', st === 'negado' ? 'Microfone negado' : 'Este aparelho não tem reconhecimento de voz aqui');
        legendas.appendChild(h('p', { class: 'leg ia' }, (st === 'negado' ? 'Libere o microfone nas permissões do app para usar a chamada. ' : 'Use o Chrome atualizado ou o APK. ') + 'O chat por texto continua funcionando.'));
        legendas.appendChild(h('a', { class: 'btn sm', href: '#/assistente' }, 'Ir para o chat'));
      }
      function encerrar() {
        if (!vivo) return; vivo = false; turno++; abort.abort(); clearInterval(relogio); voz.parar();
        document.removeEventListener('visibilitychange', oculto);
      }
      /* ligação recebida ou app em segundo plano: encerra mic e voz */
      function oculto() { if (document.hidden) { encerrar(); J.router.go('assistente'); } }
      document.addEventListener('visibilitychange', oculto);
      voz.aoInterromper(function () { if (vivo) { encerrar(); J.router.go('assistente'); } });

      voz.permissao().then(function (p) {
        if (!vivo) return;
        if (p !== 'ok') return semMic(p);
        t0 = Date.now();
        relogio = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000); tempo.textContent = ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); }, 500);
        voz.vivaVoz(viva);
        var ola = 'Oi! Aqui é o JHÔNATA AI. Como posso ajudar?';
        legenda('ia', ola); falar(ola, escutar);
      });
      return function () { encerrar(); document.body.classList.remove('immersive'); };
    }
  });
})();
