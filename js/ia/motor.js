/* JHÔNATA AI — contexto do jogador, conversas, memória de testes e chamada ao backend.
   Os números de ajuste vêm SEMPRE do motor local (E.assist): a IA só explica. */
(function () {
  'use strict';
  var J = window.JS, E = J.engine, D = J.data, IA = J.ia, X = J.util;
  var MAX_CONV = 20, MAX_MSG = 60;

  /* ------------------------------------------------ conversas */
  function all() { var a = J.store.get('ia.conversas', []); return Array.isArray(a) ? a : []; }
  IA.conversas = all;
  IA.atual = function () {
    var id = J.store.get('ia.atual', ''), list = all();
    return list.filter(function (c) { return c.id === id; })[0] || list[0] || { id: J.uid(), titulo: 'Nova conversa', ts: Date.now(), msgs: [] };
  };
  IA.gravar = function (c) {
    c.ts = Date.now(); c.msgs = c.msgs.slice(-MAX_MSG);
    var first = c.msgs.filter(function (m) { return m.de === 'eu'; })[0];
    if (first) c.titulo = first.texto.slice(0, 40) || 'Imagem';
    var list = all().filter(function (x) { return x.id !== c.id; });
    list.unshift(c); if (list.length > MAX_CONV) list.length = MAX_CONV;
    J.store.set('ia.conversas', list); J.store.set('ia.atual', c.id);
  };
  IA.abrir = function (id) { J.store.set('ia.atual', id); };
  IA.nova = function () { var c = { id: J.uid(), titulo: 'Nova conversa', ts: Date.now(), msgs: [] }; IA.gravar(c); return c; };
  IA.apagar = function (id) { J.store.set('ia.conversas', all().filter(function (c) { return c.id !== id; })); J.store.remove('ia.atual'); };

  /* ------------------------------------------------ memória de testes (melhorou / piorou) */
  IA.memoria = function () { var a = J.store.get('ia.mem', []); return Array.isArray(a) ? a : []; };
  IA.registrar = function (rec) {
    var list = IA.memoria().filter(function (x) { return x.id !== rec.id; });
    list.unshift(rec); J.store.set('ia.mem', list.slice(0, 40));
  };

  /* ------------------------------------------------ o que o app sabe do jogador (nada é inventado) */
  IA.sensiAtual = function () { return X.recs()[0] || null; };
  IA.contexto = function () {
    var st = E.lastState(), pc = J.playerCfg.get(), dpi = J.dpiCfg.get(), rec = IA.sensiAtual(), o = [];
    var prof = J.store.get('profile9', {}) || {};
    if (prof.name) o.push('Nome: ' + String(prof.name).slice(0, 24));
    o.push('Aparelho: ' + (st ? st.name + ', ' + st.hz + ' Hz' + (st.ram ? ', ' + st.ram + ' GB de RAM' : '') + (st.inch ? ', tela ' + st.inch + ' pol.' : '') : 'não informado'));
    o.push('Tela: ' + Math.round(screen.width * (window.devicePixelRatio || 1)) + 'x' + Math.round(screen.height * (window.devicePixelRatio || 1)) + ' px (lida pelo navegador)');
    o.push('DPI: ' + (dpi || 'não informado'));
    o.push('Dedos: ' + (pc.fingers || 'não informado'));
    if (pc.tags.length) o.push('Estilo: ' + pc.tags.map(function (t) { return D.PLAYSTYLES[t].label; }).join(', '));
    o.push('Sensibilidade atual (0–200): ' + (rec ? D.FIELDS.map(function (f) { return f.l + ' ' + rec.data.values[f.k]; }).join(', ') : 'nenhuma gerada ainda'));
    var mem = IA.memoria().filter(function (m) { return m.res; }).slice(0, 4);
    if (mem.length) o.push('Testes anteriores: ' + mem.map(function (m) { return m.resumo + ' => ' + m.res; }).join(' | '));
    var lab = ((J.store.get('lab', {}) || {}).items || []).slice(0, 3);
    if (lab.length) o.push('Experimentos no LAB: ' + lab.map(function (i) { return (i.name || 'sem nome') + (i.rating ? ' (nota ' + i.rating + ')' : ''); }).join(', '));
    return o.join('\n').slice(0, 1500);
  };

  /* ------------------------------------------------ diagnóstico local */
  IA.diagnostico = function (texto) {
    var rec = IA.sensiAtual();
    var r = E.assist(texto, { values: rec ? X.vals(rec.data.values) : null });
    r.base = rec;
    return r;
  };
  function proposta(r) {
    if (!r.changes || !r.changes.length) return null;
    return { values: r.values, changes: r.changes.map(function (c) { return { k: c.k, l: c.l, from: c.from, to: c.to, why: c.why }; }), antes: r.base ? X.vals(r.base.data.values) : null };
  }

  function erro(code) {
    var M = {
      offline: 'Sem internet agora.', timeout: 'O servidor demorou demais.', limite: 'Muitas perguntas seguidas. Espere um minuto.',
      dia: 'Este aparelho chegou ao limite de perguntas de hoje.', cota: 'O limite gratuito de IA de hoje acabou. Volta amanhã (21h de Brasília).',
      indisponivel: 'O JHÔNATA AI online não respondeu.'
    };
    return M[code] || M.indisponivel;
  }
  IA.erro = erro;

  function postar(corpo, sinal) {
    var ctl = new AbortController(), estourou = false;
    var t = setTimeout(function () { estourou = true; ctl.abort(); }, IA.TIMEOUT);
    if (sinal) sinal.addEventListener('abort', function () { ctl.abort(); });
    var headers = { 'Content-Type': 'application/json', 'X-Install-Id': J.access.installId() };
    return fetch(IA.ENDPOINT + '/chat', { method: 'POST', headers: headers, body: JSON.stringify(corpo), signal: ctl.signal, cache: 'no-store', credentials: 'omit' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && typeof j.texto === 'string' && j.texto) return { ok: true, texto: j.texto };
          return { ok: false, code: j.code || (r.status === 429 ? 'limite' : 'indisponivel') };
        });
      }, function () { return { ok: false, code: estourou ? 'timeout' : navigator.onLine === false ? 'offline' : 'indisponivel' }; })
      .then(function (x) { clearTimeout(t); return x; });
  }

  /* pergunta: grava na conversa e devolve a mensagem da IA. Sem servidor, responde pelo motor local. */
  IA.perguntar = function (conv, texto, o) {
    o = o || {};
    texto = String(texto || '').trim().slice(0, 500);
    conv.msgs.push({ de: 'eu', texto: texto, img: !!o.imagem, ts: Date.now() });
    IA.gravar(conv);
    var diag = IA.diagnostico(texto), prop = proposta(diag);
    var hist = conv.msgs.slice(-9).filter(function (m) { return !m.falha; }).map(function (m) { return { de: m.de, texto: m.texto.slice(0, 600) }; });
    var corpo = { mensagens: hist, contexto: IA.contexto(), voz: !!o.voz };
    if (prop) corpo.proposta = prop.changes.map(function (c) { return c.l + ' de ' + c.from + ' para ' + c.to + (c.why ? ' (' + c.why + ')' : ''); }).join('; ');
    if (o.imagem) corpo.imagem = o.imagem;
    var req = navigator.onLine === false ? Promise.resolve({ ok: false, code: 'offline' }) : postar(corpo, o.sinal);
    return req.then(function (x) {
      var msg = { id: J.uid(), de: 'ia', ts: Date.now() };
      if (x.ok) { msg.texto = x.texto; if (prop) msg.prop = prop; }
      else {
        msg.local = true; msg.aviso = erro(x.code);
        if (o.imagem) { msg.texto = 'Não consegui analisar a imagem: ' + erro(x.code); msg.falha = true; }
        else { msg.texto = diag.text; msg.links = diag.links; if (prop) msg.prop = prop; }
      }
      if (o.sinal && o.sinal.aborted) return null;
      conv.msgs.push(msg); IA.gravar(conv);
      return msg;
    });
  };
})();
