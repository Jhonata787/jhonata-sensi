/* ÁREAS 11.0 — Biblioteca, Meus aparelhos, Painel de estatísticas e Conquistas. Tudo com dados reais deste aparelho. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data, X = J.util;
  function vazio(t, d) { return h('div', { class: 'empty' }, h('b', null, t), h('p', null, d)); }
  function item(href, icone, t, d) { return h('a', { class: 'item', href: href }, h('span', { class: 'ii' }, J.icon(icone)), h('span', null, h('b', null, t), h('small', null, d)), J.icon('chevron', 's')); }

  /* ---------------- números reais ---------------- */
  function numeros() {
    var saved = J.saved.all(), sensi = saved.filter(function (x) { return x.type === 'sensi'; });
    var lab = ((J.store.get('lab', {}) || {}).items || []), train = (J.store.get('train9', {}) || {}).done || {}, evo = J.evo.all();
    var testes = lab.length + J.store.get('ia.mem', []).length + Object.keys(evo).reduce(function (n, k) { return n + evo[k].length; }, 0);
    Object.keys(train).forEach(function (k) { testes += train[k].length; });
    return { geradas: J.stats.all().gen || 0, salvas: sensi.length, favoritas: sensi.filter(function (x) { return x.fav; }).length, testes: testes,
      huds: Object.keys((J.store.get('hud9', {}) || {}).layouts || {}).length, aparelhos: J.store.get('meus.disp', []).length,
      conversas: J.store.get('ia.conversas', []).filter(function (c) { return c.msgs.length; }).length, itens: saved.length };
  }
  J.numeros = numeros;

  /* ---------------- BIBLIOTECA ---------------- */
  J.router.add('biblioteca', {
    title: 'Biblioteca', parent: 'menu', tab: 'mais',
    render: function (page) {
      J.append(page, U.head('Seu acervo', ['Minha ', h('em', null, 'biblioteca')], 'Sensibilidades, HUDs, experimentos e recomendações em um só lugar.'));
      var filtro = 'todos';
      var busca = h('input', { class: 'in', type: 'search', placeholder: 'Pesquisar', 'aria-label': 'Pesquisar na biblioteca' });
      var chips = h('div', { class: 'chips mt1' }), lista = h('div', { class: 'stack mt2' });
      page.appendChild(h('div', { class: 'search mt2' }, J.icon('search'), busca)); page.appendChild(chips); page.appendChild(lista);
      function dados() {
        var out = J.saved.all().map(function (r) {
          var cat = r.type === 'sensi' ? (/JH[ÔO]NATA AI/i.test((r.sub || '') + (r.title || '')) ? 'ai' : r.fav ? 'favoritas' : 'sensi') : 'outros';
          return { cat: cat, fav: r.fav, t: r.name || r.title, d: (J.TYPES[r.type] || {}).label + ' · ' + J.timeAgo(r.ts), rec: r };
        });
        Object.keys((J.store.get('hud9', {}) || {}).layouts || {}).forEach(function (id) { out.push({ cat: 'hud', t: 'Layout de HUD: ' + id, d: 'Editor de HUD', href: '#/hud9' }); });
        (((J.store.get('lab', {}) || {}).items) || []).forEach(function (i) { out.push({ cat: 'testes', t: i.name || 'Experimento', d: 'SENSI LAB', href: '#/lab?aba=hist' }); });
        J.store.get('ia.mem', []).forEach(function (m) { out.push({ cat: 'testes', t: m.resumo, d: 'Teste do JHÔNATA AI: ' + m.res, href: '#/assistente' }); });
        return out;
      }
      function desenhar() {
        J.empty(chips);
        [['todos', 'Tudo'], ['sensi', 'Sensibilidades'], ['favoritas', 'Favoritas'], ['hud', 'HUDs'], ['testes', 'Testes'], ['ai', 'Do JHÔNATA AI'], ['outros', 'Outros']].forEach(function (c) {
          chips.appendChild(h('button', { type: 'button', class: 'chip' + (filtro === c[0] ? ' on' : ''), 'aria-pressed': filtro === c[0] ? 'true' : 'false', onClick: function () { filtro = c[0]; desenhar(); } }, c[1]));
        });
        J.empty(lista);
        var q = J.norm(busca.value);
        var l = dados().filter(function (x) { return (filtro === 'todos' || x.cat === filtro || (filtro === 'favoritas' && x.fav)) && (!q || J.norm(x.t + ' ' + x.d).indexOf(q) > -1); });
        if (!l.length) { lista.appendChild(vazio('Nada aqui ainda', 'Gere e salve uma sensibilidade para começar.')); lista.appendChild(U.link('#/sensi', 'Gerar sensibilidade', 'btn sm')); return; }
        l.slice(0, 120).forEach(function (x) {
          var r = x.rec;
          if (!r) return lista.appendChild(item(x.href, x.cat === 'hud' ? 'hud' : 'flask', x.t, x.d));
          var box = h('article', { class: 'panel stack tight' }, h('div', { class: 'row between' }, h('b', null, x.t), h('small', { class: 'dim' }, x.d)));
          if (r.type === 'sensi' && r.data && r.data.values) {
            box.appendChild(h('div', { class: 'rec-v' }, D.FIELDS.map(function (f) { return h('div', null, h('small', null, f.l), h('b', null, String(r.data.values[f.k]))); })));
            box.appendChild(h('div', { class: 'row wrap' }, U.copyBtn('Copiar', function () { return E.sensiLines(r.data.values).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Copiado' }),
              U.btn('PDF', { kind: 'ghost', sm: true, icon: 'doc', onClick: function () { J.pdf.sensi(r); } }), U.link('#/minhas', 'Gerenciar')));
          } else box.appendChild(h('div', { class: 'row wrap' }, U.link('#/salvos', 'Abrir')));
          lista.appendChild(box);
        });
      }
      busca.addEventListener('input', J.debounce(desenhar, 120)); desenhar();
    }
  });

  /* ---------------- MEUS APARELHOS ---------------- */
  J.router.add('aparelhos-meus', {
    title: 'Meus aparelhos', parent: 'menu', tab: 'mais',
    render: function (page) {
      J.append(page, U.head('Central', ['Meus ', h('em', null, 'aparelhos')], 'Cadastre seus celulares. Aparelhos autorizados pela KEY ficam em Minha KEY.'));
      var lista = h('div', { class: 'stack mt2' }); page.appendChild(lista);
      function campo(rotulo, val, tipo) { var i = h('input', { class: 'in', type: tipo || 'text', value: val == null ? '' : val, maxlength: 40, 'aria-label': rotulo }); return { el: U.field(rotulo, i), v: function () { return i.value.trim(); }, set: function (x) { i.value = x; } }; }
      function editar(d) {
        d = d || {};
        var f = { apelido: campo('Nome personalizado', d.apelido), marca: campo('Marca', d.marca), modelo: campo('Modelo', d.modelo), res: campo('Resolução', d.res), hz: campo('Taxa (Hz)', d.hz, 'number'), ram: campo('Memória (GB)', d.ram, 'number'), dpi: campo('DPI', d.dpi, 'number') };
        var st = E.lastState();
        var box = h('div', { class: 'stack tight ai-folha' }, U.btn('Preencher com este celular', { kind: 'ghost', sm: true, icon: 'phone', onClick: function () {
          f.res.set(Math.round(screen.width * devicePixelRatio) + 'x' + Math.round(screen.height * devicePixelRatio));
          if (navigator.deviceMemory) f.ram.set(navigator.deviceMemory);
          if (st) { f.modelo.set(st.name); f.marca.set(st.brand || ''); f.hz.set(st.hz || ''); }
          if (J.dpiCfg.get()) f.dpi.set(J.dpiCfg.get());
        } }), Object.keys(f).map(function (k) { return f[k].el; }), h('p', { class: 'note dim' }, 'O navegador informa memória aproximada (no máximo 8 GB). Corrija se precisar.'));
        J.sheet({ title: d.id ? 'Editar aparelho' : 'Novo aparelho', body: box, actions: [{ label: 'Cancelar' }, { label: 'Salvar', kind: 'primary', close: false, onClick: function () {
          var n = { id: d.id || J.uid(), ts: d.ts || Date.now() }; Object.keys(f).forEach(function (k) { n[k] = f[k].v(); });
          if (!n.modelo && !n.apelido) { J.toast('Informe o modelo ou um nome', 'warn'); return; }
          var l = J.store.get('meus.disp', []).filter(function (x) { return x.id !== n.id; }); l.unshift(n); J.store.set('meus.disp', l.slice(0, 20)); J.closeLayer(); desenhar();
        } }] });
      }
      function desenhar() {
        J.empty(lista);
        lista.appendChild(U.btn('Cadastrar aparelho', { icon: 'plus', block: true, onClick: function () { editar(); } }));
        var l = J.store.get('meus.disp', []);
        if (!l.length) lista.appendChild(vazio('Nenhum aparelho', 'O gerador continua usando o aparelho escolhido nele.'));
        l.forEach(function (d) {
          var nome = d.apelido || d.modelo;
          var hist = J.history.all().concat(J.saved.all()).filter(function (r, i, a) { var n = r.data && r.data.device && r.data.device.name; return d.modelo && n === d.modelo && a.findIndex(function (z) { return z.key === r.key; }) === i; });
          lista.appendChild(h('article', { class: 'panel stack tight' }, h('b', null, nome),
            U.kv([['Marca', d.marca || '—'], ['Modelo', d.modelo || '—'], ['Resolução', d.res || '—'], ['Taxa', d.hz ? d.hz + ' Hz' : '—'], ['Memória', d.ram ? d.ram + ' GB' : '—'], ['DPI', d.dpi || '—'], ['Configurações deste modelo', hist.length]]),
            hist.slice(0, 3).map(function (r) { return h('small', { class: 'dim' }, (r.name || r.title) + ' · ' + J.timeAgo(r.ts)); }),
            h('div', { class: 'row wrap' }, U.btn('Editar', { kind: 'ghost', sm: true, onClick: function () { editar(d); } }),
              U.btn('Excluir', { kind: 'ghost', sm: true, icon: 'trash', onClick: function () { J.confirm('Excluir ' + nome + '?', 'As sensibilidades não são apagadas.', 'Excluir', true).then(function (ok) { if (ok) { J.store.set('meus.disp', J.store.get('meus.disp', []).filter(function (x) { return x.id !== d.id; })); desenhar(); } }); } }))));
        });
      }
      desenhar();
    }
  });

  /* ---------------- PAINEL ---------------- */
  function barras(dados) {
    var max = Math.max.apply(null, dados.map(function (d) { return d[1]; }).concat([1]));
    return h('div', { class: 'graf', role: 'img', 'aria-label': dados.map(function (d) { return d[0] + ': ' + d[1]; }).join(', ') },
      dados.map(function (d) { return h('div', null, h('b', null, String(d[1])), h('i', { style: { height: Math.max(3, Math.round(d[1] / max * 96)) + 'px' } }), h('small', null, d[0])); }));
  }
  J.router.add('painel', {
    title: 'Estatísticas', parent: 'menu', tab: 'mais',
    render: function (page) {
      var n = numeros();
      J.append(page, U.head('Painel', ['Suas ', h('em', null, 'estatísticas')], 'Só o que o app realmente registrou neste aparelho.'));
      page.appendChild(h('div', { class: 'panel mt2' }, h('div', { class: 'stat-grid' }, [['Geradas', n.geradas], ['Salvas', n.salvas], ['Favoritas', n.favoritas], ['Testes', n.testes], ['Aparelhos', n.aparelhos], ['Layouts de HUD', n.huds]].map(function (r) { return h('div', { class: 'stat' }, h('b', { class: 'mono' }, String(r[1])), h('small', null, r[0])); }))));
      var dias = [], i, hist = J.history.all().concat(J.saved.all());
      for (i = 6; i >= 0; i--) {
        var d = new Date(); d.setDate(d.getDate() - i); var k = d.toDateString();
        dias.push([d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), hist.filter(function (r) { return new Date(r.ts).toDateString() === k; }).length]);
      }
      page.appendChild(U.sec('01', 'Atividade em 7 dias')); page.appendChild(h('div', { class: 'panel' }, barras(dias)));
      var usos = {}; J.history.all().filter(function (r) { return r.type === 'sensi'; }).forEach(function (r) { usos[r.title] = (usos[r.title] || 0) + 1; });
      var top = Object.keys(usos).sort(function (a, b) { return usos[b] - usos[a]; })[0];
      page.appendChild(U.sec('02', 'Mais gerada no histórico')); page.appendChild(h('p', { class: 'note' }, top ? top + ' (' + usos[top] + 'x)' : 'Ainda não há histórico.'));
      var sens = J.history.all().filter(function (r) { return r.type === 'sensi' && r.data && r.data.values; }).slice(0, 8).reverse();
      page.appendChild(U.sec('03', 'Evolução da Geral'));
      page.appendChild(sens.length > 1 ? h('div', { class: 'panel' }, barras(sens.map(function (r, i) { return [String(i + 1), r.data.values.geral]; }))) : h('p', { class: 'note' }, 'Gere pelo menos duas sensibilidades para ver a evolução.'));
      page.appendChild(U.sec('04', 'Atividades recentes'));
      var l = J.history.all().slice(0, 6);
      if (!l.length) page.appendChild(h('p', { class: 'note' }, 'Nada registrado ainda.'));
      else page.appendChild(h('div', { class: 'stack tight' }, l.map(function (r) { return item('#/historico', 'history', r.title, J.timeAgo(r.ts)); })));
      if (J.access && J.access.state.isVip()) {
        var todas = J.history.all().filter(function (r) { return r.type === 'sensi' && r.data && r.data.values; });
        page.appendChild(U.sec('05', 'VIP · por mira'));
        page.appendChild(todas.length ? h('div', { class: 'panel vip-card' }, U.kv(D.FIELDS.map(function (f) {
          var v = todas.map(function (r) { return +r.data.values[f.k] || 0; });
          return [f.l, 'média ' + Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length) + ' · ' + Math.min.apply(null, v) + ' a ' + Math.max.apply(null, v)];
        })), h('p', { class: 'note dim' }, 'Sobre ' + todas.length + (todas.length === 1 ? ' registro' : ' registros') + ' do histórico deste aparelho.')) : h('p', { class: 'note' }, 'Gere uma sensibilidade para ver os números.'));
      }
      page.appendChild(h('div', { class: 'mt2' }, U.link('#/conquistas', 'Ver conquistas')));
    }
  });

  /* ---------------- CONQUISTAS ---------------- */
  var CONQ = [
    ['crosshair', 'Primeira sensi', 'Gere uma sensibilidade', 'geradas', 1], ['star', 'Primeiro salvo', 'Salve uma configuração', 'itens', 1],
    ['hud', 'Arquiteto de HUD', 'Salve um layout de HUD', 'huds', 1], ['flask', 'Primeiro teste', 'Registre um teste ou avaliação', 'testes', 1],
    ['bookmark', 'Colecionador', 'Tenha 10 itens salvos', 'itens', 10], ['phone', 'Aparelho na ficha', 'Cadastre um aparelho', 'aparelhos', 1],
    ['chat', 'Conversa aberta', 'Fale com o JHÔNATA AI', 'conversas', 1], ['fire', 'Veterano', 'Gere 25 sensibilidades', 'geradas', 25]
  ];
  J.router.add('conquistas', {
    title: 'Conquistas', parent: 'menu', tab: 'mais',
    render: function (page) {
      var n = numeros(), feitas = CONQ.filter(function (c) { return n[c[3]] >= c[4]; }).length;
      var nivel = ['Recruta', 'Soldado', 'Atirador', 'Elite', 'Mestre'][Math.min(4, Math.floor(feitas / 2))];
      J.append(page, U.head('Progresso', ['Nível ', h('em', null, nivel)], feitas + ' de ' + CONQ.length + ' medalhas. Elas só acompanham o que você já usa.'));
      page.appendChild(h('div', { class: 'medalhas mt2' }, CONQ.map(function (c) {
        var v = Math.min(n[c[3]], c[4]), ok = v >= c[4];
        return h('div', { class: 'medalha' + (ok ? ' ok' : '') }, h('span', null, J.icon(c[0], 'l')), h('b', null, c[1]), h('small', null, c[2]), h('small', { class: 'mono' }, v + '/' + c[4]));
      })));
    }
  });
})();
