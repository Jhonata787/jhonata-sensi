/* VOZ — uma interface, duas implementações: ponte nativa (APK) ou Web Speech do Chrome (PWA).
   permissao() -> 'ok' | 'negado' | 'indisponivel'
   ouvir(parcial) -> {texto} | {erro: 'nada'|'rede'|'negado'|'cancelado'|'outro'}
   falar(texto) -> {ok:true} | {erro: 'sem_voz'|'outro'} (resolve ao terminar ou ao ser interrompida) */
(function () {
  'use strict';
  var J = window.JS, IA = J.ia;

  function nativa(N) {
    var esperaOuvir = null, esperaFala = null, esperaPerm = null, parcial = null, aoInterromper = null, n = 0;
    function fim(qual, v) {
      if (qual === 'ouvir' && esperaOuvir) { var a = esperaOuvir; esperaOuvir = null; a(v); }
      if (qual === 'fala' && esperaFala) { var b = esperaFala; esperaFala = null; b.res(v); }
    }
    window.__vozEvento = function (tipo, d) {
      d = d || {};
      if (tipo === 'parcial' && parcial) parcial(d.texto || '');
      else if (tipo === 'resultado') fim('ouvir', d.texto ? { texto: d.texto } : { erro: 'nada' });
      else if (tipo === 'erroOuvir') fim('ouvir', { erro: d.erro || 'outro' });
      else if (tipo === 'falou' && esperaFala && d.id === esperaFala.id) fim('fala', d.erro ? { erro: d.erro } : { ok: true });
      else if (tipo === 'permissao' && esperaPerm) { var p = esperaPerm; esperaPerm = null; p(d.status); }
      else if (tipo === 'interrompido' && aoInterromper) aoInterromper();
    };
    return {
      tipo: 'nativo', podeVivaVoz: true,
      permissao: function () { return new Promise(function (r) { esperaPerm = r; N.permissao(); }); },
      ouvir: function (cb) { parcial = cb; return new Promise(function (r) { esperaOuvir = r; N.ouvir(); }); },
      falar: function (t) { return new Promise(function (r) { var id = 'f' + (++n); esperaFala = { id: id, res: r }; N.falar(t, id); }); },
      pararFala: function () { N.pararFala(); fim('fala', { ok: true }); },
      pararEscuta: function () { N.pararEscuta(); fim('ouvir', { erro: 'cancelado' }); },
      vivaVoz: function (on) { N.vivaVoz(!!on); },
      parar: function () { this.pararEscuta(); this.pararFala(); N.encerrar(); },
      aoInterromper: function (f) { aoInterromper = f; }
    };
  }

  function web() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, syn = window.speechSynthesis;
    var rec = null, soltar = null, falaId = 0, fimFala = null;
    function vozes() {
      return new Promise(function (r) {
        var v = syn.getVoices(); if (v.length) return r(v);
        var t = setTimeout(function () { r(syn.getVoices()); }, 1200);
        syn.addEventListener('voiceschanged', function () { clearTimeout(t); r(syn.getVoices()); }, { once: true });
      });
    }
    return {
      tipo: SR && syn ? 'web' : null, podeVivaVoz: false,
      permissao: function () {
        if (!SR || !syn || !navigator.mediaDevices) return Promise.resolve('indisponivel');
        return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) { s.getTracks().forEach(function (t) { t.stop(); }); return 'ok'; },
          function (e) { return e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'negado' : 'indisponivel'; });
      },
      ouvir: function (parcial) {
        return new Promise(function (resolve) {
          var feito = false, final = '', falha = '';
          function fim(v) { if (feito) return; feito = true; rec = null; soltar = null; resolve(v); }
          try {
            rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
            rec.onresult = function (e) {
              var t = ''; final = '';
              for (var i = 0; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) final += e.results[i][0].transcript; }
              if (parcial) parcial(t);
            };
            rec.onerror = function (e) { falha = e.error === 'no-speech' ? 'nada' : e.error === 'network' ? 'rede' : e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'negado' : e.error === 'aborted' ? 'cancelado' : 'outro'; };
            rec.onend = function () { fim(final.trim() ? { texto: final.trim() } : { erro: falha || 'nada' }); };
            soltar = function () { fim({ erro: 'cancelado' }); };
            rec.start();
          } catch (e) { fim({ erro: 'outro' }); }
        });
      },
      pararEscuta: function () { var r = rec; if (soltar) soltar(); if (r) { try { r.abort(); } catch (e) { /* já parado */ } } },
      falar: function (texto) {
        var eu = ++falaId;
        return vozes().then(function (vs) {
          var pt = vs.filter(function (v) { return /^pt[-_]br/i.test(v.lang); })[0] || vs.filter(function (v) { return /^pt/i.test(v.lang); })[0];
          if (vs.length && !pt) return { erro: 'sem_voz' };
          if (eu !== falaId) return { ok: true };
          /* o Chrome corta falas longas: envia frase por frase */
          var partes = String(texto).match(/[^.!?\n]+[.!?]*/g) || [String(texto)];
          return new Promise(function (resolve) {
            var i = 0, guarda = 0;
            function fim(v) { clearTimeout(guarda); if (fimFala === fim) fimFala = null; resolve(v); }
            fimFala = fim;
            function proxima() {
              clearTimeout(guarda);
              if (eu !== falaId || i >= partes.length) return fim({ ok: true });
              var u = new SpeechSynthesisUtterance(partes[i++].trim().slice(0, 220));
              u.lang = 'pt-BR'; if (pt) u.voice = pt;
              u.onend = proxima;
              u.onerror = function (e) { fim(e.error === 'language-unavailable' || e.error === 'voice-unavailable' ? { erro: 'sem_voz' } : { ok: true }); };
              guarda = setTimeout(proxima, 3000 + u.text.length * 110);
              syn.speak(u);
            }
            syn.cancel(); proxima();
          });
        });
      },
      pararFala: function () { falaId++; if (syn) syn.cancel(); if (fimFala) fimFala({ ok: true }); },
      vivaVoz: function () {},
      parar: function () { this.pararEscuta(); this.pararFala(); },
      aoInterromper: function () {}
    };
  }

  IA.voz = function () { return IA._voz || (IA._voz = window.JSNativo ? nativa(window.JSNativo) : web()); };
})();
