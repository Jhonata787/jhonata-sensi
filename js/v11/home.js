/* INÍCIO 11.0 — substitui o painel antigo (mesma rota #/menu). Atalhos personalizáveis e novidades do arquivo novidades.json. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data;
  var ATALHOS = {
    sensi: ['crosshair', 'Gerar sensi', 'sensi'], lab: ['flask', 'SENSI LAB', 'lab'], biblioteca: ['bookmark', 'Biblioteca', 'biblioteca'], hud9: ['hud', 'HUD', 'hud9'],
    'aparelhos-meus': ['phone', 'Aparelhos', 'aparelhos-meus'], painel: ['gauge', 'Estatísticas', 'painel'], conquistas: ['flag', 'Conquistas', 'conquistas'],
    calibrar: ['sliders', 'Calibração', 'calibrar'], brevent: ['terminal', 'Brevent', 'brevent'], desempenho: ['bolt', 'Desempenho', 'desempenho'],
    comparar: ['compare', 'Comparar', 'comparar'], minhas: ['star', 'Minhas sensis', 'minhas']
  };
  var PADRAO = ['sensi', 'biblioteca', 'lab', 'hud9', 'aparelhos-meus', 'painel'];
  function atalhos() { var a = J.store.get('atalhos', null); a = Array.isArray(a) ? a.filter(function (k) { return ATALHOS[k]; }) : []; return a.length ? a : PADRAO; }

  /* novidades publicadas pelo administrador: basta editar novidades.json no repositório */
  J.news = {
    get: function () { var a = J.store.get('novidades.cache', []); return Array.isArray(a) ? a : []; },
    buscar: function () {
      if (navigator.onLine === false) return Promise.resolve(J.news.get());
      return fetch('novidades.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (a) {
        a = (Array.isArray(a) ? a : []).filter(function (x) { return x && typeof x.titulo === 'string'; }).slice(0, 10);
        J.store.set('novidades.cache', a); return a;
      }).catch(function () { return J.news.get(); });
    },
    cartao: function (x) { return h('article', { class: 'notice' }, h('div', { class: 'row between' }, h('b', null, x.titulo), h('small', { class: 'dim' }, String(x.data || ''))), h('p', { class: 'note' }, String(x.texto || ''))); }
  };

  function personalizar() {
    var sel = atalhos().slice(), box = h('div', { class: 'chips' });
    function desenhar() {
      J.empty(box);
      sel.concat(Object.keys(ATALHOS).filter(function (k) { return sel.indexOf(k) < 0; })).forEach(function (k) {
        var i = sel.indexOf(k);
        box.appendChild(h('button', { type: 'button', class: 'chip' + (i >= 0 ? ' on' : ''), 'aria-pressed': i >= 0 ? 'true' : 'false', onClick: function () { if (i >= 0) sel.splice(i, 1); else sel.push(k); desenhar(); } }, (i >= 0 ? (i + 1) + '. ' : '') + ATALHOS[k][1]));
      });
    }
    desenhar();
    J.sheet({ title: 'Seus atalhos', body: h('div', { class: 'stack tight' }, h('p', { class: 'note' }, 'Toque para tirar ou pôr. A ordem é a dos toques.'), box), actions: [{ label: 'Cancelar' }, { label: 'Salvar', kind: 'primary', onClick: function () { J.store.set('atalhos', sel); J.router.render(); } }] });
  }

  J.router.add('menu', {
    title: '', tab: 'menu',
    render: function (page) {
      var vivo = true, prof = J.store.get('profile9', {}) || {}, st = E.lastState(), n = J.numeros();
      var acc = J.access && J.access.profile ? J.access.profile.get() : {};
      var nome = (prof.name || acc.name || '').trim(), hr = new Date().getHours();
      var ola = hr < 5 ? 'Boa madrugada' : hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';

      page.appendChild(h('section', { class: 'h11 home-hero' },
        h('a', { class: 'h11-ava', href: '#/perfil', 'aria-label': 'Meu perfil' }, acc.avatar ? h('img', { src: acc.avatar, alt: '' }) : (nome[0] || 'J').toUpperCase()),
        h('div', { class: 'grow' }, h('small', null, ola + (nome ? ',' : '')), h('div', { class: 'row wrap' }, h('h2', null, nome || 'Jogador'), J.vipBadge())),
        h('a', { class: 'ghost sm', href: '#/minha-key' }, J.icon('shield', 's'), 'KEY')));

      page.appendChild(h('section', { class: 'hm-cta' },
        h('div', { class: 'h11-arte', 'aria-hidden': 'true' }),
        h('div', { class: 'hm-cta-t' }, h('span', { class: 'kicker' }, 'Gerador'), h('h3', null, 'Sua sensi, do seu aparelho'),
          h('p', null, st ? st.name + ' · ' + st.hz + ' Hz' : 'Escolha o aparelho e o perfil. Seis valores de 0 a 200.')),
        h('a', { class: 'btn block cta', href: '#/sensi' }, J.icon('crosshair', 's'), h('span', { class: 't' }, 'Gerar sensibilidade'))));

      page.appendChild(h('a', { class: 'h11-ai', href: '#/assistente' },
        h('span', { class: 'ai-orb', 'aria-hidden': 'true' }, h('i'), h('i'), h('b', null, 'J')),
        h('span', { class: 'grow' }, h('b', null, 'JHÔNATA AI'), h('small', null, 'Assistente: chat, análise de print e chamada de voz')),
        J.icon('chevron', 's')));

      page.appendChild(h('div', { class: 'hm-stats stagger' }, [['#/minhas', 'bookmark', n.salvas, 'salvas'], ['#/minhas?f=fav', 'star', n.favoritas, 'favoritas'], ['#/painel', 'gauge', n.geradas, 'gerações'], ['#/conquistas', 'flag', n.testes, 'testes']].map(function (s) {
        return h('a', { class: 'hm-stat', href: s[0] }, J.icon(s[1]), h('b', { class: 'mono' }, String(s[2])), h('small', null, s[3]));
      })));
      var off = U.installStrip && !window.JSNativo ? U.installStrip(page) : null;

      page.appendChild(h('div', { class: 'row between mt3' }, h('div', { class: 'mgroup-t' }, 'Atalhos'), h('button', { type: 'button', class: 'ghost sm', onClick: personalizar }, 'Editar')));
      page.appendChild(h('div', { class: 'qgrid stagger' }, atalhos().map(function (k, i) {
        var a = ATALHOS[k]; return h('a', { class: 'qcard', href: '#/' + a[2], style: { '--i': i } }, h('span', { class: 'qi' }, J.icon(a[0])), h('b', null, a[1]));
      })));

      var ls = J.util.recs()[0];
      if (ls) {
        var v = ls.data.values;
        page.appendChild(h('div', { class: 'mgroup-t mt3' }, 'Última sensibilidade'));
        page.appendChild(h('div', { class: 'panel last' }, h('div', { class: 'row between' }, h('b', null, ls.name || ls.title), h('small', { class: 'dim' }, J.timeAgo(ls.ts))),
          h('div', { class: 'rec-v mt1' }, D.FIELDS.map(function (f) { return h('div', null, h('small', null, f.l), h('b', null, String(v[f.k]))); })),
          h('div', { class: 'row wrap mt2' }, U.copyBtn('Copiar', function () { return E.sensiLines(v).join('\n'); }, { kind: 'ghost', sm: true, msg: 'Sensibilidade copiada' }),
            U.btn('PDF', { kind: 'ghost', sm: true, icon: 'doc', onClick: function () { J.pdf.sensi(ls); } }), U.link('#/compartilhar', 'Compartilhar'))));
      }

      var nov = h('div', { class: 'stack tight' });
      page.appendChild(h('div', { class: 'row between mt3' }, h('div', { class: 'mgroup-t' }, 'Novidades'), U.link('#/novidades', 'Ver todas')));
      page.appendChild(nov);
      function pintar(a) { J.empty(nov); if (a[0]) nov.appendChild(J.news.cartao(a[0])); else nov.appendChild(h('p', { class: 'note dim' }, 'Sem comunicados no momento.')); }
      pintar(J.news.get()); J.news.buscar().then(function (a) { if (vivo) pintar(a); });

      page.appendChild(h('div', { class: 'mgroup-t mt3' }, 'Categorias'));
      page.appendChild(h('div', { class: 'chips' }, [['c-sensi', 'Sensibilidade', 'crosshair'], ['c-lab', 'Laboratório', 'flask'], ['c-otimizar', 'Otimização', 'gauge'], ['c-pers', 'Personalização', 'sun'], ['c-conta', 'Minha conta', 'user'], ['c-suporte', 'Suporte', 'book']].map(function (c) {
        return h('a', { class: 'chip', href: '#/' + c[0] }, J.icon(c[2], 's'), c[1]);
      })));
      return function () { vivo = false; if (off) off(); };
    }
  });
  ['assistente', 'chamada'].forEach(function (p) { if (J.router.routes[p]) J.router.routes[p].tab = 'menu'; });
  ['biblioteca', 'aparelhos-meus', 'painel', 'conquistas'].forEach(function (p) { J.router.routes[p].tab = 'mais'; });
})();
