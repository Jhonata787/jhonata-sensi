/* CONTA 9.0 — migração da 2.0, avisos internos, lançamento, perfil e estatísticas reais, backup versionado,
 * compartilhar sensi (cartão, imagem, texto, QR), personalizar o app, central de ajuda e novidades.
 * Tudo local: nada sai do aparelho, sem notificação externa e sem permissão extra.
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data, X = J.util;

  /* =========================================================== MIGRAÇÃO 2.0 → 9.0 */
  /* Não apaga nada. Guarda uma cópia dos dados antigos (uma vez) e inicia só os contadores novos. */
  J.migrate9 = function () {
    try {
      var ver = J.store.get('app.ver', null);
      if (ver === J.VERSION) return;
      var dump = J.store.dump(), n = Object.keys(dump).length;
      if (n && !J.store.get('backup.v2', null)) {
        var txt = JSON.stringify(dump);
        if (txt.length < 1.5 * 1024 * 1024) J.store.set('backup.v2', { at: Date.now(), from: ver || '2.x', data: dump });
      }
      if (!J.store.get('app.first', 0)) {
        var ts = J.saved.all().concat(J.history.all()).map(function (r) { return r.ts || Date.now(); });
        J.store.set('app.first', ts.length ? Math.min.apply(null, ts) : Date.now());
      }
      if (J.stats.all().gen == null) J.stats.set('gen', J.history.all().filter(function (r) { return r.type === 'sensi'; }).length);
      var cfg = J.store.get('settings', null);
      if (cfg && cfg.accent === 'violet') J.settings.set({ accent: 'neon' });
      J.store.set('app.ver', J.VERSION);
    } catch (e) { console.warn('migrate9', e); }
  };

  /* =========================================================== AVISOS INTERNOS */
  /* Calculados no aparelho a partir do que você fez. Nada vem de servidor e nada vira notificação do Android. */
  function noticeList() {
    var L = [], st = J.stats.all(), saved = J.saved.byType('sensi').length, calib = J.store.get('calib.log', []).length;
    L.push({ id: 'n-9', t: 'Bem-vindo ao Jhônata Sensi 9.0', d: 'Tudo que você tinha na versão 2.0 continua aqui. Veja o que mudou em Novidades.', link: ['novidades', 'Ver novidades'], ts: J.store.get('app.first', 0) || 1 });
    if (J.store.get('backup.v2', null)) L.push({ id: 'n-v2', t: 'Cópia dos dados da 2.0 guardada', d: 'Ao abrir o 9.0, o app guardou uma cópia dos seus dados antigos. Dá para restaurar em Backup 9.0.', link: ['backup', 'Abrir backup'], ts: (J.store.get('backup.v2', {}) || {}).at || 1 });
    if (saved >= 3 && !J.store.get('backup.last', 0)) L.push({ id: 'n-bk', t: 'Você tem ' + saved + ' sensibilidades salvas e nenhum backup', d: 'Exporte um arquivo de backup para não perder nada se limpar os dados do navegador.', link: ['backup', 'Fazer backup'], ts: Date.now() });
    if ((+st.gen || 0) >= 2 && !calib) L.push({ id: 'n-cal', t: 'Que tal calibrar?', d: 'Você já gerou sensibilidades. A Calibração 9.0 ajusta a sua depois de alguns minutos de treino.', link: ['calibrar', 'Calibrar'], ts: Date.now() });
    if (!J.dpiCfg.get()) L.push({ id: 'n-dpi', t: 'DPI não informado', d: 'O DPI entra como um fator pequeno no cálculo. Informe o seu na Central de DPI (opcional).', link: ['dpi', 'Central de DPI'], ts: Date.now() });
    if (!J.store.get('brev9', null)) L.push({ id: 'n-brev', t: 'Brevent organizado por categorias', d: 'A nova central mostra o que cada operação faz, pede confirmação e permite restaurar.', link: ['brevent', 'Abrir Brevent 9.0'], ts: Date.now() });
    return L;
  }
  J.notices = {
    list: function () { var rd = J.store.get('notices9', {}).read || {}; return noticeList().map(function (n) { n.read = !!rd[n.id]; return n; }); },
    unread: function () { return J.notices.list().filter(function (n) { return !n.read; }).length; },
    mark: function (id) { var s = J.store.get('notices9', {}); s.read = s.read || {}; s.read[id] = Date.now(); J.store.set('notices9', s); J.bus.emit('notices'); },
    markAll: function () { J.notices.list().forEach(function (n) { if (!n.read) J.notices.mark(n.id); }); }
  };
  J.router.add('avisos', {
    title: 'Avisos', parent: 'c-suporte', tab: 'mais',
    render: function (page) {
      J.append(page, U.head('Avisos do app', ['Seus ', h('em', null, 'avisos')], 'Avisos internos, calculados neste aparelho. Eles não viram notificação do Android.'));
      var box = h('div', { class: 'stack mt2' }); page.appendChild(box);
      function draw() {
        J.empty(box);
        var list = J.notices.list();
        if (!list.length) { box.appendChild(h('div', { class: 'empty' }, h('b', null, 'Sem avisos'), 'Quando houver algo útil, aparece aqui.')); return; }
        var un = list.filter(function (n) { return !n.read; }).length;
        box.appendChild(h('div', { class: 'row between' }, h('span', { class: 'lib-n' }, un ? un + (un === 1 ? ' não lido' : ' não lidos') : 'Tudo lido'),
          un ? U.btn('Marcar tudo como lido', { kind: 'ghost', sm: true, icon: 'check', onClick: function () { J.notices.markAll(); draw(); } }) : null));
        list.forEach(function (n) {
          box.appendChild(h('article', { class: 'notice' + (n.read ? ' read' : '') },
            h('div', { class: 'row between' }, h('b', null, n.t), n.read ? h('span', { class: 'badge' }, 'lido') : h('span', { class: 'badge red' }, 'novo')),
            h('p', { class: 'note' }, n.d),
            h('div', { class: 'row wrap' }, n.link ? U.link('#/' + n.link[0], n.link[1]) : null,
              n.read ? null : U.btn('Marcar como lido', { kind: 'ghost', sm: true, onClick: function () { J.notices.mark(n.id); draw(); } }))));
        });
      }
      draw();
    }
  });

  /* =========================================================== LANÇAMENTO */
  J.release = {
    show: function () {
      J.store.set('release11.seen', true);
      var cur = D.CHANGELOG[0], body = h('div', { class: 'stack' },
        h('p', { class: 'note' }, 'Visual novo, JHÔNATA AI com chat e chamada de voz, Biblioteca, Estatísticas e PDF. Seus dados salvos foram mantidos.'),
        h('ul', { class: 'bul' }, cur.items.filter(function (i) { return i[0] === 'Novo'; }).slice(0, 4).map(function (i) { return h('li', null, i[1]); })));
      J.sheet({ title: 'Jhônata Sensi 11.0', body: body, actions: [{ label: 'Fechar' }, { label: 'Ver novidades', kind: 'primary', onClick: function () { J.router.go('novidades'); } }] });
    }
  };

  /* =========================================================== NOVIDADES */
  J.router.add('novidades', {
    title: 'Novidades', parent: 'c-suporte', tab: 'mais',
    render: function (page) {
      J.append(page, U.head('Versão ' + J.VERSION, ['O que ', h('em', null, 'mudou')], 'Só entram aqui recursos que já funcionam no app.'));
      var com = h('div', { class: 'stack tight mt2' }); page.appendChild(com);
      J.news.buscar().then(function (a) { J.empty(com); a.forEach(function (x) { com.appendChild(J.news.cartao(x)); }); });
      var tone = { Novo: 'red', Melhoria: 'ok', 'Correção': 'warn', Mantido: 'lim' };
      D.CHANGELOG.forEach(function (c, i) {
        var box = h('section', { class: 'panel stack mt2' + (i === 0 ? ' brk' : '') },
          h('div', { class: 'row between' }, h('div', null, h('div', { class: 'kicker' }, h('b', null, '■ '), 'v' + c.v + (i === 0 ? ' · atual' : '')), h('h3', { class: 'res-t' }, c.title)), h('small', { class: 'dim mono' }, c.date)));
        c.items.forEach(function (it) { box.appendChild(h('div', { class: 'cl-i' }, h('span', { class: 'badge ' + (tone[it[0]] || '') }, it[0]), h('p', null, it[1]))); });
        page.appendChild(box);
      });
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/avisos', 'Avisos'), U.link('#/ajuda', 'Tutoriais')));
    }
  });

  /* =========================================================== AJUDA */
  J.router.add('ajuda', {
    title: 'Ajuda', parent: 'c-suporte', tab: 'mais',
    render: function (page, ctx) {
      J.append(page, U.head('Central de ajuda', ['Como ', h('em', null, 'usar')], 'Tutoriais passo a passo, com ilustrações do próprio app.'));
      var q = h('input', { class: 'in', type: 'search', placeholder: 'Buscar tutorial (ex.: backup, HUD, DPI)', 'aria-label': 'Buscar tutorial' });
      page.appendChild(h('div', { class: 'search mt2' }, J.icon('search'), q));
      var box = h('div', { class: 'stack mt2' }); page.appendChild(box);
      function draw() {
        J.empty(box);
        var t = J.norm(q.value), list = D.HELP.filter(function (x) { return !t || J.norm(x.t + ' ' + x.steps.join(' ')).indexOf(t) > -1; });
        if (!list.length) { box.appendChild(h('div', { class: 'empty' }, h('b', null, 'Nada encontrado'), 'Tente outra palavra.')); return; }
        list.forEach(function (x) {
          var open = ctx.query.t === x.id;
          box.appendChild(U.fold(x.t, [U.illus(x.ill), h('ol', { class: 'steps' }, x.steps.map(function (s) { return h('li', null, s); })), x.note ? U.callout('', 'info', x.note) : null], open));
        });
      }
      q.addEventListener('input', J.debounce(draw, 120)); draw();
      page.appendChild(h('div', { class: 'row wrap mt3' }, U.link('#/sobre', 'Sobre o app'), U.link('#/privacidade', 'Privacidade')));
    }
  });

  /* =========================================================== TEMAS / PERSONALIZAR */
  J.router.add('temas', {
    title: 'Personalizar', parent: 'c-pers', tab: 'mais',
    render: function (page) {
      J.append(page, U.head('Aparência', ['Personalizar o ', h('em', null, 'app')], 'Tema, cor de destaque, animações e estilo dos cartões. Tudo é aplicado na hora e fica salvo.'));
      var s = J.settings.get();
      function set(p) { J.settings.set(p); J.router.render(); }
      page.appendChild(U.sec('01', 'Tema'));
      page.appendChild(U.seg([{ v: 'dark', l: 'Escuro' }, { v: 'amoled', l: 'Preto total' }, { v: 'light', l: 'Claro' }], s.theme, function (v) { set({ theme: v }); }));
      page.appendChild(h('p', { class: 'note mt1' }, 'O preto total economiza bateria em telas AMOLED. O tema claro troca fundo e textos, com contraste ajustado.'));
      page.appendChild(U.sec('02', 'Cor de destaque'));
      var sw = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Cor de destaque' });
      Object.keys(D.ACCENTS).forEach(function (k) {
        var a = D.ACCENTS[k], on = s.accent === k;
        sw.appendChild(h('button', { type: 'button', class: 'swatch' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-label': a.l, style: { '--c': a.c }, onClick: function () { if (a.vip && !J.access.state.isVip()) return J.router.go('vip'); set({ accent: k }); } }, h('i'), h('span', null, a.l)));
      });
      page.appendChild(sw);
      page.appendChild(U.sec('03', 'Cartões e cantos'));
      page.appendChild(U.field('Estilo dos cartões', U.seg([{ v: 'solid', l: 'Sólido' }, { v: 'glass', l: 'Vidro' }, { v: 'outline', l: 'Contorno' }], s.cards, function (v) { set({ cards: v }); })));
      page.appendChild(h('div', { class: 'mt2' }, U.field('Cantos', U.seg([{ v: 'cut', l: 'Cortados' }, { v: 'round', l: 'Arredondados' }], s.corners, function (v) { set({ corners: v }); }))));
      page.appendChild(U.sec('04', 'Animações e brilho'));
      page.appendChild(U.field('Animações', U.seg([{ v: 'auto', l: 'Automático' }, { v: 'full', l: 'Completas' }, { v: 'reduced', l: 'Reduzidas' }], s.motion, function (v) { set({ motion: v }); }), 'Automático segue a acessibilidade do celular.'));
      page.appendChild(h('div', { class: 'mt2' }, U.field('Intensidade do brilho', U.seg([{ v: 'low', l: 'Baixa' }, { v: 'normal', l: 'Normal' }, { v: 'high', l: 'Alta' }], s.intensity, function (v) { set({ intensity: v }); }), 'Controla o brilho dos detalhes. Baixa é mais leve para o aparelho.')));
      page.appendChild(h('div', { class: 'mt1' }, U.switchRow('Vibração leve', 'Só funciona em aparelhos e navegadores que permitem.', s.haptics, function (v) { J.settings.set({ haptics: v }); if (v) J.vibe(15); })));
      page.appendChild(U.sec('05', 'Prévia'));
      page.appendChild(h('div', { class: 'panel brk stack tight' }, h('div', { class: 'kicker' }, h('b', null, '■ '), 'Cartão de exemplo'), h('h3', { class: 'res-t' }, 'Sua sensibilidade'),
        h('div', { class: 'rec-v' }, [['Geral', 168], ['Ponto V.', 176], ['Mira 2x', 150]].map(function (a) { return h('div', null, h('small', null, a[0]), h('b', null, String(a[1]))); })),
        h('div', { class: 'row wrap' }, U.btn('Botão principal', { sm: true }), U.btn('Secundário', { kind: 'ghost', sm: true }))));
      page.appendChild(h('div', { class: 'row mt2' }, U.btn('Restaurar aparência', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () { J.settings.set({ theme: 'dark', accent: 'red', cards: 'solid', corners: 'cut', intensity: 'normal', motion: 'auto' }); J.toast('Aparência restaurada', 'ok'); J.router.render(); } })));
    }
  });

  /* =========================================================== PERFIL + ESTATÍSTICAS */
  J.router.add('perfil', {
    title: 'Meu perfil', parent: 'c-pers', tab: 'mais',
    render: function (page, ctx) {
      var p = J.store.get('profile9', {}) || {}, pc = J.playerCfg.get(), dev = E.lastState();
      J.append(page, U.head('Você', ['Meu ', h('em', null, 'perfil')], 'Seus dados de jogador e o que o app realmente registrou. Fica só neste aparelho.'));
      var st = J.stats.all(), sv = J.saved.byType('sensi'), evoN = 0;
      var evo = J.evo.all(); Object.keys(evo).forEach(function (k) { evoN += evo[k].length; });
      var lab = (J.store.get('lab', {}).items || []).length, train = J.store.get('train9', {}).done || {}, trainN = 0;
      Object.keys(train).forEach(function (k) { trainN += train[k].length; });
      var hudN = Object.keys((J.store.get('hud9', {}).layouts) || {}).length;
      var first = J.store.get('app.first', 0);
      var rows = [
        ['Sensibilidades geradas', st.gen || 0], ['Sensibilidades salvas', sv.length], ['Favoritas', sv.filter(function (x) { return x.fav; }).length],
        ['Calibrações', J.store.get('calib.log', []).length], ['Avaliações de sensi', evoN], ['Experimentos no LAB', lab], ['Treinos registrados', trainN], ['Layouts de HUD', hudN],
        ['Scripts Brevent gerados', st.script || 0], ['Backups exportados', st.backup || 0], ['Compartilhamentos', st.share || 0]
      ];
      function statsBlock() {
        var box = h('div', { class: 'panel' });
        box.appendChild(h('div', { class: 'stat-grid' }, rows.map(function (r) { return h('div', { class: 'stat' }, h('b', { class: 'mono' }, String(r[1])), h('small', null, r[0])); })));
        box.appendChild(h('p', { class: 'note dim mt1' }, 'Só conta o que você fez neste app' + (first ? ' desde ' + new Date(first).toLocaleDateString('pt-BR') : '') + '. O app não lê partidas do Free Fire e não mostra rank, K/D ou horas de jogo.'));
        return box;
      }
      if (ctx.query.v === 'stats') { page.appendChild(U.sec('01', 'Estatísticas')); page.appendChild(statsBlock()); }
      page.appendChild(U.sec(ctx.query.v === 'stats' ? '02' : '01', 'Jogador'));
      var name = X.input({ label: 'Seu nome ou apelido', value: p.name || '', ph: 'Como quer ser chamado', max: 24, onChange: function (e) { p.name = e.target.value.trim().slice(0, 24); J.store.set('profile9', p); J.toast('Nome salvo', 'ok'); } });
      page.appendChild(h('div', { class: 'panel stack' }, U.field('Nome ou apelido', name, 'Aparece na tela inicial. Não vai para nenhum servidor.'),
        U.kv([['Aparelho', dev ? dev.name + ' · ' + dev.hz + ' Hz' : 'não escolhido'], ['Dedos', pc.fingers ? D.FINGERS[pc.fingers].label : 'não informado'],
          ['Estilo', pc.tags.length ? pc.tags.map(function (t) { return D.PLAYSTYLES[t].label; }).join(', ') : 'não informado'], ['DPI', J.dpiCfg.get() ? String(J.dpiCfg.get()) : 'não informado']]),
        h('div', { class: 'row wrap' }, U.link('#/sensi', 'Trocar aparelho'), U.link('#/estilo', 'Dedos e estilo'), U.link('#/dpi', 'DPI'))));
      if (ctx.query.v !== 'stats') { page.appendChild(U.sec('02', 'Estatísticas')); page.appendChild(statsBlock()); }
      var favs = sv.filter(function (x) { return x.fav; }).slice(0, 5);
      page.appendChild(U.sec('03', 'Favoritas'));
      if (!favs.length) page.appendChild(h('p', { class: 'note' }, 'Marque uma sensibilidade como favorita em Minhas sensibilidades e ela aparece aqui.'));
      else favs.forEach(function (r) { page.appendChild(h('a', { class: 'item mt1', href: '#/minhas?f=fav' }, h('span', { class: 'ii' }, J.icon('star')), h('span', null, h('b', null, X.nameOf(r)), h('small', null, J.timeAgo(r.ts))), J.icon('chevron', 's'))); });
    }
  });

  /* =========================================================== BACKUP 9.0 */
  J.router.add('backup', {
    title: 'Backup', parent: 'c-conta', tab: 'mais',
    render: function (page) {
      J.append(page, U.head('Seus dados', ['Backup ', h('em', null, '9.0')], 'Exporte para um arquivo e importe em outro aparelho ou depois de reinstalar. O app valida o arquivo antes de mexer em qualquer coisa.'));
      var G = E.BACKUP_GROUPS, pick = {}; Object.keys(G).forEach(function (g) { pick[g] = true; });
      var last = J.store.get('backup.last', 0);

      page.appendChild(U.sec('01', 'Exportar'));
      var gbox = h('div', { class: 'panel stack tight' });
      Object.keys(G).forEach(function (g) { gbox.appendChild(U.switchRow(G[g].l, null, true, function (v) { pick[g] = v; })); });
      page.appendChild(gbox);
      page.appendChild(h('p', { class: 'note dim mt1' }, last ? 'Último backup exportado: ' + X.dateTxt(last) + '.' : 'Você ainda não exportou nenhum backup.'));
      page.appendChild(h('div', { class: 'row wrap mt1' }, U.btn('Exportar backup', { icon: 'download', onClick: function () {
        var groups = Object.keys(pick).filter(function (g) { return pick[g]; });
        if (!groups.length) { J.toast('Marque pelo menos um grupo', 'warn'); return; }
        var st = E.lastState(), b = E.backupBuild(groups, J.store.dump(), { device: st ? st.name : '' }), txt = JSON.stringify(b);
        J.store.set('backup.last', Date.now()); J.stats.inc('backup');
        if (X.download('jhonata-sensi-9.0-' + X.stamp() + '.json', txt)) J.toast('Backup exportado', 'ok');
        else J.copy(txt, 'Backup copiado. Cole em um arquivo de texto e salve como .json');
      } })));

      page.appendChild(U.sec('02', 'Importar'));
      var file = h('input', { type: 'file', accept: 'application/json,.json', class: 'hide', 'aria-label': 'Escolher arquivo de backup' });
      var out = h('div', { class: 'stack mt2', 'aria-live': 'polite' });
      file.addEventListener('change', function () {
        var f = file.files && file.files[0]; if (!f) return;
        if (f.size > E.BACKUP_MAX) { J.toast('Arquivo grande demais (limite de 3 MB)', 'warn', 3200); file.value = ''; return; }
        var rd = new FileReader();
        rd.onload = function () { check(String(rd.result)); file.value = ''; };
        rd.onerror = function () { J.toast('Não consegui ler o arquivo', 'warn'); };
        rd.readAsText(f);
      });
      var paste = h('textarea', { class: 'in ta', rows: 3, placeholder: 'Ou cole aqui o texto do backup', 'aria-label': 'Texto do backup' });
      page.appendChild(h('div', { class: 'row wrap' }, U.btn('Escolher arquivo', { kind: 'ghost', icon: 'upload', onClick: function () { file.click(); } }), file));
      page.appendChild(h('div', { class: 'stack mt1' }, paste, U.btn('Validar texto colado', { kind: 'ghost', sm: true, onClick: function () { if (paste.value.trim()) check(paste.value.trim()); else J.toast('Cole o texto primeiro', 'warn'); } })));
      page.appendChild(out);

      function check(txt) {
        J.empty(out);
        var v = E.backupValidate(txt);
        var box = h('section', { class: 'panel brk stack' });
        if (!v.ok) {
          box.appendChild(h('div', { class: 'kicker' }, h('b', null, '■ '), 'Arquivo recusado'));
          v.errors.forEach(function (e) { box.appendChild(U.callout('red', 'warn', e)); });
          box.appendChild(h('p', { class: 'note dim' }, 'Nada foi alterado.')); out.appendChild(box); return;
        }
        box.appendChild(h('div', { class: 'kicker' }, h('b', null, '■ '), 'Arquivo válido · versão ' + v.info.version + (v.info.created ? ' · ' + X.dateTxt(v.info.created) : '')));
        var sum = E.backupSummary(v.data);
        box.appendChild(sum.length ? U.kv(sum) : h('p', { class: 'note' }, 'O arquivo tem só configurações.'));
        v.warnings.forEach(function (w) { box.appendChild(U.callout('warn', 'warn', w)); });
        box.appendChild(h('p', { class: 'note' }, h('b', null, 'Mesclar '), 'junta com o que você já tem e não apaga nada. ', h('b', null, 'Substituir '), 'troca os grupos incluídos no arquivo. Antes de qualquer uma, o app guarda uma cópia automática dos dados atuais.'));
        box.appendChild(h('div', { class: 'row wrap' },
          U.btn('Mesclar', { icon: 'check', onClick: function () { apply(v, 'merge'); } }),
          U.btn('Substituir', { kind: 'ghost', icon: 'refresh', onClick: function () {
            J.confirm('Substituir os dados?', 'Os grupos que estão no arquivo trocam os atuais. Uma cópia automática dos dados de hoje fica guardada em "Restaurar cópia automática".', 'Substituir', true).then(function (ok) { if (ok) apply(v, 'replace'); });
          } })));
        out.appendChild(box);
      }
      function snapshot() {
        try { J.store.set('backup.auto', { at: Date.now(), data: J.store.dump() }); return true; } catch (e) { return false; }
      }
      function apply(v, mode) {
        if (!snapshot()) { J.toast('Sem espaço para a cópia automática. Exporte um backup antes.', 'warn', 3600); return; }
        var changed = E.backupApply(v.data, mode, J.store);
        J.settings.apply(); J.bus.emit('saved'); J.bus.emit('history'); J.bus.emit('notices');
        J.toast(changed.length ? 'Importado: ' + changed.length + ' grupo(s) de dados' : 'Nada novo para importar', changed.length ? 'ok' : '', 3200);
        J.router.render();
      }

      page.appendChild(U.sec('03', 'Restaurar cópias guardadas'));
      var auto = J.store.get('backup.auto', null), v2 = J.store.get('backup.v2', null), rbox = h('div', { class: 'stack tight' });
      function restoreFrom(snap, label) {
        J.confirm('Restaurar ' + label + '?', 'Os dados atuais serão trocados pelos dessa cópia (de ' + X.dateTxt(snap.at) + '). Uma cópia automática dos dados de agora é guardada antes.', 'Restaurar', true).then(function (ok) {
          if (!ok) return;
          snapshot(); var cur = Object.keys(snap.data); cur.forEach(function (k) { J.store.set(k, snap.data[k]); });
          J.settings.apply(); J.bus.emit('saved'); J.bus.emit('history'); J.bus.emit('notices'); J.toast('Cópia restaurada', 'ok'); J.router.render();
        });
      }
      if (v2) rbox.appendChild(h('div', { class: 'item' }, h('span', { class: 'ii' }, J.icon('history')), h('span', null, h('b', null, 'Dados da versão 2.0'), h('small', null, 'Guardados em ' + X.dateTxt(v2.at))), U.btn('Restaurar', { kind: 'ghost', sm: true, onClick: function () { restoreFrom(v2, 'os dados da 2.0'); } })));
      if (auto) rbox.appendChild(h('div', { class: 'item' }, h('span', { class: 'ii' }, J.icon('refresh')), h('span', null, h('b', null, 'Cópia automática'), h('small', null, 'Antes da última importação · ' + X.dateTxt(auto.at))), U.btn('Restaurar', { kind: 'ghost', sm: true, onClick: function () { restoreFrom(auto, 'a cópia automática'); } })));
      if (!v2 && !auto) rbox.appendChild(h('p', { class: 'note' }, 'Ainda não há cópias guardadas. Elas aparecem aqui quando você importar um backup.'));
      page.appendChild(rbox);
      page.appendChild(h('p', { class: 'note dim mt2' }, 'O app nunca apaga dados antigos sozinho. O arquivo de backup não leva senhas nem permissões: só as suas configurações e sensibilidades.'));
    }
  });

  /* =========================================================== COMPARTILHAR */
  function drawCard(canvas, card, dark) {
    var W = 1080, H = 1350, c = canvas.getContext('2d'), A = D.ACCENTS[J.settings.get().accent] || D.ACCENTS.red;
    canvas.width = W; canvas.height = H;
    var bg = dark ? '#0b0b0d' : '#f4f1ec', ink = dark ? '#f3efea' : '#17171a', dim = dark ? '#86827c' : '#6a665f', panel = dark ? '#18181d' : '#ffffff';
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var g = c.createRadialGradient(W / 2, 120, 20, W / 2, 120, 700); g.addColorStop(0, A.g.replace('.16', '.35').replace('.18', '.35')); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = A.c; c.lineWidth = 6; c.beginPath(); c.moveTo(40, 120); c.lineTo(40, 40); c.lineTo(120, 40); c.moveTo(W - 120, H - 40); c.lineTo(W - 40, H - 40); c.lineTo(W - 40, H - 120); c.stroke();
    c.textBaseline = 'alphabetic';
    c.fillStyle = A.c2; c.font = '700 34px "JetBrains Mono", monospace'; c.fillText('FREE FIRE · ESCALA 0–200', 80, 130);
    c.fillStyle = ink; c.font = '700 120px "Big Shoulders", Impact, "Arial Narrow", sans-serif'; c.fillText('JHÔNATA SENSI', 80, 260);
    c.fillStyle = A.c2; c.font = '700 120px "Big Shoulders", Impact, "Arial Narrow", sans-serif'; var w0 = c.measureText('JHÔNATA SENSI ').width; c.fillText('9.0', 80 + w0, 260);
    var title = card.name || card.title || 'Minha sensibilidade'; c.fillStyle = ink; c.font = '700 64px "Instrument Sans", Arial, sans-serif';
    while (c.measureText(title).width > W - 160 && title.length > 4) title = title.slice(0, -2);
    c.fillText(title, 80, 370);
    c.fillStyle = dim; c.font = '400 38px "Instrument Sans", Arial, sans-serif';
    var sub = [card.device, card.modeLabel].filter(Boolean).join(' · '); while (c.measureText(sub).width > W - 160 && sub.length > 4) sub = sub.slice(0, -2);
    c.fillText(sub || 'Free Fire', 80, 430);
    var cw = (W - 160 - 40) / 2, ch = 200, y0 = 490;
    D.FIELDS.forEach(function (f, i) {
      var x = 80 + (i % 2) * (cw + 40), y = y0 + Math.floor(i / 2) * (ch + 28);
      c.fillStyle = panel; c.fillRect(x, y, cw, ch); c.fillStyle = A.c; c.fillRect(x, y, 8, ch);
      c.fillStyle = dim; c.font = '700 30px "JetBrains Mono", monospace'; c.fillText(f.l.toUpperCase(), x + 36, y + 56);
      c.fillStyle = ink; c.font = '700 120px "Big Shoulders", Impact, "Arial Narrow", sans-serif'; c.fillText(String(card.values[f.k]), x + 36, y + 170);
      c.fillStyle = dark ? '#26262c' : '#e3ded6'; c.fillRect(x + 36 + 190, y + 150, cw - 36 * 2 - 190, 10); c.fillStyle = A.c; c.fillRect(x + 36 + 190, y + 150, (cw - 36 * 2 - 190) * (card.values[f.k] / 200), 10);
    });
    c.fillStyle = dim; c.font = '400 30px "Instrument Sans", Arial, sans-serif';
    c.fillText('Valores estimados. Teste no treino e ajuste de 3 em 3 pontos.', 80, H - 70);
    if (card.qr) {
      var q = card.qr, px = Math.floor(260 / (q.size + 8)), sz = px * (q.size + 8), qx = W - 80 - sz, qy = H - 70 - sz - 40;
      c.fillStyle = '#ffffff'; c.fillRect(qx, qy, sz, sz); c.fillStyle = '#000000';
      for (var yy = 0; yy < q.size; yy++) for (var xx = 0; xx < q.size; xx++) if (q.get(xx, yy)) c.fillRect(qx + (xx + 4) * px, qy + (yy + 4) * px, px, px);
    }
  }
  J.router.add('compartilhar', {
    title: 'Compartilhar', parent: 'c-conta', tab: 'mais',
    render: function (page, ctx) {
      J.append(page, U.head('Mostre sua sensi', ['Compartilhar ', h('em', null, 'sensi')], 'Gere um cartão, uma imagem, um texto ou um QR Code só com os valores. Nenhum dado pessoal sai do app.'));
      var list = X.recs();
      var S = { rec: (ctx && ctx.query.k && list.filter(function (r) { return r.key === ctx.query.k; })[0]) || list[0] || null, dark: J.settings.get().theme !== 'light', qr: true, model: false, name: '' };
      if (!list.length) { X.needSensi(page, 'Gere ou salve uma sensibilidade para compartilhar.'); }
      else {
        page.appendChild(U.sec('01', 'Qual sensibilidade?'));
        page.appendChild(X.recSelect(list, S.rec.key, function (r) { S.rec = r; S.name = ''; draw(); }, 'Sensibilidade a compartilhar'));
        page.appendChild(h('div', { class: 'mt2' }, U.field('Título no cartão (opcional)', X.input({ label: 'Título do cartão', ph: 'Ex.: Minha sensi de capa', max: 40, onInput: function (e) { S.name = e.target.value; draw(true); } }))));
        page.appendChild(h('div', { class: 'mt1' }, U.switchRow('Cartão escuro', null, S.dark, function (v) { S.dark = v; draw(true); }),
          U.switchRow('Incluir o QR Code no cartão', 'O QR leva só os seis valores e o modo.', S.qr, function (v) { S.qr = v; draw(true); }),
          U.switchRow('Incluir o modelo do aparelho', 'Desligado por padrão: o modelo só vai no QR e no cartão se você ligar.', S.model, function (v) { S.model = v; draw(true); })));
      }
      var cv = h('canvas', { class: 'sharecv', 'aria-label': 'Prévia do cartão de compartilhamento' }), acts = h('div', { class: 'row wrap mt2' }), qrBox = h('div', { class: 'stack mt2' });
      if (list.length) { page.appendChild(U.sec('02', 'Cartão')); page.appendChild(h('div', { class: 'cvwrap' }, cv)); page.appendChild(acts); page.appendChild(qrBox); }

      function card() {
        var r = S.rec, m = (r.data && r.data.meta) || {}, v = X.vals(r.data.values);
        var c = { values: v, name: S.name || r.name || '', title: X.nameOf(r), device: S.model ? (m.device || '') : '', modeLabel: m.genLabel || m.modeLabel || '', gen: (r.data.input && r.data.input.gen) || '' };
        c.qrData = E.qrPayload(c, S.model); return c;
      }
      function draw(light) {
        if (!S.rec) return;
        var c = card(), qr = S.qr ? J.qr.make(c.qrData) : null;
        c.qr = qr;
        try { drawCard(cv, c, S.dark); } catch (e) { console.error(e); }
        if (light) return;
        J.empty(acts); J.empty(qrBox);
        acts.appendChild(U.btn('Baixar imagem', { icon: 'download', onClick: function () {
          cv.toBlob(function (b) {
            if (!b) { J.toast('Não consegui gerar a imagem neste navegador', 'warn'); return; }
            J.stats.inc('share');
            if (!X.download('jhonata-sensi-' + X.stamp() + '.png', b)) J.toast('O download não é permitido aqui. Toque e segure no cartão para salvar.', 'warn', 3600); else J.toast('Imagem salva', 'ok');
          }, 'image/png');
        } }));
        acts.appendChild(U.btn('Compartilhar', { kind: 'ghost', icon: 'qr', onClick: function () {
          var text = E.shareText({ values: c.values, name: c.name || c.title, device: c.device, modeLabel: c.modeLabel });
          cv.toBlob(function (b) {
            var file = b && window.File ? new File([b], 'jhonata-sensi.png', { type: 'image/png' }) : null;
            var data = { title: 'Jhônata Sensi 9.0', text: text };
            if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
            if (navigator.share) navigator.share(data).then(function () { J.stats.inc('share'); }, function () { /* cancelado */ });
            else J.copy(text, 'Seu navegador não abre o compartilhamento: copiei o texto');
          }, 'image/png');
        } }));
        acts.appendChild(U.copyBtn('Copiar texto', function () { J.stats.inc('share'); return E.shareText({ values: c.values, name: c.name || c.title, device: c.device, modeLabel: c.modeLabel }); }, { kind: 'ghost', msg: 'Texto copiado' }));
        if (S.qr) {
          qrBox.appendChild(U.sec('03', 'QR Code'));
          if (!qr) qrBox.appendChild(U.callout('warn', 'warn', 'O texto ficou grande demais para o QR. Desligue o modelo do aparelho.'));
          else {
            var q = h('canvas', { class: 'qrcv', 'aria-label': 'QR Code da sensibilidade' }); J.qr.toCanvas(q, c.qrData, 6, '#000000', '#ffffff'); qrBox.appendChild(h('div', { class: 'qrwrap' }, q));
            qrBox.appendChild(h('p', { class: 'note' }, 'Quem receber lê o QR com a câmera do celular e cola o texto abaixo em "Receber sensi". O QR tem só os valores' + (S.model ? ', o modo e o modelo.' : ' e o modo.')));
            qrBox.appendChild(U.copyBtn('Copiar texto do QR', function () { return c.qrData; }, { kind: 'ghost', sm: true, msg: 'Código copiado' }));
          }
        }
      }
      if (list.length) draw();

      page.appendChild(U.sec(list.length ? '04' : '01', 'Receber sensi'));
      var inp = h('textarea', { class: 'in ta', rows: 2, placeholder: 'Cole aqui o código que começa com JS9|', 'aria-label': 'Código recebido' }), res = h('div', { class: 'stack mt1', 'aria-live': 'polite' });
      page.appendChild(h('div', { class: 'stack' }, inp, U.btn('Ler código', { kind: 'ghost', sm: true, icon: 'qr', onClick: function () {
        J.empty(res); var p = E.qrParse(inp.value);
        if (!p) { res.appendChild(U.callout('red', 'warn', 'Código inválido. Ele precisa começar com JS9| e ter seis valores de 0 a 200.')); return; }
        res.appendChild(h('div', { class: 'panel stack' }, h('div', { class: 'kicker' }, h('b', null, '■ '), 'Sensibilidade recebida' + (p.device ? ' · ' + p.device : '')), X.valGrid(p.values),
          U.btn('Salvar nas minhas', { icon: 'star', onClick: function () { X.saveSensi(p.values, (p.device || 'Recebida') + ' · Recebida', 'Recebida por código', null, { device: p.device || 'Recebida', modeLabel: p.gen && D.GEN[p.gen] ? D.GEN[p.gen].label : 'Recebida' }); J.toast('Salva em Minhas sensibilidades', 'ok'); J.router.go('minhas'); } })));
      } })));
      page.appendChild(res);
    }
  });
})();
