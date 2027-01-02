/* ACESSO · telas "Ative seu acesso" e "Minha KEY" + rotinas de segundo plano (consulta ao abrir, progresso na conta).
   Nada aqui valida KEY: tudo que aparece vem do servidor (js/access/client.js). */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, A = J.access, M = A.messages;
  var DAY = 86400000;
  var fmtD = function (t) { return t ? new Date(t).toLocaleDateString('pt-BR') : '—'; };
  var fmtDT = function (t) { return t ? new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'; };
  var EVT = { activated: 'KEY ativada', renewed: 'Dias somados', assigned: 'KEY concedida', duration_changed: 'Duração alterada', revoked: 'KEY revogada', unrevoked: 'KEY reativada', expired: 'Expirou' };

  function msgBox(code, extra) { var m = M.get(code); return h('div', { class: 'ky-msg ' + m.tone, role: 'status' }, h('b', null, m.title), h('span', null, extra || m.text)); }
  function recoverySheet(rec, id, done) {
    var body = h('div', { class: 'stack tight' },
      h('p', { class: 'note' }, 'Este código recupera sua conta e seu progresso se você reinstalar o app ou trocar de celular. Ele só é mostrado aqui. Guarde em local seguro e não compartilhe.'),
      h('div', { class: 'ky-code' }, h('small', null, 'ID da conta'), h('b', null, id), U.copyBtn('Copiar ID', id, { sm: true })),
      h('div', { class: 'ky-code' }, h('small', null, 'Código de recuperação'), h('b', null, rec), U.copyBtn('Copiar código', rec, { sm: true })));
    J.sheet({ title: 'Guarde seu código de recuperação', body: body, actions: [{ label: 'Já guardei', kind: 'primary', onClick: function () { var a = A.state.acct(); if (a) { delete a.rec; A.state.setAcct(a); } if (done) done(); } }, { label: 'Ver depois', onClick: function () { if (done) done(); } }] });
  }
  function recoverFlow(after) {
    var id = h('input', { class: 'inp', placeholder: 'JS-XXXXX-XXXXX', autocapitalize: 'characters', spellcheck: 'false', autocomplete: 'off' }), rc = h('input', { class: 'inp', placeholder: 'XXXXXX-XXXXXX-XXXXXX-XXXXXX', autocapitalize: 'characters', spellcheck: 'false', autocomplete: 'off' }), out = h('div');
    var go = U.btn('Recuperar', { onClick: function () {
      go.disabled = true; J.empty(out); out.appendChild(msgBox('checking'));
      A.client.recover(id.value, rc.value).then(function (r) {
        go.disabled = false; J.empty(out);
        if (!r.ok) return out.appendChild(r.code === 'bad_recovery' ? h('div', { class: 'ky-msg bad' }, h('b', null, 'Não foi possível recuperar'), h('span', null, r.message)) : msgBox(r.code));
        return A.sync.pull('merge').then(function (p) { J.closeLayer(); J.toast(p.ok ? 'Conta e progresso recuperados' : 'Conta recuperada', 'ok'); if (after) after(); });
      });
    } });
    J.sheet({ title: 'Recuperar conta', body: h('div', { class: 'stack tight' }, h('p', { class: 'note' }, 'Digite o ID da conta e o código de recuperação que você guardou. O progresso salvo na conta volta junto, sem apagar o que já está neste aparelho.'), id, rc, out, go) });
  }
  function serverForm() {
    var inp = h('input', { class: 'inp', placeholder: 'https://seu-servidor.com/api/app', value: A.state.cfg().endpoint || A.DEFAULT_ENDPOINT || '', autocapitalize: 'none', spellcheck: 'false' }), out = h('div');
    return h('div', { class: 'stack tight' }, h('p', { class: 'note' }, 'Endereço do servidor de KEYs (JHÔNATA SENSI — KEY MANAGER). Fica salvo só neste aparelho.'), inp,
      h('div', { class: 'row gap' },
        U.btn('Salvar', { sm: true, onClick: function () { A.state.setEndpoint(inp.value); J.toast(A.configured() ? 'Servidor salvo' : 'Endereço inválido: use https://', A.configured() ? 'ok' : 'warn'); J.router.render(); } }),
        U.btn('Testar conexão', { sm: true, kind: 'ghost', onClick: function () {
          J.empty(out); var base = A.endpoint(); if (!base) return out.appendChild(msgBox('not_configured'));
          fetch(base.replace(/\/app$/, '') + '/health', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { out.appendChild(j && j.ok ? h('div', { class: 'ky-msg ok' }, h('b', null, 'Servidor respondeu'), h('span', null, 'Conexão OK.')) : msgBox('error')); }, function () { out.appendChild(msgBox('offline')); });
        } })), out);
  }

  /* =========================================================== ATIVAR */
  J.router.add('ativar', {
    title: 'Ativar acesso', parent: 'menu', tab: 'menu',
    render: function (page, ctx) {
      var next = ctx.query.next || 'menu';
      page.appendChild(h('div', { class: 'ky-hero' }, h('img', { src: 'images/logo.png', alt: '', width: 72, height: 72 }), h('h2', { class: 'h-page' }, 'Ative seu acesso'), h('p', { class: 'lead' }, 'Digite a KEY que você recebeu. A conferência é feita no servidor.')));
      var blk = J.store.get('access.block', ''); if (blk) page.appendChild(msgBox(blk));
      var inp = h('input', { class: 'inp ky-inp', placeholder: 'JSEN-XXXX-XXXX-XXXX-XXXX', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'KEY' }), ind = h('div', { class: 'ky-ind idle' }, h('i'), h('span', null, 'Aguardando a KEY')), out = h('div');
      function setInd(k, t) { ind.className = 'ky-ind ' + k; ind.lastChild.textContent = t; }
      var btn;
      function finish(r) {
        btn.disabled = false; J.empty(out);
        out.appendChild(msgBox(r.code));
        if (r.ok) {
          setInd('ok', 'KEY confirmada pelo servidor'); J.vibe && J.vibe(20); if (A.configured()) A.sync.push(true);
          var a = A.state.acct(), go = function () { J.router.go(next === 'ativar' ? 'menu' : (A.state.effective() === 'valid' ? 'minha-key' : next)); };
          if (a && a.rec) recoverySheet(a.rec, a.id, go); else setTimeout(go, 900);
        } else setInd(r.code === 'offline' || r.code === 'not_configured' ? 'warn' : 'bad', M.get(r.code).title);
      }
      btn = U.btn('ATIVAR KEY', { cls: 'cta', block: true, onClick: function () {
        var key = inp.value.trim(); if (!key) { setInd('bad', 'Digite a KEY'); return inp.focus(); }
        if (!A.configured()) { setInd('warn', 'Servidor não configurado'); J.empty(out); out.appendChild(msgBox('not_configured')); return; }
        btn.disabled = true; setInd('wait', 'Consultando o servidor…'); J.empty(out);
        var prep = A.state.acct() ? Promise.resolve({ ok: true }) : A.client.register('');
        prep.then(function (reg) { if (!reg.ok) return reg; return A.client.activate(key); }).then(finish);
      } });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') btn.click(); });
      page.appendChild(h('div', { class: 'panel stack' }, inp, ind, btn, out));
      page.appendChild(h('div', { class: 'row gap mt2' }, U.btn('Já tenho conta · recuperar', { kind: 'ghost', sm: true, onClick: function () { recoverFlow(function () { J.router.go(A.state.effective() === 'valid' ? next : 'minha-key'); }); } }), A.state.acct() ? U.link('#/minha-key', 'Minha KEY') : null));
      page.appendChild(h('div', { class: 'mt2' }, U.fold('Servidor de KEYs', serverForm(), !A.configured())));
      /* quem já tem acesso fica na tela para ativar outra KEY (renovar ou virar VIP) */
      var tinha = A.state.effective() === 'valid';
      if (A.configured() && A.state.acct()) A.refresh().then(function (r) { if (r.ok && !tinha && A.state.effective() === 'valid' && J.router.parse().path === 'ativar') J.router.go('minha-key', true); else if (r.code === 'account_lost') out.appendChild(msgBox('account_lost')); });
    }
  });

  /* =========================================================== MINHA KEY */
  J.router.add('minha-key', {
    title: 'Minha KEY', parent: 'conta', tab: 'menu',
    render: function (page) {
      var box = h('div', { class: 'stack' }); page.appendChild(box);
      function draw(note) {
        J.empty(box);
        var s = A.state.get(), eff = A.state.effective(), acct = A.state.acct(), left = s.permanent ? null : (s.expiresAt ? Math.max(0, Math.ceil((s.expiresAt - A.state.now()) / DAY)) : null);
        var head = { valid: s.permanent ? 'ACESSO PERMANENTE' : 'SEU ACESSO ESTÁ ATIVO', expired: 'SUA KEY EXPIROU', revoked: 'SUA KEY FOI REVOGADA', inactive: 'SEM KEY ATIVA' }[eff];
        var tone = eff === 'valid' ? 'ok' : eff === 'inactive' ? 'dim' : 'bad';
        box.appendChild(h('div', { class: 'ky-status ' + tone }, h('small', null, 'Minha KEY'), h('h2', null, head),
          eff === 'valid' && !s.permanent ? h('p', null, s.plan ? 'Plano: ' + s.plan + (s.plan === 1 ? ' dia' : ' dias') : '') : null,
          eff === 'valid' && !s.permanent ? h('p', { class: 'ky-left' }, left === 0 ? 'Sua KEY expira hoje.' : (left === 1 ? 'Falta 1 dia' : 'Faltam ' + left + ' dias') + ' para sua KEY expirar.') : null,
          eff === 'expired' ? h('p', null, 'Ative uma nova KEY para continuar.') : null));
        var rows = [['Nível', eff === 'valid' ? (s.tier === 'vip' ? 'VIP' : 'Normal') : '—'], ['Status', { valid: 'Ativa', expired: 'Expirada', revoked: 'Revogada', inactive: 'Sem KEY' }[eff]], ['Tipo de KEY', s.keyHint ? (s.permanent ? 'Permanente' : (s.plan || '?') + ' dias') : '—'], ['KEY', s.keyHint ? '••••-••••-••••-••••-' + s.keyHint : '—'], ['Ativada em', fmtD(s.activatedAt)], ['Expira em', s.permanent ? 'Nunca' : fmtD(s.expiresAt)], ['Dias restantes', s.permanent ? '—' : eff === 'valid' ? String(left) : eff === 'inactive' ? '—' : '0'], ['ID da conta', acct ? acct.id : '—']];
        box.appendChild(h('div', { class: 'panel stack tight' }, U.kv(rows), U.link('#/vip', 'Central VIP', A.state.isVip() ? 'btn sm vip-btn' : 'ghost sm')));
        var info = note || (A.configured() ? (s.checkedAt ? 'Última consulta ao servidor: ' + fmtDT(s.checkedAt) : 'Ainda não consultado.') : 'Servidor de KEYs não configurado.');
        box.appendChild(h('p', { class: 'note dim' }, info));
        box.appendChild(h('div', { class: 'row gap' }, U.btn('Atualizar do servidor', { icon: 'refresh', onClick: function (e) { var b = e.currentTarget; b.disabled = true; A.refresh().then(function (r) { draw(r.ok ? null : M.get(r.code).title + ' — ' + M.get(r.code).text + ' Mostrando o último status conhecido.'); if (r.ok) J.toast('Atualizado', 'ok'); else J.toast(M.get(r.code).title, 'warn'); }); } }), U.link('#/ativar', 'Ativar outra KEY', 'ghost')));
        if (s.history.length) box.appendChild(h('div', { class: 'panel' }, h('h3', { class: 'mini' }, 'Histórico de renovações'), h('div', { class: 'stack tight' }, s.history.map(function (e) { return h('div', { class: 'ky-hrow' }, h('b', null, EVT[e.type] || e.type), h('span', null, e.days ? '+' + e.days + ' dias' : ''), h('small', null, fmtDT(e.ts))); }))));
        if (acct) {
          var conta = h('div', { class: 'stack tight' }, h('p', { class: 'note' }, 'Seu progresso (sensibilidades, perfis, HUD, Sensi Lab, preferências) pode ficar salvo na conta para reinstalar ou trocar de aparelho.'),
            acct.rec ? h('div', { class: 'ky-code' }, h('small', null, 'Código de recuperação (guarde e depois toque em "Já guardei")'), h('b', null, acct.rec), h('div', { class: 'row gap' }, U.copyBtn('Copiar', acct.rec, { sm: true }), U.btn('Já guardei', { sm: true, kind: 'ghost', onClick: function () { delete acct.rec; A.state.setAcct(acct); draw(); } }))) : null,
            h('div', { class: 'row gap' },
              U.btn('Salvar progresso agora', { sm: true, onClick: function () { A.sync.push(true).then(function (r) { J.toast(r.ok ? 'Progresso salvo na conta' : (r.code === 'too_big' ? 'Dados grandes demais para a conta' : M.get(r.code).title), r.ok ? 'ok' : 'warn'); draw(); }); } }),
              U.btn('Restaurar da conta', { sm: true, kind: 'ghost', onClick: function () { J.confirm('Restaurar da conta?', 'Os dados salvos na conta serão mesclados com os deste aparelho. Nada que você já tem é apagado.', 'Restaurar').then(function (ok) { if (ok) A.sync.pull('merge').then(function (r) { J.toast(r.ok ? 'Progresso restaurado' : (r.code === 'no_data' ? 'Nada salvo na conta ainda' : M.get(r.code).title), r.ok ? 'ok' : 'warn'); }); }); } })),
            h('div', { class: 'row gap' }, U.btn('Novo código de recuperação', { sm: true, kind: 'ghost', onClick: function () { J.confirm('Gerar novo código?', 'O código antigo deixa de funcionar.', 'Gerar').then(function (ok) { if (ok) A.client.rotateRecovery().then(function (r) { if (r.ok) draw(); else J.toast(M.get(r.code).title, 'warn'); }); }); } }), U.btn('Recuperar outra conta', { sm: true, kind: 'ghost', onClick: function () { recoverFlow(function () { draw(); }); } })),
            J.store.get('access.sync', {}).at ? h('p', { class: 'note dim' }, 'Último salvamento na conta: ' + fmtDT(J.store.get('access.sync', {}).at)) : null);
          box.appendChild(U.fold('Conta e progresso', conta, !!acct.rec));
        } else box.appendChild(h('div', { class: 'row gap' }, U.btn('Recuperar conta', { kind: 'ghost', sm: true, onClick: function () { recoverFlow(function () { draw(); }); } })));
        box.appendChild(U.fold('Servidor de KEYs', serverForm(), !A.configured()));
      }
      draw();
      if (A.configured() && A.state.acct()) A.refresh().then(function () { if (document.body.contains(box)) draw(); });
    }
  });

  /* =========================================================== MEU PERFIL (conta) */
  J.router.add('conta-perfil', {
    title: 'Meu perfil', parent: 'mais', tab: 'menu',
    render: function (page) {
      var box = h('div', { class: 'stack' }); page.appendChild(box);
      function draw() {
        J.empty(box);
        var s = A.state.get(), eff = A.state.effective(), acct = A.state.acct(), P = A.profile.get(), st = A.stats.collect(), dv = s.devices || { used: 0, max: 1 };
        var left = s.permanent ? null : (s.expiresAt ? Math.max(0, Math.ceil((s.expiresAt - A.state.now()) / DAY)) : null), tone = eff === 'valid' ? 'ok' : eff === 'inactive' ? 'dim' : 'bad';
        var avatar = P.avatar ? h('img', { class: 'pf-ava', src: P.avatar, alt: '' }) : h('div', { class: 'pf-ava', 'aria-hidden': 'true' }, ((P.name || (acct && acct.nick) || 'J').trim()[0] || 'J').toUpperCase());
        box.appendChild(h('div', { class: 'pf-hero' }, avatar, h('h2', null, P.name || 'Jogador'), h('small', { class: 'mono' }, (acct && acct.id) || s.accountId || ''), h('span', { class: 'ky-tag ' + tone }, { valid: s.permanent ? 'Acesso permanente' : 'KEY ativa', expired: 'KEY expirada', revoked: 'KEY revogada', inactive: 'Sem KEY' }[eff])));
        var pct = s.permanent ? 100 : (s.plan && left != null ? Math.max(3, Math.min(100, left / s.plan * 100)) : 0);
        box.appendChild(h('div', { class: 'panel stack tight' }, h('h3', { class: 'mini' }, 'Minha KEY'),
          U.kv([['Tipo de plano', s.permanent ? 'Permanente' : (s.plan ? s.plan + (s.plan === 1 ? ' dia' : ' dias') : '—')], ['Data de ativação', fmtD(s.activatedAt)], ['Data de vencimento', s.permanent ? 'Sem vencimento' : fmtD(s.expiresAt)], ['Dias restantes', s.permanent ? '∞' : (left == null ? '—' : String(left))]]),
          s.permanent ? null : h('div', { class: 'pf-bar' }, h('i', { style: 'width:' + pct + '%' }))));
        var slots = []; for (var i = 0; i < Math.min(dv.max, 20); i++) slots.push(h('i', { class: i < dv.used ? 'u' : '' }));
        box.appendChild(h('div', { class: 'panel stack tight' }, h('h3', { class: 'mini' }, 'Dispositivos'), h('div', { class: 'pf-slots' }, slots), U.kv([['Permitidos', String(dv.max)], ['Em uso', String(dv.used)]]), h('p', { class: 'note dim' }, 'O limite é definido pela sua KEY. Para liberar uma vaga, peça ao administrador.')));
        var max = Math.max.apply(null, st.activity.map(function (x) { return x.n; }).concat([1])), last14 = st.activity.slice(0, 14).reverse();
        box.appendChild(h('div', { class: 'panel stack tight' }, h('h3', { class: 'mini' }, 'MINHAS ESTATÍSTICAS'),
          h('div', { class: 'stat-grid' }, [['Sensibilidades salvas', st.saved], ['Gerações realizadas', st.generations], ['Perfis e itens salvos', st.profiles], ['Favoritas', st.favorites]].map(function (r) { return h('div', { class: 'stat' }, h('b', { class: 'mono' }, String(r[1])), h('small', null, r[0])); })),
          U.kv([['No app desde', st.joinedAt ? fmtD(st.joinedAt) : '—']]),
          last14.length ? h('div', null, h('small', { class: 'note dim' }, 'Atividade dos últimos dias'), h('div', { class: 'pf-mini' }, last14.map(function (x) { return h('i', { title: x.day + ': ' + x.n, style: 'height:' + Math.max(8, x.n / max * 100) + '%' }); }))) : h('p', { class: 'note dim' }, 'Ainda sem atividade registrada.'),
          h('p', { class: 'note dim' }, 'Contagens reais dos registros deste aparelho. O app não lê partidas do Free Fire.')));
        box.appendChild(h('div', { class: 'row gap wrap' }, U.link('#/minha-key', 'Minha KEY'), U.link('#/perfil', 'Dados do jogador'), U.btn('Atualizar do servidor', { sm: true, kind: 'ghost', icon: 'refresh', onClick: function (e) { var b = e.currentTarget; b.disabled = true; A.refresh().then(function () { b.disabled = false; A.stats.push(true); draw(); }); } })));
      }
      draw();
      if (A.configured() && A.state.acct()) A.refresh().then(function () { A.stats.push(false); if (document.body.contains(box)) draw(); });
    }
  });

  /* =========================================================== ATUALIZAR APP */
  J.router.add('atualizar', {
    title: 'Atualizar app', parent: 'mais', tab: 'menu',
    render: function (page) {
      var out = h('div', { class: 'stack' }), ver = h('span', null, '…'), btn;
      J.sw.version().then(function (v) { ver.textContent = v ? 'cache ' + v : 'modo offline ainda não ativo'; });
      page.appendChild(h('div', { class: 'ky-hero' }, h('h2', { class: 'h-page' }, 'Atualizar aplicativo'), h('p', { class: 'lead' }, 'O app se atualiza sozinho ao abrir. Aqui você confere e força a atualização se quiser.')));
      page.appendChild(h('div', { class: 'panel' }, U.kv([['Versão do app', J.VERSION], ['Arquivos instalados', ver]])));
      function show(kind, title, text) { J.empty(out); out.appendChild(h('div', { class: 'ky-msg ' + kind }, h('b', null, title), h('span', null, text))); }
      function waiting() { return !!(J.sw.waiting || (J.sw.reg && J.sw.reg.waiting)); }
      btn = U.btn('Verificar atualização', { cls: 'cta', block: true, icon: 'refresh', onClick: function () {
        if (!navigator.onLine) return show('warn', 'Sem internet', 'Conecte-se para verificar.');
        btn.disabled = true; show('dim', 'Verificando…', 'Consultando a versão mais recente.');
        J.sw.check().then(function (has) { btn.disabled = false; if (has || waiting()) { show('ok', 'Atualização encontrada', 'Instalando e reiniciando o app…'); J.sw.apply(); } else show('ok', 'Você está na versão mais recente', 'Versão ' + J.VERSION + '. Nada para instalar.'); });
      } });
      page.appendChild(h('div', { class: 'panel stack' }, btn, out));
      if (waiting()) show('ok', 'Atualização pronta', 'Toque em Verificar atualização para instalar agora.');
    }
  });

  /* =========================================================== segundo plano */
  var last = 0;
  function check(force) {
    if (!A.configured() || !A.state.acct()) return;
    if (!force && Date.now() - last < 60000) return; last = Date.now();
    var era = A.state.isVip();
    A.refresh().then(function (r) {
      if (r.ok) { A.sync.push(false); A.stats.push(false); }
      var p = J.router.parse().path; if (!A.guard.allowsRoute(p) || (p === 'menu' && era !== A.state.isVip())) J.router.render();
    });
  }
  J.bus.on('ready', function () { check(true); });
  J.bus.on('access:changed', function () { J.settings.apply(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(false); else if (A.configured() && A.state.acct()) A.sync.push(false); });
  setInterval(function () { if (A.configured() && A.state.acct() && !A.guard.allowsRoute(J.router.parse().path)) J.router.render(); }, 60000);
})();
