/* MOTOR — base de aparelhos, busca, geração de sensibilidade e recomendação de botão de tiro.
 * Tudo é determinístico: as mesmas escolhas geram sempre o mesmo resultado, e cada valor pode
 * ser explicado ("como chegamos nesses valores"). Nada aqui é aleatório.
 */
(function () {
  'use strict';
  var J = window.JS, D = J.data, E = J.engine;
  var clamp = J.clamp;

  var MAIN = ['Samsung', 'Motorola', 'Xiaomi', 'Redmi', 'POCO', 'Apple', 'Realme', 'OPPO', 'Vivo', 'OnePlus', 'Honor', 'Huawei',
    'ASUS', 'ROG Phone', 'Infinix', 'Tecno', 'Lenovo', 'ZTE', 'Nubia', 'Sony', 'Google Pixel', 'LG', 'Nokia'];
  var GROUP_OF = { iQOO: 'Vivo' };
  var GROUP_LABEL = { Apple: 'iPhone', 'Google Pixel': 'Pixel', 'ROG Phone': 'ROG Phone', Nubia: 'Nubia / Red Magic' };
  var db = null, byGroup = null;

  function slug(s) { return J.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function compact(s) { return s.replace(/[^a-z0-9]/g, ''); }

  /* ---------------------------------------------------------------- base */
  E.buildDb = function () {
    if (db) return db;
    var out = [], seen = {}, bad = 0;
    (J.dbRaw || []).forEach(function (entry) {
      var series = '';
      String(entry.text).split('\n').forEach(function (line) {
        line = line.trim();
        if (!line) return;
        if (line.charAt(0) === '#') { series = line.slice(1).trim(); return; }
        var p = line.split('|');
        var name = (p[0] || '').trim(), tier = +p[1], hz = +p[2], inch = +p[3];
        if (!name || !(tier >= 1 && tier <= 5) || !(hz >= 30 && hz <= 360) || !(inch >= 3 && inch <= 14)) { bad++; return; }
        var ram = (p[4] || '').split('/').map(Number).filter(function (n) { return n > 0; });
        var alias = (p[5] || '').split(';').map(function (s) { return s.trim(); }).filter(Boolean);
        var group = entry.group || GROUP_OF[entry.brand] || (MAIN.indexOf(entry.brand) > -1 ? entry.brand : 'Outras');
        var id = slug(entry.brand + ' ' + name);
        if (seen[id]) { seen[id]++; id += '-' + seen[id]; } else seen[id] = 1;
        var hay = J.norm(entry.brand + ' ' + name + ' ' + alias.join(' '));
        out.push({ id: id, brand: entry.brand, group: group, series: series, name: name, tier: tier, hz: hz, inch: inch, ram: ram, alias: alias,
          n: J.norm(name), hay: hay, hayc: compact(hay) });
      });
    });
    if (bad) console.warn('Base de aparelhos: ' + bad + ' linha(s) ignorada(s) por formato inválido');
    db = out; byGroup = {};
    out.forEach(function (d) { (byGroup[d.group] = byGroup[d.group] || []).push(d); });
    return db;
  };
  E.count = function () { return E.buildDb().length; };
  E.groups = function () {
    E.buildDb();
    var list = MAIN.concat(['Outras']).filter(function (g) { return byGroup[g] && byGroup[g].length; });
    return list.map(function (g) { return { id: g, label: GROUP_LABEL[g] || g, n: byGroup[g].length }; });
  };

  /* Aparelhos criados pelo usuário (estrutura para crescer sem mexer no código) */
  E.customDevices = function () { return J.store.get('devices.custom', []); };
  E.addCustomDevice = function (state) {
    var list = E.customDevices().filter(function (d) { return d.id !== state.id; });
    list.unshift(Object.assign({}, state, { source: 'custom' }));
    J.store.set('devices.custom', list.slice(0, 40));
  };
  E.removeCustomDevice = function (id) { J.store.set('devices.custom', E.customDevices().filter(function (d) { return d.id !== id; })); };

  function customAsDb(c) {
    var hay = J.norm('meus aparelhos ' + c.name);
    return { id: c.id, brand: 'Meus aparelhos', group: 'Meus', series: 'Meus aparelhos', name: c.name, tier: c.baseTier || c.tier, hz: c.maxHz || c.hz, inch: c.inch,
      ram: c.ramOptions && c.ramOptions.length ? c.ramOptions : (c.ram ? [c.ram] : []), alias: [], n: J.norm(c.name), hay: hay, hayc: compact(hay), custom: true };
  }

  /* ---------------------------------------------------------------- busca */
  E.search = function (q, group) {
    var all = E.buildDb(), list;
    var nq = J.norm(q || '').trim();
    if (group === 'Meus') list = E.customDevices().map(customAsDb);
    else {
      list = (group && group !== 'all') ? (byGroup[group] || []) : all;
      if (nq) list = E.customDevices().map(customAsDb).concat(list);
    }
    if (!nq) return list.slice();
    var toks = nq.split(/\s+/).filter(Boolean), cq = compact(nq), res = [];
    list.forEach(function (d) {
      var s = 0;
      if (d.n === nq) s = 100;
      else if (d.n.indexOf(nq) === 0) s = 85;
      else if (toks.every(function (t) { return d.hay.indexOf(t) > -1; })) {
        s = toks.every(function (t) { return (' ' + d.hay).indexOf(' ' + t) > -1; }) ? 65 : 45;
      } else if (cq.length >= 2 && d.hayc.indexOf(cq) > -1) s = 35;
      if (s) res.push({ d: d, s: s - d.name.length * 0.01 });
    });
    res.sort(function (a, b) { return b.s - a.s; });
    return res.map(function (r) { return r.d; });
  };
  E.findByModelCode = function (model) {
    if (!model) return null;
    var m = String(model).toUpperCase().trim(), nm = J.norm(model).trim();
    var best = null;
    E.buildDb().forEach(function (d) {
      d.alias.forEach(function (a) { if (m.indexOf(a.toUpperCase()) === 0 && (!best || a.length > best.len)) best = { d: d, len: a.length }; });
    });
    if (best) return best.d;
    var hit = E.buildDb().filter(function (d) { return d.n === nm || d.n === J.norm(d.brand + ' ' + model); });
    return hit[0] || null;
  };
  E.hzOptions = function (max) {
    var base = [60, 90, 120, 144, 165, 180, 240], o = base.filter(function (x) { return x <= max; });
    if (o.indexOf(max) < 0) o.push(max);
    return o.sort(function (a, b) { return a - b; });
  };

  /* ------------------------------------------------- estado do aparelho */
  E.stateFromDb = function (d) {
    return { id: d.id, name: d.name, brand: d.brand, source: d.custom ? 'custom' : 'db', baseTier: d.tier, tier: d.tier, hz: d.hz, maxHz: d.hz,
      inch: d.inch, ram: d.ram.length === 1 ? d.ram[0] : 0, ramOptions: d.ram.slice(), estimated: false };
  };
  E.stateManual = function (o) {
    var tier = clamp(+o.tier || 3, 1, 5);
    return { id: o.id || 'manual-' + J.hash(o.name + o.hz + o.inch + o.ram), name: o.name || 'Meu aparelho', brand: '', source: 'manual', baseTier: tier, tier: tier,
      hz: +o.hz || 60, maxHz: +o.hz || 60, inch: +o.inch || 6.5, ram: +o.ram || 0, ramOptions: o.ram ? [+o.ram] : [], estimated: true };
  };
  E.defaultState = function () {
    return { id: 'generico', name: 'Aparelho intermediário (genérico)', brand: '', source: 'generic', baseTier: 3, tier: 3, hz: 90, maxHz: 90, inch: 6.5, ram: 0, ramOptions: [], estimated: true };
  };
  E.lastState = function () { return J.store.get('device.last', null); };
  E.saveState = function (st) { J.store.set('device.last', st); J.bus.emit('device', st); };
  E.label = function (st) {
    if (!st) return '';
    return st.name + ' · ' + st.hz + ' Hz' + (st.ram ? ' · ' + st.ram + ' GB' : '');
  };
  E.effectiveTier = function (st) {
    var t = st.tier || 3, r = st.ram || 0;
    if (r && r <= 2) t -= 2; else if (r && r <= 3) t -= 1;
    return clamp(t, 1, 5);
  };

  /* ------------------------------------------------------------ sensibilidade */
  function styleOffsets(style, level) {
    if (style !== 'custom') return D.STYLES[style].off;
    var A = D.CUSTOM_ANCHORS, L = clamp(+level || 5, 1, 10);
    for (var i = 0; i < A.length - 1; i++) {
      var a = A[i], b = A[i + 1];
      if (L <= b[0]) {
        var t = (L - a[0]) / (b[0] - a[0]), oa = D.STYLES[a[1]].off, ob = D.STYLES[b[1]].off;
        return oa.map(function (x, j) { return x + (ob[j] - x) * t; });
      }
    }
    return D.STYLES[A[A.length - 1][1]].off;
  }
  function interp(pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      if (x <= pts[i + 1][0]) { var t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; }
    }
    return pts[pts.length - 1][1];
  }
  E.deviceAdjust = function (st) {
    var t = E.effectiveTier(st);
    var tierAdj = [0, 5, 3, 0, -2, -3][t];
    var hzAdj = interp([[60, 3], [90, 0], [120, -2], [144, -3], [165, -4], [240, -5]], st.hz || 60);
    var sizeAdj = clamp((6.4 - (st.inch || 6.4)) * 4, -5, 5);
    return { tier: t, tierAdj: tierAdj, hzAdj: hzAdj, sizeAdj: sizeAdj, total: clamp(tierAdj + hzAdj + sizeAdj, -9, 9) };
  };

  /* input: { device, mode:'ranked'|'x1'|'all', purpose, style, player, level, variant } */
  E.generateSensi = function (inp) {
    var st = inp.device || E.defaultState();
    var mode = D.PURPOSES[inp.mode] ? inp.mode : 'ranked';
    var purposes = D.PURPOSES[mode].items;
    var purposeKey = purposes[inp.purpose] ? inp.purpose : Object.keys(purposes)[0];
    var P = purposes[purposeKey];
    var styleKey = D.STYLES[inp.style] ? inp.style : 'equil';
    var playerKey = D.PLAYERS[inp.player] ? inp.player : 'equil';
    var vIdx = ((inp.variant || 0) % D.VARIANTS.length + D.VARIANTS.length) % D.VARIANTS.length;
    var V = D.VARIANTS[vIdx];
    var sOff = styleOffsets(styleKey, inp.level), pOff = D.PLAYERS[playerKey].off, uOff = P.off;
    var dev = E.deviceAdjust(st);
    var vals = {}, raw = [], clamped = false;
    D.FIELDS.forEach(function (f, i) {
      var devPart = dev.total * f.w;
      var v = D.BASE[i] + sOff[i] + pOff[i] + uOff[i] + devPart + V.off[i];
      raw.push(v);
    });
    var out = raw.map(function (v) { var r = Math.round(clamp(v, 20, 100)); if (r !== Math.round(v)) clamped = true; return r; });
    /* mais zoom = sensibilidade menor ou igual */
    if (out[2] > out[1]) out[2] = out[1];
    if (out[3] > out[2]) out[3] = out[2];
    if (out[4] > out[3]) out[4] = out[3];
    D.FIELDS.forEach(function (f, i) { vals[f.k] = out[i]; });

    var parts = [{ label: 'Ponto de partida (equilibrado)', v: D.BASE[0], base: true }];
    parts.push({ label: 'Velocidade: ' + D.STYLES[styleKey].label + (styleKey === 'custom' ? ' (nível ' + (inp.level || 5) + ')' : ''), v: sOff[0] });
    parts.push({ label: 'Estilo de jogo: ' + D.PLAYERS[playerKey].label, v: pOff[0] });
    parts.push({ label: 'Finalidade: ' + P.label, v: uOff[0] });
    parts.push({ label: 'Desempenho do aparelho (nível ' + dev.tier + ' de 5)', v: dev.tierAdj });
    parts.push({ label: 'Taxa de atualização (' + st.hz + ' Hz)', v: dev.hzAdj });
    parts.push({ label: 'Tamanho da tela (' + String(st.inch).replace('.', ',') + '")', v: dev.sizeAdj });
    if (vIdx) parts.push({ label: 'Variação: ' + V.name, v: V.off[0] });
    parts.forEach(function (p) { p.v = Math.round(p.v * 10) / 10; });

    return {
      values: vals,
      parts: parts,
      clamped: clamped,
      variant: vIdx,
      variantName: V.name,
      meta: {
        device: st.name, hz: st.hz, ram: st.ram || 0, tier: dev.tier, inch: st.inch, source: st.source,
        mode: mode, modeLabel: D.PURPOSES[mode].label, purpose: purposeKey, purposeLabel: P.label,
        style: styleKey, styleLabel: D.STYLES[styleKey].label, player: playerKey, playerLabel: D.PLAYERS[playerKey].label, level: +inp.level || 5
      },
      input: { mode: mode, purpose: purposeKey, style: styleKey, player: playerKey, level: +inp.level || 5, variant: vIdx }
    };
  };
  E.sensiTitle = function (res) { return res.meta.device + ' · ' + res.meta.modeLabel + ' — ' + res.meta.purposeLabel; };
  E.sensiSub = function (res) { return res.meta.styleLabel + ' · ' + res.variantName; };
  E.sensiLines = function (vals) {
    return D.FIELDS.map(function (f) { return f.l + ': ' + vals[f.k]; });
  };
  E.sensiText = function (res, vals) {
    vals = vals || res.values;
    var m = res.meta;
    return ['JHÔNATA SENSI',
      'Aparelho: ' + m.device + ' (' + m.hz + ' Hz' + (m.ram ? ', ' + m.ram + ' GB' : '') + ')',
      'Tipo: ' + m.modeLabel + ' · ' + m.purposeLabel + ' · ' + m.styleLabel,
      'Variação: ' + res.variantName,
      ''].concat(E.sensiLines(vals)).concat(['', 'Recomendação estimada. Teste no treino e ajuste de 2 em 2 pontos.']).join('\n');
  };
  E.diffVals = function (a, b) {
    return D.FIELDS.map(function (f) { return { k: f.k, l: f.l, a: a[f.k], b: b[f.k], d: b[f.k] - a[f.k] }; });
  };

  /* ------------------------------------------------- botão de tiro (HUD) */
  var DEFAULT_PCT = 18; /* diâmetro do botão "100%" na prévia = 18% da altura da tela */
  E.HUD_DEFAULT_PCT = DEFAULT_PCT;
  E.screenPhysical = function (inch, aspect) {
    var Hin = inch / Math.sqrt(1 + aspect * aspect);
    return { Hmm: Hin * 25.4, Wmm: Hin * aspect * 25.4 };
  };
  /* inp: { inch, aspect, fingers, mode:'x1'|'rank'|'cs'|'custom', move:'solto'|'padrao'|'contido', pull:'up'|'short'|'tap' } */
  E.hudRecommend = function (inp) {
    var inch = inp.inch || 6.5, aspect = inp.aspect || 2.22;
    var ph = E.screenPhysical(inch, aspect);
    var fingers = inp.fingers || 3;
    var presetKey = { 2: 'f2', 3: 'f3', 4: 'f4' }[fingers] || 'f3';
    if (inp.mode === 'x1') presetKey = 'x1'; else if (inp.mode === 'cs') presetKey = 'cs';
    var preset = D.HUD_PRESETS[presetKey];
    var targetMm = { 2: 13.5, 3: 12, 4: 11 }[fingers] || 12;
    targetMm += { x1: 0.5, cs: 0.3, rank: 0, custom: 0 }[inp.mode] || 0;
    targetMm += { up: 1, short: 0, tap: -0.8 }[inp.pull || 'short'];
    var mm = clamp(Math.round(targetMm * 10) / 10, 9, 16.5);
    var pct = mm / ph.Hmm * 100;
    var size1 = Math.round(clamp(pct / DEFAULT_PCT * 100, 60, 170));
    var sizes = { fire1: size1, fire2: Math.round(size1 * 0.85), fire3: Math.round(size1 * 0.75) };
    var pullY = { up: 0.04, short: 0, tap: -0.05 }[inp.pull || 'short'];
    var b = JSON.parse(JSON.stringify(preset.b));
    ['fire1', 'fire2', 'fire3'].forEach(function (k) { b[k].size = sizes[k]; });
    b.fire1.y = clamp(b.fire1.y + pullY, 0.35, 0.85);
    if (inp.move === 'solto') b.fire1.x = clamp(b.fire1.x + 0.01, 0.5, 0.95);
    if (inp.move === 'contido') b.fire1.x = clamp(b.fire1.x - 0.01, 0.5, 0.95);
    var op = inp.pull === 'tap' ? 100 : 92;
    ['fire1', 'fire2', 'fire3'].forEach(function (k) { b[k].op = op; });
    E.hudClamp(b, aspect);
    var notes = [];
    notes.push('Tela de ' + String(inch).replace('.', ',') + '" em ' + (aspect >= 2 ? '20:9' : aspect >= 1.7 ? '16:9' : '16:10') + ': altura de uns ' + Math.round(ph.Hmm) + ' mm quando o celular está deitado.');
    notes.push('Botão principal com cerca de ' + String(mm).replace('.', ',') + ' mm de diâmetro: dentro da faixa confortável para a ponta do polegar.');
    if (inp.pull === 'up') notes.push('Para puxar capa, o botão ficou um pouco mais baixo e maior, deixando espaço de arrasto acima dele.');
    if (inp.pull === 'tap') notes.push('Sem puxada, o botão fica mais alto e um pouco menor: você só toca, não arrasta.');
    if (fingers >= 3) notes.push('O botão de tiro da esquerda fica na altura do indicador esquerdo, acima do joystick.');
    if (fingers === 4) notes.push('No 4 dedos, o terceiro botão fica no alto, perto do indicador direito.');
    return { preset: presetKey, fingers: fingers, mm: mm, pctH: Math.round(pct * 10) / 10, sizes: sizes, b: b, op: op, phys: ph, notes: notes, aspect: aspect, inch: inch };
  };
  /* mantém cada botão inteiro dentro da tela */
  E.hudClamp = function (b, aspect) {
    Object.keys(b).forEach(function (k) {
      var h = (b[k].size / 100) * (DEFAULT_PCT / 100);   /* diâmetro como fração da altura */
      var rx = h / (2 * aspect), ry = h / 2, m = 0.012;
      b[k].x = clamp(b[k].x, rx + m, 1 - rx - m);
      b[k].y = clamp(b[k].y, ry + m, 1 - ry - m);
    });
    return b;
  };
  E.hudInstructions = function (cfg, devName) {
    var lines = ['JHÔNATA SENSI — botão de tiro' + (devName ? ' (' + devName + ')' : ''), ''];
    var names = { fire1: 'Botão de tiro principal (direita)', fire2: 'Botão de tiro esquerdo', fire3: 'Botão de tiro extra (alto, direita)' };
    Object.keys(names).forEach(function (k) {
      var b = cfg.b[k]; if (!b || !b.on) return;
      lines.push(names[k] + ':');
      lines.push('  Tamanho: ' + b.size + '%   Transparência/Opacidade: ' + b.op + '%');
      lines.push('  Posição: ' + (b.x >= 0.5 ? 'a ' + Math.round((1 - b.x) * 100) + '% da borda direita' : 'a ' + Math.round(b.x * 100) + '% da borda esquerda') +
        ' e ' + Math.round((1 - b.y) * 100) + '% acima da borda inferior');
    });
    lines.push('', 'Como aplicar no jogo:',
      '1. Abra o Free Fire e entre em Configurações (engrenagem).',
      '2. Procure a opção de personalizar o HUD/controles (o nome pode variar por versão).',
      '3. Toque no botão de tiro, arraste até a posição e ajuste tamanho e transparência.',
      '4. Salve e teste no treino.',
      '', 'Este app mostra uma prévia e recomenda valores. Ele não altera o HUD dentro do jogo.');
    return lines.join('\n');
  };
})();
