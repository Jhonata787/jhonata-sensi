/* OTIMIZAÇÃO DE CELULAR — "Analisar meu celular": só o que o navegador informa + o que você completa.
 * Nada é inventado: o que o navegador não informa aparece como "não informado".
 */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, E = J.engine;

  var CHECKS = [
    'Fechei os apps em segundo plano antes de jogar',
    'Deixei pelo menos 10% do armazenamento livre',
    'Limpei a tela e tirei a capinha que esquenta',
    'Escolhi a taxa de quadros que o aparelho segura sem engasgar',
    'Estou no Wi-Fi (ou com sinal forte) e sem downloads rodando',
    'Atualizei o jogo e o sistema quando havia atualização',
    'Joguei com o modo economia de bateria desligado'
  ];
  var NA = 'não informado pelo navegador';

  function row(k, v, na) { return [k, na ? h('span', { class: 'dim' }, NA) : v]; }

  J.router.add('otimizar', {
    title: 'Otimização', parent: 'menu', tab: 'menu',
    render: function (page) {
      J.append(page, U.head('Diagnóstico', ['Otimizar meu ', h('em', null, 'celular')], 'Toque em analisar para ler o que o navegador consegue informar. O que ele não informar, você completa abaixo. Nenhum dado é inventado.'));
      var out = h('div', { class: 'mt2', 'aria-live': 'polite' }), snap = null;
      var go = U.btn('Analisar meu celular', { icon: 'chip', block: true, cls: 'mt2', onClick: run });
      page.appendChild(go); page.appendChild(out);
      var last = J.store.get('optimize.last', null);

      function run() {
        go.disabled = true; go.classList.add('busy');
        J.empty(out); out.appendChild(h('div', { class: 'panel' }, h('p', { class: 'note' }, 'Lendo informações do aparelho… leva uns segundos (medimos a taxa de atualização e a fluidez).')));
        J.detect.all(true).then(function (r) { snap = r; J.store.set('optimize.last', { at: Date.now(), r: lite(r) }); paint(r); })
          .catch(function () { J.empty(out); out.appendChild(U.callout('warn', 'warn', 'Não foi possível ler as informações. Preencha à mão abaixo.')); })
          .then(function () { go.disabled = false; go.classList.remove('busy'); });
      }
      function lite(r) { return { model: r.hints.model, android: r.hints.android, screen: r.screen, gpu: r.gpu && r.gpu.renderer, mem: r.memory, cores: r.cores, refresh: r.refresh, battery: r.battery, conn: r.conn }; }

      function advice(r, dev) {
        var a = [], t = dev ? E.effectiveTier(dev) : 3;
        if (r.refresh) {
          if (r.refresh.jankPct > 15) a.push(['warn', 'Durante o teste, ' + String(r.refresh.jankPct).replace('.', ',') + '% dos quadros demoraram mais que o normal. Feche apps em segundo plano e rode de novo para confirmar.']);
          if (dev && dev.maxHz && r.refresh.hz && r.refresh.hz < dev.maxHz - 5) a.push(['warn', 'A tela mediu ' + r.refresh.hz + ' Hz, abaixo do máximo do modelo (' + dev.maxHz + ' Hz). O modo economia de bateria ou a taxa automática podem estar limitando. Veja Configurações → Tela → Taxa de atualização.']);
          else if (r.refresh.hz) a.push(['', 'Taxa de atualização medida: ' + r.refresh.hz + ' Hz. Lembre: Hz é da tela, FPS é do jogo.']);
        } else a.push(['', 'Não foi possível medir a taxa de atualização (a aba precisa estar visível e parada).']);
        if (r.battery) {
          if (r.battery.level < 20 && !r.battery.charging) a.push(['warn', 'Bateria em ' + r.battery.level + '%: o Android costuma reduzir desempenho com bateria baixa. Carregue antes de jogar.']);
          if (r.battery.charging) a.push(['', 'Está carregando: jogar carregando esquenta mais. Se o celular esquentar, solte o carregador.']);
        }
        var ram = (dev && dev.ram) || 0;
        if (ram && ram <= 3 || t <= 2) a.push(['', 'Aparelho de entrada: use gráficos baixos e priorize FPS estável. Feche tudo antes de abrir o jogo.']);
        if (r.conn) { if (/^(slow-2g|2g|3g)$/.test(r.conn.type)) a.push(['warn', 'A conexão está lenta (' + r.conn.type + '). Isso causa lag online: prefira Wi-Fi.']); if (r.conn.saveData) a.push(['', 'A economia de dados está ligada no navegador: pode atrapalhar downloads, não o jogo em si.']); }
        a.push(['', 'Mantenha o sistema e o jogo atualizados e deixe espaço livre no armazenamento: celular cheio fica lento.']);
        return a;
      }

      function paint(r) {
        J.empty(out);
        var dev = E.lastState(), hint = r.hints;
        var box = h('section', { class: 'panel brk' });
        box.appendChild(h('div', { class: 'kicker' }, h('b', null, '■ '), 'Resultado da análise'));
        var ramTxt = r.memory ? '≈ ' + r.memory + ' GB (o navegador arredonda e limita a 8)' : '';
        var rows = [
          row('Modelo', hint.model, !hint.model),
          row('Sistema', hint.android ? 'Android ' + hint.android : (hint.uaAndroid ? 'Android ' + hint.uaAndroid + ' (do navegador)' : ''), !(hint.android || hint.uaAndroid)),
          row('Tela', r.screen.label + ' px · ' + r.screen.dpr + 'x · ≈ ' + String(r.screen.inchEst).replace('.', ',') + '" (estimado)'),
          row('Taxa de atualização', r.refresh ? r.refresh.hz + ' Hz (medido agora)' : '', !r.refresh),
          row('Fluidez no teste', r.refresh ? r.refresh.avgFps + ' quadros/s · pior quadro ' + r.refresh.worstMs + ' ms · travadas ' + String(r.refresh.jankPct).replace('.', ',') + '%' : '', !r.refresh),
          row('Memória', ramTxt, !r.memory),
          row('Núcleos do processador', r.cores ? String(r.cores) : '', !r.cores),
          row('GPU', r.gpu && r.gpu.renderer ? r.gpu.renderer + (r.gpu.family && r.gpu.family.name ? ' · ' + r.gpu.family.name : '') : '', !(r.gpu && r.gpu.renderer)),
          row('Processador', r.gpu && r.gpu.family && r.gpu.family.soc ? 'pista pela GPU: ' + r.gpu.family.soc : '', !(r.gpu && r.gpu.family && r.gpu.family.soc)),
          row('Bateria', r.battery ? r.battery.level + '%' + (r.battery.charging ? ' · carregando' : '') : '', !r.battery),
          row('Conexão', r.conn ? (r.conn.type || '?') + (r.conn.downlink ? ' · ~' + r.conn.downlink + ' Mb/s' : '') : '', !r.conn),
          row('Como está aberto', r.standalone ? 'App instalado' : 'No navegador')
        ];
        box.appendChild(U.kv(rows));
        box.appendChild(h('p', { class: 'note dim mt1' }, 'O navegador não revela o nome do processador, a RAM exata nem a temperatura. Não vamos adivinhar.'));
        out.appendChild(box);

        out.appendChild(U.sec('01', 'Completar à mão'));
        out.appendChild(h('p', { class: 'note mb1' }, 'Escolha o seu modelo para deixar as recomendações mais certas (RAM e Hz máximo vêm da ficha).'));
        var ph = h('div'); out.appendChild(ph);
        U.devicePicker(ph, { value: dev, onChange: function (s) { dev = s; drawAdvice(); } });

        out.appendChild(U.sec('02', 'Recomendações'));
        var adv = h('div', { class: 'stack tight' }); out.appendChild(adv);
        function drawAdvice() {
          J.empty(adv);
          advice(r, dev).forEach(function (x) { adv.appendChild(U.callout(x[0], x[0] === 'warn' ? 'warn' : 'info', x[1])); });
        }
        drawAdvice();

        out.appendChild(U.sec('03', 'Cuidado com a temperatura'));
        out.appendChild(h('ul', { class: 'bul' },
          h('li', null, 'Se o aparelho ficar muito quente, o Android reduz o desempenho sozinho: FPS cai mais que qualquer ajuste ganha.'),
          h('li', null, 'Tire a capinha grossa, jogue em lugar fresco e evite jogar carregando.'),
          h('li', null, 'O navegador não lê temperatura. Para ver o estado térmico, use o item "Ver temperatura e estado térmico" no Regedit (precisa de ADB).')));

        out.appendChild(U.sec('04', 'Checklist antes de jogar'));
        var checks = J.store.get('optimize.checks', {}), cl = h('div', { class: 'stack tight' });
        CHECKS.forEach(function (t, i) {
          var on = !!checks[i];
          var lb = h('label', { class: 'row chk' }, h('input', { type: 'checkbox', checked: on, onChange: function (e) { checks[i] = e.target.checked; J.store.set('optimize.checks', checks); } }), h('span', null, t));
          cl.appendChild(lb);
        });
        out.appendChild(cl);
        out.appendChild(h('div', { class: 'mt1' }, U.btn('Limpar checklist', { kind: 'ghost', sm: true, icon: 'refresh', onClick: function () { J.store.set('optimize.checks', {}); J.router.render(); } })));

        function textOf() {
          var lines = ['JHÔNATA SENSI · Análise do celular', ''];
          rows.forEach(function (rw) { var v = rw[1]; lines.push(rw[0] + ': ' + (v && v.textContent != null ? v.textContent : v)); });
          lines.push('', 'Recomendações:'); advice(r, dev).forEach(function (x) { lines.push('- ' + x[1]); });
          return lines.join('\n');
        }
        var item = function () { var d = E.lastState(); return { type: 'optimize', key: J.hash(textOf()), title: 'Análise do celular', sub: (d ? d.name : hint.model || 'sem modelo') + ' · ' + new Date().toLocaleDateString('pt-BR'), data: { text: textOf() } }; };
        var star = U.star(item);
        out.appendChild(h('div', { class: 'row wrap mt2' },
          U.copyBtn('Copiar análise', function () { return textOf(); }, { cls: 'grow', msg: 'Análise copiada' }),
          U.btn('Salvar', { kind: 'ghost', icon: 'star', onClick: function () { var it = item(); J.saved.add(it); J.history.add(it); star.paint(); J.toast('Análise salva', 'ok'); } })));
        out.appendChild(h('div', { class: 'row wrap mt2' }, U.link('#/regedit', 'Abrir Regedit'), U.link('#/liso', 'Deixar liso')));
      }

      if (last) {
        out.appendChild(h('p', { class: 'note dim' }, 'Última análise: ' + J.timeAgo(last.at) + '. Toque em "Analisar" para ler de novo.'));
      }
    }
  });
})();
