/* VIP — selo, Central VIP e Gerador VIP. O nível vem do servidor; o gerador é calculado lá (KEY VIP conferida a cada pedido). */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, A = J.access, D = J.data, X = J.util, DAY = 86400000;
  var BENEFICIOS = [['crosshair', 'Gerador VIP', 'Três variações da sua sensi, ajustadas à sua capa e ao controle da mira.'], ['star', 'Selo VIP', 'Selo dourado na tela inicial.'], ['sun', 'Tema Dourado', 'Cor exclusiva em Personalizar.'], ['gauge', 'Estatísticas VIP', 'Média, mínima e máxima de cada mira no seu histórico.'], ['check', 'Tudo do Normal', 'Todas as ferramentas comuns continuam liberadas.']];
  var fmt = function (t) { return t ? new Date(t).toLocaleDateString('pt-BR') : '—'; };

  J.vipBadge = function () { return A.state.isVip() ? h('a', { class: 'vip-selo', href: '#/vip', 'aria-label': 'Conta VIP: abrir Central VIP' }, J.icon('star', 's'), 'VIP') : null; };

  J.router.add('vip', {
    title: 'Central VIP', parent: 'menu', tab: 'menu',
    render: function (page) {
      var box = h('div', { class: 'stack' }), precos = []; page.appendChild(box);
      function draw() {
        J.empty(box);
        var s = A.state.get(), vip = A.state.isVip(), left = vip && !s.permanent && s.expiresAt ? Math.max(0, Math.ceil((s.expiresAt - A.state.now()) / DAY)) : null;
        box.appendChild(h('div', { class: 'vip-hero' + (vip ? ' on' : '') }, h('span', { class: 'vip-selo' }, J.icon('star', 's'), 'VIP'), h('h2', null, vip ? 'Seu VIP está ativo' : 'Você está no plano Normal'),
          h('p', null, vip ? (s.permanent ? 'Sem data de vencimento.' : left === 0 ? 'Vence hoje.' : left === 1 ? 'Falta 1 dia.' : 'Faltam ' + left + ' dias.') : 'Ative uma KEY VIP para liberar os recursos abaixo.')));
        if (vip) {
          box.appendChild(h('div', { class: 'panel' }, U.kv([['Validade da KEY', s.permanent ? 'Permanente' : fmt(s.expiresAt)], ['Dias restantes', s.permanent ? '∞' : String(left)], ['KEY', s.keyHint ? '••••-' + s.keyHint : '—']])));
          box.appendChild(h('a', { class: 'btn block vip-btn', href: '#/vip-gerador' }, J.icon('crosshair', 's'), h('span', { class: 't' }, 'Abrir Gerador VIP')));
        }
        box.appendChild(h('div', { class: 'panel stack tight' }, h('h3', { class: 'mini' }, 'Benefícios'), BENEFICIOS.map(function (b) { return h('div', { class: 'vip-ben' }, J.icon(b[0]), h('span', null, h('b', null, b[1]), h('small', null, b[2]))); })));
        if (precos.length) box.appendChild(h('div', { class: 'panel stack tight' }, h('h3', { class: 'mini' }, 'Preços'), U.kv(precos.map(function (x) { return [(x.tier === 'vip' ? 'VIP' : 'Normal') + ' · ' + (x.days == null ? 'Permanente' : x.days + (x.days === 1 ? ' dia' : ' dias')), (x.cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })]; })), h('p', { class: 'note dim' }, 'O pagamento é combinado direto com o administrador.')));
        box.appendChild(h('div', { class: 'panel stack tight' }, h('h3', { class: 'mini' }, 'Renovação'),
          h('p', { class: 'note' }, 'Peça uma KEY VIP ao administrador e ative aqui. Os dias de VIP se somam, e os dias Normal que você já tem ficam guardados enquanto o VIP vale.'),
          U.link('#/ativar', vip ? 'Renovar com outra KEY' : 'Ativar KEY VIP', 'btn sm')));
      }
      draw();
      if (A.configured() && A.state.acct()) {
        A.refresh().then(function () { if (document.body.contains(box)) draw(); });
        A.client.prices().then(function (r) { if (r.ok && r.json && Array.isArray(r.json.items)) { precos = r.json.items; if (document.body.contains(box)) draw(); } });
      }
    }
  });

  J.router.add('vip-gerador', {
    title: 'Gerador VIP', parent: 'vip', tab: 'menu',
    render: function (page) {
      if (!A.state.isVip()) { page.appendChild(h('div', { class: 'empty' }, h('b', null, 'Exclusivo VIP'), h('p', null, 'Este gerador precisa de uma KEY VIP ativa.'), U.link('#/vip', 'Ver o VIP', 'btn sm'))); return; }
      var base = X.recs()[0];
      if (!base) return X.needSensi(page, 'O Gerador VIP parte da sua última sensibilidade, que já considera aparelho e DPI.');
      var sel = { capa: 'ok', mira: 'ok' }, out = h('div', { class: 'stack' }), btn;
      function escolha(campo, opts) {
        var box = h('div', { class: 'chips' });
        function draw() { J.empty(box); opts.forEach(function (o) { box.appendChild(h('button', { type: 'button', class: 'chip' + (sel[campo] === o[0] ? ' on' : ''), 'aria-pressed': sel[campo] === o[0] ? 'true' : 'false', onClick: function () { sel[campo] = o[0]; draw(); } }, o[1])); }); }
        draw(); return box;
      }
      function aviso(t, d) { J.empty(out); out.appendChild(h('div', { class: 'ky-msg warn', role: 'status' }, h('b', null, t), h('span', null, d))); }
      J.append(page, U.head('Exclusivo', ['Gerador ', h('em', null, 'VIP')], 'Base: ' + X.nameOf(base) + '.'));
      btn = U.btn('Gerar 3 variações', { cls: 'vip-btn', block: true, onClick: function () {
        btn.disabled = true; J.empty(out); out.appendChild(h('p', { class: 'note' }, 'Calculando no servidor…'));
        A.client.vipSensi({ base: X.vals(base.data.values), capa: sel.capa, mira: sel.mira }).then(function (r) {
          btn.disabled = false;
          if (r.code === 'not_vip') { A.refresh(); return aviso('Acesso VIP não confirmado', 'O servidor não encontrou uma KEY VIP ativa nesta conta.'); }
          if (r.code === 'offline') return aviso('Sem internet', 'O Gerador VIP precisa de conexão.');
          if (!r.ok || !r.json || !Array.isArray(r.json.variants)) return aviso('Não foi possível gerar', r.http === 404 ? 'O servidor de KEYs ainda não foi atualizado para o VIP.' : 'Tente de novo em instantes.');
          J.empty(out);
          r.json.variants.forEach(function (v) {
            var vals = X.vals(v.values), salvo = false;
            var salvar = U.btn('Salvar', { sm: true, onClick: function () { if (salvo) return; salvo = true; X.saveSensi(vals, String(v.name), 'Gerador VIP', base); salvar.disabled = true; J.toast('Salva em Minhas sensis', 'ok'); } });
            out.appendChild(h('article', { class: 'panel stack tight vip-card' }, h('b', null, String(v.name)), h('p', { class: 'note' }, String(v.why)),
              h('div', { class: 'rec-v' }, D.FIELDS.map(function (f) { return h('div', null, h('small', null, f.l), h('b', null, String(vals[f.k]))); })),
              h('div', { class: 'row wrap' }, salvar, U.copyBtn('Copiar', function () { return J.engine.sensiLines(vals).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Sensibilidade copiada' }))));
          });
          out.appendChild(h('div', { class: 'panel stack tight' }, h('h3', { class: 'mini' }, 'Como testar'), (r.json.test || []).map(function (t) { return h('p', { class: 'note' }, String(t)); })));
        });
      } });
      page.appendChild(h('div', { class: 'panel stack' }, h('h3', { class: 'mini' }, 'Sua capa'), escolha('capa', [['baixa', 'Não sobe'], ['ok', 'Está boa'], ['passa', 'Passa da cabeça']]),
        h('h3', { class: 'mini' }, 'Controle da mira'), escolha('mira', [['treme', 'Treme'], ['ok', 'Está bom'], ['lenta', 'Pesada']]), btn));
      page.appendChild(out);
    }
  });
})();
