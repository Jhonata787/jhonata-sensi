/* SELETOR DE APARELHO — marca, busca por modelo, RAM, Hz, ficha técnica e detecção automática.
 * Usado pelo gerador de sensibilidade, botão de tiro, otimizador, Full Vermelho e Regedit.
 */
(function () {
  'use strict';
  var J = window.JS, E = J.engine, D = J.data, h = J.h;

  var ANDROIDS = [17, 16, 15, 14, 13, 12, 11, 10, 9, 8];
  var CPU_FAMILIES = ['Snapdragon (Qualcomm)', 'MediaTek (Helio / Dimensity)', 'Exynos (Samsung)', 'Unisoc', 'Google Tensor', 'Kirin (Huawei)', 'Apple', 'Outro ou não sei'];
  function fmtInch(n) { return String(n).replace('.', ','); }
  function tierTicks(t) {
    var s = h('span', { class: 'tier', 'aria-label': 'Nível ' + t + ' de 5' });
    for (var i = 1; i <= 5; i++) s.appendChild(h('i', { class: i <= t ? 'on' : '' }));
    return s;
  }
  J.ui.tierTicks = tierTicks;

  function chipRow(opts, value, pick, cls) {
    var wrap = h('div', { class: 'chips' + (cls ? ' ' + cls : '') });
    opts.forEach(function (o) {
      var on = String(o.v) === String(value);
      wrap.appendChild(h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onClick: function () { pick(o.v); } }, o.l));
    });
    return wrap;
  }
  J.ui.chipRow = chipRow;

  function field(label, node, hint) {
    return h('div', { class: 'field' }, h('label', { class: 'lbl' }, label), node, hint ? h('p', { class: 'note dim' }, hint) : null);
  }
  J.ui.field = field;

  J.ui.devicePicker = function (host, opts) {
    opts = opts || {};
    var ext = !!opts.extended;
    var st = opts.value || E.lastState() || null;
    var group = '', q = '', shown = 60, mode = st ? 'selected' : 'pick', adv = false, manual = null, lastDetect = null;
    var root = h('section', { class: 'dp' });
    host.appendChild(root);

    function commit(patch, silent) {
      st = Object.assign({}, st, patch);
      if (st.source === 'manual' || st.source === 'detected') st.estimated = true;
      E.saveState(st);
      if (opts.onChange) opts.onChange(st);
      if (!silent) render();
    }
    function choose(state) {
      st = state; mode = 'selected'; adv = false; E.saveState(st);
      if (opts.onChange) opts.onChange(st);
      render();
    }

    /* ----- campos da ficha técnica (compartilhados entre "selecionado" e "manual") ----- */
    function techFields(get, set) {
      var s = get(), box = h('div', { class: 'dp-tech' });
      box.appendChild(field('Versão do Android', h('select', { class: 'sel', 'aria-label': 'Versão do Android', onChange: function (e) { set({ android: +e.target.value || 0 }); } },
        [h('option', { value: '0' }, 'Não sei')].concat(ANDROIDS.map(function (v) { return h('option', { value: v, selected: s.android === v }, 'Android ' + v); }))),
        s.android ? null : 'Sem a versão, o Regedit só libera comandos compatíveis com qualquer Android.'));
      box.appendChild(field('Processador (família)', h('select', { class: 'sel', 'aria-label': 'Família do processador', onChange: function (e) { set({ cpuFamily: e.target.value }); } },
        [h('option', { value: '' }, 'Não sei')].concat(CPU_FAMILIES.map(function (v) { return h('option', { value: v, selected: s.cpuFamily === v }, v); })))));
      box.appendChild(field('Modelo do processador (opcional)', h('input', { class: 'in', type: 'text', maxlength: 40, placeholder: 'ex.: Snapdragon 680', value: s.cpu || '', 'aria-label': 'Modelo do processador', onChange: function (e) { set({ cpu: e.target.value.trim() }); } })));
      box.appendChild(field('GPU (opcional)', h('input', { class: 'in', type: 'text', maxlength: 48, placeholder: 'ex.: Adreno 610', value: s.gpu || '', 'aria-label': 'GPU', onChange: function (e) { set({ gpu: e.target.value.trim() }); } })));
      var resOpts = [h('option', { value: '' }, 'Não sei')];
      if (s.resDetected) resOpts.push(h('option', { value: 'det', selected: s.resLabel === s.resDetected }, 'Detectada: ' + s.resDetected));
      D.RESOLUTIONS.forEach(function (r) { resOpts.push(h('option', { value: r.id, selected: s.resId === r.id }, r.label)); });
      box.appendChild(field('Resolução da tela', h('select', { class: 'sel', 'aria-label': 'Resolução da tela', onChange: function (e) {
        var v = e.target.value;
        if (v === 'det') set({ resId: 'det', resLabel: s.resDetected, aspect: s.aspectDetected || s.aspect });
        else if (!v) set({ resId: '', resLabel: '', aspect: 0 });
        else { var r = D.RESOLUTIONS.filter(function (x) { return x.id === v; })[0]; set({ resId: r.id, resLabel: r.label, aspect: r.aspect }); }
      } }, resOpts)));
      return box;
    }

    function basicFields(get, set, withRam) {
      var s = get(), box = h('div', { class: 'col' });
      if (withRam) {
        var ramOpts = (s.ramOptions && s.ramOptions.length ? s.ramOptions : [2, 3, 4, 6, 8, 12, 16]).map(function (n) { return { v: n, l: n + ' GB' }; });
        ramOpts.push({ v: 0, l: 'Não sei' });
        box.appendChild(field('Memória RAM', chipRow(ramOpts, s.ram || 0, function (v) { set({ ram: +v }); }),
          s.ramOptions && s.ramOptions.length > 1 ? 'Este modelo tem versões diferentes. Escolha a do seu aparelho (opcional).' : null));
      }
      box.appendChild(field('Taxa de atualização da tela', chipRow(E.hzOptions(s.maxHz || s.hz).map(function (n) { return { v: n, l: n + ' Hz' }; }), s.hz, function (v) { set({ hz: +v }); }),
        s.source === 'db' ? 'Só aparecem taxas até o máximo cadastrado para o modelo.' : null));
      return box;
    }

    /* ----------------------------------- detecção automática ----------------------------------- */
    function runDetect(btn) {
      if (btn) { btn.disabled = true; btn.classList.add('busy'); }
      J.toast('Lendo informações do aparelho…');
      J.detect.all(true).then(function (r) {
        lastDetect = r;
        var cur = st || {};
        var common = {
          android: r.hints.android || cur.android || 0, gpu: (r.gpu && r.gpu.renderer) || cur.gpu || '',
          resDetected: r.screen.label, aspectDetected: r.screen.aspect,
          det: { memory: r.memory, cores: r.cores, hz: r.refresh ? r.refresh.hz : 0, at: Date.now(), model: r.hints.model, gpuSoc: r.gpu && r.gpu.family ? r.gpu.family.soc : '' }
        };
        if (r.hints.isIOS) { J.toast('iPhone detectado: o navegador não informa o modelo. Escolha na lista.', 'warn', 3800); }
        if (r.match) {
          var s2 = Object.assign(E.stateFromDb(r.match), common, { source: 'db', detectedModel: r.hints.model });
          s2.resId = 'det'; s2.resLabel = r.screen.label; s2.aspect = r.screen.aspect;
          choose(s2);
          J.toast('Detectado: ' + r.match.name + '. Confira se é o seu.', 'ok', 3400);
        } else {
          manual = Object.assign({ name: r.hints.model || '', tier: 3, hz: r.refresh ? r.refresh.hz : 60, inch: r.screen.inchEst, ram: 0, source: 'detected', ramHint: r.memory },
            common, { resId: 'det', resLabel: r.screen.label, aspect: r.screen.aspect });
          mode = 'manual'; render();
          J.toast(r.hints.model ? 'Modelo "' + r.hints.model + '" não está na base. Confira os dados.' : 'O navegador não informou o modelo. Preencha à mão.', 'warn', 3800);
        }
      }).catch(function () { J.toast('Não foi possível detectar. Escolha manualmente.', 'warn'); })
        .then(function () { if (btn) { btn.disabled = false; btn.classList.remove('busy'); } });
    }

    /* ----------------------------------------- telas ----------------------------------------- */
    function renderPick() {
      var searchIn = h('input', { class: 'in', type: 'search', id: 'dp-q-' + J.uid(), placeholder: 'Digite o modelo (ex.: Moto G15)', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: q, 'aria-label': 'Buscar modelo de celular' });
      var clr = h('button', { type: 'button', class: 'clr' + (q ? '' : ' hide'), 'aria-label': 'Limpar busca', onClick: function () { q = ''; searchIn.value = ''; clr.classList.add('hide'); shown = 60; drawList(); searchIn.focus(); } }, J.icon('close', 's'));
      var detectBtn = h('button', { type: 'button', class: 'ibtn', 'aria-label': 'Detectar meu aparelho', title: 'Detectar meu aparelho', onClick: function () { runDetect(detectBtn); } }, J.icon('phone'));
      root.appendChild(h('div', { class: 'row' }, h('div', { class: 'search grow' }, J.icon('search'), searchIn, clr), detectBtn));

      var groups = E.groups(), custom = E.customDevices().length;
      var rail = h('div', { class: 'rail dp-brands', role: 'tablist', 'aria-label': 'Marcas' });
      function chip(id, label, n) {
        return h('button', { type: 'button', class: 'chip' + (group === id ? ' on' : ''), role: 'tab', 'aria-selected': group === id ? 'true' : 'false', dataset: { g: id },
          onClick: function () { group = id; q = ''; searchIn.value = ''; clr.classList.add('hide'); shown = 60; JS_$$('.chip', rail).forEach(function (c) { var on = c.dataset.g === group; c.classList.toggle('on', on); c.setAttribute('aria-selected', on); }); drawList(); } },
          label, n != null ? h('small', null, n) : null);
      }
      rail.appendChild(chip('all', 'Todas'));
      groups.forEach(function (g) { rail.appendChild(chip(g.id, g.label, g.n)); });
      if (custom) rail.appendChild(chip('Meus', 'Meus aparelhos', custom));
      if (!group) group = '';
      root.appendChild(rail);

      var list = h('div', { class: 'dp-list', 'aria-live': 'polite' });
      root.appendChild(list);
      root.appendChild(h('button', { type: 'button', class: 'ghost block mt1', onClick: function () { manual = manual || { name: '', tier: 3, hz: 60, inch: 6.5, ram: 0, source: 'manual' }; mode = 'manual'; render(); } },
        J.icon('plus', 's'), 'Meu modelo não está na lista'));

      function drawList() {
        J.empty(list);
        var res = E.search(q, group || 'all');
        if (!group && !q) {
          list.appendChild(h('div', { class: 'dp-hint' }, h('b', null, E.count() + ' modelos cadastrados'), 'Escolha a marca acima ou digite o nome do modelo.'));
          return;
        }
        if (!res.length) {
          list.appendChild(h('div', { class: 'empty' }, h('b', null, 'Nenhum modelo encontrado'), 'Confira a escrita ou use "Meu modelo não está na lista" para informar os dados do seu aparelho.'));
          return;
        }
        var cut = res.slice(0, shown), lastSeries = null;
        cut.forEach(function (d) {
          if (!q && d.series && d.series !== lastSeries) { lastSeries = d.series; list.appendChild(h('div', { class: 'dp-series' }, d.series)); }
          var row = h('button', { type: 'button', class: 'dp-row', onClick: function () { choose(E.stateFromDb(d)); } },
            h('span', { class: 'dp-name' }, (q || group === 'all' || !group ? d.brand !== 'Meus aparelhos' && d.name.toLowerCase().indexOf(d.brand.toLowerCase()) < 0 ? d.brand + ' ' : '' : '') + d.name),
            h('span', { class: 'dp-meta' }, d.hz + ' Hz · ' + fmtInch(d.inch) + '" · ' + (d.ram.length ? d.ram.join('/') + ' GB' : 'RAM ?')),
            tierTicks(d.tier));
          list.appendChild(row);
        });
        if (res.length > shown) {
          list.appendChild(h('button', { type: 'button', class: 'ghost block mt1', onClick: function () { shown += 60; drawList(); } }, 'Mostrar mais (' + (res.length - shown) + ')'));
        } else if (res.length > 12) list.appendChild(h('p', { class: 'note dim center-t' }, res.length + ' modelos'));
      }
      var onType = J.debounce(function () { q = searchIn.value; shown = 60; clr.classList.toggle('hide', !q); drawList(); }, 120);
      searchIn.addEventListener('input', onType);
      drawList();
    }

    function renderSelected() {
      var srcLabel = { db: 'Modelo da base', custom: 'Meu aparelho', manual: 'Dados informados por você', detected: 'Detectado + conferido por você', generic: 'Genérico' }[st.source] || 'Modelo da base';
      root.appendChild(h('div', { class: 'dp-sel brk' },
        h('div', { class: 'row between' },
          h('div', { class: 'grow' }, h('div', { class: 'kicker' }, h('b', null, '■ '), srcLabel), h('h3', { class: 'dp-title' }, st.name)),
          h('button', { type: 'button', class: 'ghost sm', onClick: function () { mode = 'pick'; render(); } }, 'Trocar')),
        h('div', { class: 'dp-specs' },
          h('span', { class: 'badge' }, D.TIER_LABELS[st.tier]), h('span', { class: 'badge' }, fmtInch(st.inch) + '"'), h('span', { class: 'badge' }, (st.maxHz || st.hz) + ' Hz máx.'),
          st.android ? h('span', { class: 'badge' }, 'Android ' + st.android) : null),
        st.source === 'db' ? h('p', { class: 'note dim' }, 'Nível, tela e Hz do modelo são aproximados. Corrija abaixo se o seu aparelho for diferente.') : null,
        basicFields(function () { return st; }, function (p) { commit(p); }, true),
        ext ? field('Versão do Android', h('select', { class: 'sel', 'aria-label': 'Versão do Android', onChange: function (e) { commit({ android: +e.target.value || 0 }); } },
          [h('option', { value: '0' }, 'Não sei')].concat(ANDROIDS.map(function (v) { return h('option', { value: v, selected: st.android === v }, 'Android ' + v); }))),
          st.android ? null : 'Necessária para liberar os comandos certos. Em Configurações > Sobre o telefone.') : null,
        h('button', { type: 'button', class: 'ghost block', 'aria-expanded': adv ? 'true' : 'false', onClick: function () { adv = !adv; render(); } }, J.icon('sliders', 's'), adv ? 'Ocultar ficha técnica' : 'Ficha técnica e ajustes'),
        adv ? h('div', { class: 'dp-adv' },
          field('Nível de desempenho', h('div', { class: 'seg wrap' }, [1, 2, 3, 4, 5].map(function (n) { return h('button', { type: 'button', class: st.tier === n ? 'on' : '', onClick: function () { commit({ tier: n }); } }, D.TIER_LABELS[n]); })), D.TIER_HELP[st.tier]),
          field('Tamanho da tela (polegadas)', h('input', { class: 'in', type: 'number', inputmode: 'decimal', min: 3, max: 14, step: 0.1, value: st.inch, 'aria-label': 'Tamanho da tela em polegadas', onChange: function (e) { var v = parseFloat(e.target.value); if (v >= 3 && v <= 14) commit({ inch: Math.round(v * 10) / 10 }); } })),
          techFields(function () { return st; }, function (p) { commit(p); })) : null,
        (st.source === 'manual' || st.source === 'detected') ? h('button', { type: 'button', class: 'ghost block', onClick: function () { E.addCustomDevice(st); J.toast('Guardado em "Meus aparelhos"', 'ok'); } }, J.icon('bookmark', 's'), 'Guardar em Meus aparelhos') : null
      ));
    }

    function renderManual() {
      var m = manual || (manual = { name: '', tier: 3, hz: 60, inch: 6.5, ram: 0, source: 'manual' });
      var form = h('form', { class: 'dp-form brk', novalidate: true, onSubmit: function (e) {
        e.preventDefault();
        var s = E.stateManual(m);
        s.source = m.source === 'detected' ? 'detected' : 'manual';
        ['android', 'cpu', 'cpuFamily', 'gpu', 'resId', 'resLabel', 'aspect', 'resDetected', 'aspectDetected', 'det'].forEach(function (k) { if (m[k] != null) s[k] = m[k]; });
        s.maxHz = Math.max(s.hz, s.maxHz || 0);
        if (form.querySelector('#dp-save-custom') && form.querySelector('#dp-save-custom').checked) E.addCustomDevice(s);
        manual = null; choose(s);
      } });
      form.appendChild(h('div', { class: 'kicker' }, h('b', null, '■ '), 'Informe os dados do aparelho'));
      form.appendChild(h('p', { class: 'note' }, 'Com seus dados, a recomendação sai como ', h('b', null, 'estimativa'), '. Quanto mais certo estiver o que você informar, melhor.'));
      form.appendChild(field('Nome do aparelho', h('input', { class: 'in', type: 'text', maxlength: 40, placeholder: 'ex.: Meu celular', value: m.name, 'aria-label': 'Nome do aparelho', onInput: function (e) { m.name = e.target.value; } })));
      var ramBox = h('div'); var hzBox = h('div'), tierBox = h('div');
      function paintMan() {
        J.empty(ramBox); J.empty(hzBox); J.empty(tierBox);
        ramBox.appendChild(field('Memória RAM', chipRow([1, 2, 3, 4, 6, 8, 12, 16].map(function (n) { return { v: n, l: n + ' GB' }; }).concat([{ v: 0, l: 'Não sei' }]), m.ram || 0, function (v) { m.ram = +v; paintMan(); }),
          m.ramHint ? 'O navegador informa cerca de ' + m.ramHint + ' GB (valor aproximado, limitado a 8).' : null));
        hzBox.appendChild(field('Taxa de atualização', chipRow([60, 90, 120, 144, 165].map(function (n) { return { v: n, l: n + ' Hz' }; }), m.hz, function (v) { m.hz = +v; paintMan(); }),
          m.det && m.det.hz ? 'Medido agora: ' + m.det.hz + ' Hz (pode ser menor que o máximo se o modo economia estiver ativo).' : 'Se não souber, deixe 60 Hz.'));
        tierBox.appendChild(field('Desempenho do aparelho', h('div', { class: 'seg wrap' }, [1, 2, 3, 4, 5].map(function (n) { return h('button', { type: 'button', class: m.tier === n ? 'on' : '', onClick: function () { m.tier = n; paintMan(); } }, D.TIER_LABELS[n]); })), D.TIER_HELP[m.tier]));
      }
      paintMan();
      form.appendChild(ramBox); form.appendChild(hzBox);
      form.appendChild(field('Tamanho da tela (polegadas)', h('input', { class: 'in', type: 'number', inputmode: 'decimal', min: 3, max: 14, step: 0.1, value: m.inch, 'aria-label': 'Tamanho da tela', onInput: function (e) { var v = parseFloat(e.target.value); if (v >= 3 && v <= 14) m.inch = Math.round(v * 10) / 10; } }),
        'Está na ficha do aparelho ou na caixa. Celulares comuns ficam entre 6,0" e 6,8".'));
      form.appendChild(tierBox);
      if (ext) form.appendChild(techFields(function () { return m; }, function (p) { Object.assign(m, p); }));
      form.appendChild(h('label', { class: 'row chk' }, h('input', { type: 'checkbox', id: 'dp-save-custom' }), h('span', null, 'Guardar em "Meus aparelhos"')));
      form.appendChild(h('div', { class: 'row' },
        h('button', { type: 'button', class: 'ghost', onClick: function () { mode = st ? 'selected' : 'pick'; manual = null; render(); } }, 'Voltar'),
        h('button', { type: 'submit', class: 'btn grow' }, 'Usar estes dados')));
      root.appendChild(form);
    }

    function render() {
      J.empty(root);
      if (mode === 'selected' && st) renderSelected();
      else if (mode === 'manual') renderManual();
      else renderPick();
    }
    function JS_$$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    render();

    return {
      get: function () { return st; },
      set: function (s) { st = s; mode = s ? 'selected' : 'pick'; render(); },
      detect: function () { runDetect(); },
      el: root
    };
  };

  /* Barra compacta "Aparelho: X · alterar", para páginas que só precisam do aparelho já escolhido */
  J.ui.deviceBar = function (host, opts) {
    opts = opts || {};
    var bar = h('div', { class: 'dbar' });
    host.appendChild(bar);
    var state = E.lastState();
    function paint() {
      J.empty(bar);
      bar.appendChild(J.icon('phone'));
      bar.appendChild(h('div', { class: 'grow' },
        h('div', { class: 'kicker' }, 'Aparelho'),
        h('div', { class: 'dbar-n' }, state ? E.label(state) : 'Nenhum escolhido'),
        state && state.estimated ? h('div', { class: 'note dim' }, 'dados estimados') : null));
      bar.appendChild(h('button', { type: 'button', class: 'ghost sm', onClick: open }, state ? 'Alterar' : 'Escolher'));
    }
    function open() {
      var body = h('div'), dirty = false;
      J.sheet({ title: 'Seu aparelho', body: body, actions: [{ label: 'Pronto', kind: 'primary' }], onClose: function () { if (dirty && opts.onChange) opts.onChange(state); } });
      J.ui.devicePicker(body, { extended: !!opts.extended, value: state, onChange: function (s) { state = s; dirty = true; paint(); } });
    }
    paint();
    return { get: function () { return state; }, set: function (s) { state = s; paint(); }, open: open };
  };
})();
