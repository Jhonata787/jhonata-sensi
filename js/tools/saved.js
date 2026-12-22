/* MEUS SALVOS e HISTÓRICO — tudo guardado só neste aparelho. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine, D = J.data, R = J.reg;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function preview(rec) {
    var d = rec.data || {};
    if (rec.type === 'sensi' && d.values) {
      var g = h('div', { class: 'rec-v' });
      D.FIELDS.forEach(function (f) { g.appendChild(h('div', null, h('small', null, f.l), h('b', null, String(d.values[f.k])))); });
      if (!(d.meta && d.meta.scale)) return h('div', null, g, h('p', { class: 'note mt1' }, J.icon('warn', 's'), ' Salvo na escala antiga (até 100). Gere de novo para a escala 0–200 do Free Fire.'));
      return g;
    }
    if (rec.type === 'fullred' && d.values) {
      var g2 = h('div', { class: 'rec-v' });
      D.FIELDS.forEach(function (f) { g2.appendChild(h('div', null, h('small', null, f.l), h('b', null, String(d.values[f.k])))); });
      return g2;
    }
    if (rec.type === 'hud' && d.cfg) {
      var b = d.cfg.b, parts = [];
      ['fire1', 'fire2', 'fire3'].forEach(function (k, i) { if (b[k] && b[k].on) parts.push(['Principal', 'Esquerdo', 'Extra'][i] + ' ' + b[k].size + '%'); });
      return h('p', { class: 'note' }, parts.join(' · ') + ' · opacidade ' + b.fire1.op + '%');
    }
    if ((rec.type === 'brevent' || rec.type === 'liso') && d.units) {
      var n = d.units.filter(function (u) { return u.c; }).length;
      return h('p', { class: 'note' }, n + (n === 1 ? ' comando' : ' comandos') + ' · ' + (d.dl || ''));
    }
    if (rec.type === 'optimize' && d.text) return h('pre', { class: 'code' }, d.text.split('\n').slice(0, 6).join('\n'));
    return null;
  }

  function actions(rec, after) {
    var d = rec.data || {}, row = h('div', { class: 'row wrap' });
    function copy(label, text, msg) { row.appendChild(U.copyBtn(label, function () { return text; }, { kind: 'ghost', sm: true, msg: msg || 'Copiado' })); }
    if (rec.type === 'sensi' && d.values) {
      var meta = d.meta || {}, variantName = (D.VARIANTS[(d.input && d.input.variant) || 0] || D.VARIANTS[0]).name;
      copy('Copiar', E.sensiText({ meta: { device: meta.device || rec.title, hz: meta.hz || 0, ram: meta.ram || 0, modeLabel: meta.modeLabel || '', purposeLabel: meta.purposeLabel || '', styleLabel: meta.styleLabel || '', scale: meta.scale || 0 }, variantName: variantName }, d.values), 'Sensibilidade copiada');
      row.appendChild(U.link('#/sensi?modo=' + ((meta && meta.mode) || 'ranked'), 'Abrir gerador'));
    } else if (rec.type === 'fullred') {
      copy('Copiar', d.text || '', 'Perfil copiado'); row.appendChild(U.link('#/fullred?p=' + (d.p || 'rank'), 'Abrir perfil'));
    } else if (rec.type === 'hud' && d.cfg) {
      copy('Copiar instruções', E.hudInstructions({ b: d.cfg.b }, d.device || ''), 'Instruções copiadas');
      row.appendChild(U.btn('Abrir no editor', { kind: 'ghost', sm: true, onClick: function () { J.store.set('hud.cfg', Object.assign({}, d.cfg, { grid: false, thumb: false })); J.router.go('hud'); } }));
    } else if ((rec.type === 'brevent' || rec.type === 'liso') && d.units) {
      var t = d.title || rec.title, dl = d.dl || '';
      [['Código', 'code'], ['Brevent', 'brevent'], ['ADB (PC)', 'adb'], ['Linha única', 'one']].forEach(function (m) { copy(m[0], R.text(d.units, m[1], t, dl), 'Copiado. Cole no ADB ou no Brevent.'); });
      row.appendChild(U.link('#/brevent-lib', 'Biblioteca'));
    } else if (rec.type === 'optimize') {
      copy('Copiar', d.text || '', 'Análise copiada'); row.appendChild(U.link('#/otimizar', 'Abrir'));
    }
    if (after) row.appendChild(after);
    return row;
  }

  function card(rec, onDel) {
    var T = J.TYPES[rec.type] || { label: rec.type, icon: 'star' };
    var c = h('article', { class: 'rec' });
    c.appendChild(h('div', { class: 'rec-h' }, h('span', { class: 'ii' }, J.icon(T.icon)),
      h('div', { class: 'grow' }, h('b', null, rec.title), h('small', null, T.label + (rec.sub ? ' · ' + rec.sub : '') + ' · ' + J.timeAgo(rec.ts))),
      h('button', { type: 'button', class: 'ibtn sm', 'aria-label': 'Apagar', onClick: onDel }, J.icon('trash'))));
    var pv = preview(rec); if (pv) c.appendChild(pv);
    c.appendChild(actions(rec));
    return c;
  }

  function download(name, text) {
    try {
      if (window.top !== window.self) return false; /* dentro de outra página o download costuma ser bloqueado: cai na cópia para a área de transferência */
      var a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      return true;
    } catch (e) { return false; }
  }

  J.router.add('salvos', {
    title: 'Meus salvos', parent: 'menu', tab: 'salvos',
    render: function (page) {
      J.append(page, U.head('Seus favoritos', ['Meus ', h('em', null, 'salvos')], 'Sensibilidades, layouts de botão de tiro, códigos, perfis e análises. Ficam só neste aparelho.'));
      var type = 'all', box = h('div', { class: 'stack mt2' }), railHost = h('div', { class: 'mt2' });
      page.appendChild(railHost); page.appendChild(box);
      function rail() {
        J.empty(railHost);
        var all = J.saved.all(), r = h('div', { class: 'rail' });
        r.appendChild(h('button', { type: 'button', class: 'chip' + (type === 'all' ? ' on' : ''), onClick: function () { type = 'all'; rail(); draw(); } }, 'Todos', h('small', null, all.length)));
        Object.keys(J.TYPES).forEach(function (k) {
          var n = all.filter(function (x) { return x.type === k; }).length; if (!n) return;
          r.appendChild(h('button', { type: 'button', class: 'chip' + (type === k ? ' on' : ''), onClick: function () { type = k; rail(); draw(); } }, J.TYPES[k].label, h('small', null, n)));
        });
        railHost.appendChild(r);
      }
      function draw() {
        J.empty(box);
        var list = J.saved.all().filter(function (x) { return type === 'all' || x.type === type; });
        if (!list.length) { box.appendChild(h('div', { class: 'empty' }, h('b', null, 'Nada salvo ainda'), 'Toque na estrela (★) em qualquer resultado para guardar aqui.', h('div', { class: 'mt2' }, U.link('#/menu', 'Ir ao menu', 'btn sm')))); return; }
        list.forEach(function (rec) { box.appendChild(card(rec, function () { J.confirm('Apagar este item?', rec.title, 'Apagar', true).then(function (ok) { if (ok) { J.saved.remove(rec.id); rail(); draw(); } }); })); });
      }
      rail(); draw();

      page.appendChild(U.sec('', 'Cópia de segurança'));
      page.appendChild(h('p', { class: 'note' }, 'Exporte seus dados para um arquivo e importe depois, em outro aparelho ou após reinstalar.'));
      var file = h('input', { type: 'file', accept: 'application/json,.json', class: 'hide', 'aria-label': 'Escolher arquivo de backup' });
      file.addEventListener('change', function () {
        var f = file.files && file.files[0]; if (!f) return;
        var rd = new FileReader();
        rd.onload = function () {
          try {
            var obj = JSON.parse(String(rd.result));
            if (!obj || typeof obj !== 'object' || obj.app !== 'jhonata-sensi' || typeof obj.data !== 'object') throw new Error('formato');
            var dt = obj.data, n = 0;
            if (Array.isArray(dt.saved)) {
              var cur = J.saved.all(), seen = {}; cur.forEach(function (x) { seen[x.type + ':' + x.key] = 1; });
              dt.saved.forEach(function (x) { if (x && x.type && x.key && !seen[x.type + ':' + x.key]) { cur.push(x); n++; } });
              J.store.set('saved', cur.slice(0, 300));
            }
            ['hud.cfg', 'hud.custom', 'sensi.last', 'device.last'].forEach(function (k) { if (dt[k] !== undefined && J.store.get(k, undefined) === undefined) J.store.set(k, dt[k]); });
            J.bus.emit('saved'); J.toast(n + ' item(ns) importado(s)', 'ok'); J.router.render();
          } catch (e) { J.toast('Arquivo inválido: não é um backup do Jhônata Sensi.', 'warn', 3600); }
        };
        rd.readAsText(f); file.value = '';
      });
      page.appendChild(h('div', { class: 'row wrap mt1' },
        U.btn('Exportar', { icon: 'download', onClick: function () {
          var payload = JSON.stringify({ app: 'jhonata-sensi', v: J.VERSION, at: new Date().toISOString(), data: J.store.dump() }, null, 1);
          if (!download('jhonata-sensi-backup.json', payload)) J.copy(payload, 'Backup copiado (cole em um arquivo de texto)');
        } }),
        U.btn('Importar', { kind: 'ghost', icon: 'up', onClick: function () { file.click(); } }), file));
      var off = J.bus.on('saved', function () { rail(); draw(); });
      return off;
    }
  });

  J.router.add('historico', {
    title: 'Histórico', parent: 'menu', tab: 'historico',
    render: function (page) {
      J.append(page, U.head('O que você fez', ['Meu ', h('em', null, 'histórico')], 'Os últimos 100 itens gerados ou copiados. Tudo fica só neste aparelho.'));
      var box = h('div', { class: 'stack mt2' }); page.appendChild(box);
      function draw() {
        J.empty(box);
        var list = J.history.all();
        if (!list.length) { box.appendChild(h('div', { class: 'empty' }, h('b', null, 'Histórico vazio'), 'Quando você gerar uma sensibilidade ou copiar algo, aparece aqui.')); return; }
        box.appendChild(h('div', { class: 'row between' }, h('span', { class: 'lib-n' }, list.length + ' itens'),
          U.btn('Limpar tudo', { kind: 'ghost', sm: true, icon: 'trash', onClick: function () { J.confirm('Limpar o histórico?', 'Os favoritos não são apagados.', 'Limpar', true).then(function (ok) { if (ok) { J.history.clear(); draw(); } }); } })));
        list.forEach(function (rec) {
          var star = h('button', { type: 'button', class: 'ghost sm', onClick: function () { J.saved.add({ type: rec.type, key: rec.key, title: rec.title, sub: rec.sub, data: rec.data }); J.toast('Salvo em Meus salvos', 'ok'); } }, J.icon('star', 's'), 'Salvar');
          var c = card(rec, function () { J.history.remove(rec.id); draw(); });
          c.appendChild(h('div', { class: 'row' }, star));
          box.appendChild(c);
        });
      }
      draw();
    }
  });
})();
