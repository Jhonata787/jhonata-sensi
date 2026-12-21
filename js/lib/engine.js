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

  /* ------------------------------------------------------------ sensibilidade
   * SÓ PARA O FREE FIRE · escala 0–200 (a escala do próprio jogo).
   * O cálculo roda em etapas (D.STEPS). Cada etapa faz uma parte real da conta e a tela de
   * processamento mostra exatamente essas etapas, na ordem em que acontecem.
   * Cada campo (Geral, Ponto Vermelho, 2x, 4x, AWM, Olhadinha) tem lógica própria — não é uma
   * tabela fixa deslocada. Tudo é determinístico e explicável. Nada aqui é valor oficial.
   */
  var SMIN = D.SCALE.min, SMAX = D.SCALE.max;
  function r1(x) { return Math.round(x * 10) / 10; }
  function pt(x) { return String(r1(x)).replace('.', ','); }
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

  /* 1) identificação: o que sabemos do aparelho e de onde veio cada dado */
  function brandOf(n) {
    if (/apple|iphone/.test(n)) return 'apple';
    if (/samsung|galaxy/.test(n)) return 'samsung';
    if (/xiaomi|redmi|poco/.test(n)) return 'xiaomi';
    if (/motorola|\bmoto\b/.test(n)) return 'motorola';
    if (/realme|tecno|infinix|itel/.test(n)) return 'realme';
    return '';
  }
  E.identify = function (st) {
    st = st || E.defaultState();
    var n = J.norm((st.brand || '') + ' ' + (st.name || ''));
    var src = st.source === 'generic' ? 'est' : st.source === 'manual' ? 'user' : 'base';
    var tier = E.effectiveTier(st), hz = st.hz || 60, inch = st.inch || 6.5, ram = st.ram || 0;
    return {
      name: st.name, source: st.source, tier: tier, hz: hz, inch: inch, ram: ram, brand: brandOf(n), gaming: D.GAMING_RX.test(n), tablet: inch >= 7.8,
      data: [
        { l: 'Taxa de atualização', v: hz + ' Hz', src: src },
        { l: 'Tamanho da tela', v: String(inch).replace('.', ',') + ' pol', src: src },
        { l: 'Memória RAM', v: ram ? ram + ' GB' : 'não informada', src: ram ? src : 'unk' },
        { l: 'Desempenho do processador', v: 'nível ' + tier + ' de 5 (classe, não o chip exato)', src: src === 'user' ? 'user' : 'est' },
        { l: 'Resolução da tela', v: 'estimada pelo nível e pelo tamanho', src: 'est' },
        { l: 'Resposta ao toque', v: 'estimada pela tela e pelo nível', src: 'est' }
      ]
    };
  };
  /* 2) resposta ao toque e densidade da tela (estimadas) */
  E.touchProfile = function (id) {
    var touch = clamp(0.28 + 0.07 * id.tier + interp([[60, 0], [90, 0.1], [120, 0.2], [144, 0.25], [165, 0.28], [240, 0.32]], id.hz) + (id.gaming ? 0.08 : 0) + (id.brand === 'apple' ? 0.06 : 0), 0.2, 0.98);
    var shortPx = id.tablet ? 1200 : id.brand === 'apple' ? 1170 : id.tier <= 2 ? 720 : id.tier === 3 ? (id.hz <= 60 ? 720 : 1080) : id.tier === 4 ? 1080 : 1200;
    var ppi = shortPx * Math.sqrt(1 + Math.pow(id.tablet ? 1.6 : 2.17, 2)) / id.inch;
    return { touch: touch, shortPx: shortPx, ppi: ppi };
  };
  /* 3) desempenho e estabilidade esperada na partida */
  E.perfProfile = function (id) {
    var perf = clamp([0, 14, 32, 52, 72, 90][id.tier] + (id.ram >= 12 ? 7 : id.ram >= 8 ? 4 : id.ram >= 6 ? 2 : 0) + (id.gaming ? 4 : 0), 5, 98);
    var fps = Math.min(id.hz, [0, 40, 60, 60, 90, 120][id.tier]);
    var mismatch = clamp(1 - fps / id.hz, 0, 1);
    var stab = clamp(0.28 + perf * 0.0065 - 0.12 * mismatch + (id.gaming ? 0.03 : 0), 0.2, 0.98);
    return { perf: perf, fps: fps, stab: stab };
  };
  /* efeito de cada fator do aparelho (em pontos da escala 0–200, para o campo Geral; cada campo usa seu peso) */
  function devEffects(id, tp, pp) {
    return {
      smooth: interp([[30, 12], [45, 8], [60, 5], [90, 0], [120, -6], [144, -9], [240, -12]], pp.fps),
      touch: (0.55 - tp.touch) * 24,
      dens: clamp(-16 * Math.log(tp.ppi / 400) / Math.LN2, -10, 10),
      instab: pp.stab < 0.8 ? -(0.8 - pp.stab) * 30 : (pp.stab - 0.8) * 20
    };
  }
  /* perfil completo do aparelho (usado também para mostrar "dados usados") */
  E.profile = function (st) {
    var id = E.identify(st), tp = E.touchProfile(id), pp = E.perfProfile(id);
    return { id: id, touch: tp.touch, shortPx: tp.shortPx, ppi: tp.ppi, perf: pp.perf, fps: pp.fps, stab: pp.stab, fx: devEffects(id, tp, pp) };
  };

  /* input: { device, mode:'ranked'|'x1'|'all', purpose, style, player, level, variant }
   * devolve { steps:[{id, phrase, w, fields, run()}], ctx, result() } — rodar todos os passos e chamar result() */
  E.start = function (inp) {
    inp = inp || {};
    var st = inp.device || E.defaultState();
    var mode = D.PURPOSES[inp.mode] ? inp.mode : 'ranked';
    var purposes = D.PURPOSES[mode].items;
    var purposeKey = purposes[inp.purpose] ? inp.purpose : Object.keys(purposes)[0];
    var P = purposes[purposeKey];
    var styleKey = D.STYLES[inp.style] ? inp.style : 'equil';
    var playerKey = D.PLAYERS[inp.player] ? inp.player : 'equil';
    var nv = D.VARIANTS.length, vIdx = (((inp.variant || 0) % nv) + nv) % nv, V = D.VARIANTS[vIdx];
    var sOff = styleOffsets(styleKey, inp.level), pOff = D.PLAYERS[playerKey].off, uOff = P.off;
    var C = { st: st, raw: [0, 0, 0, 0, 0, 0], out: null, ceil: [], soft: [], notes: {}, ran: {}, pv2: [0, 0, 0, 0, 0, 0] };
    var W = D.DEV_W;
    /* ATUALIZAÇÃO 2: modo de geração, DPI, estilo de jogo e calibração (tudo opcional; sem eles o resultado é o de antes) */
    var GM = (D.GEN && D.GEN[inp.gen]) || null, genKey = GM ? inp.gen : '';
    var gOff = GM ? GM.off : [0, 0, 0, 0, 0, 0], gain = GM ? GM.gain : { smooth: 1, touch: 1, instab: 1 };
    var ordGap = GM ? GM.ord : [4, 4, 8];
    var biasArr = D.FIELDS.map(function (f) { return clamp(+((inp.bias || {})[f.k]) || 0, -12, 12); });

    function neutral(i) { return D.ANCHOR[i] + D.CAPA_BIAS[i]; }
    function devSum(i) {
      var fx = C.fx, ins = (fx.instab > 0 && i > 1) ? 0 : fx.instab;
      return fx.smooth * W.smooth[i] * gain.smooth + fx.touch * W.touch[i] * gain.touch + fx.dens * W.dens[i] + ins * W.instab[i] * gain.instab;
    }
    function brandAdj(i) { return (D.BRAND_TREND[C.id.brand] || [0, 0, 0, 0, 0, 0])[i]; }
    function varAdj(i) { return V.off[i] * C.step; }
    function extra(i) { return gOff[i] + C.pv2[i] + biasArr[i]; }
    function indep(i) { return neutral(i) + sOff[i] + pOff[i] + uOff[i] + devSum(i) + brandAdj(i) + varAdj(i) + extra(i); }
    function ceilOf(i) { return D.CEIL[i] + (GM ? GM.ceilAdj[i] : 0) - (1 - C.pp.stab) * D.CEIL_OVERSHOOT[i] - Math.max(0, 0.55 - C.tp.touch) * D.CEIL_TOUCH[i]; }

    var steps = [];
    function add(id, fields, fn) {
      var def = D.STEPS.filter(function (x) { return x.id === id; })[0];
      steps.push({ id: id, phrase: def.phrase, w: def.w, fields: fields || [], run: function () { var d = fn(); C.ran[id] = true; return d; } });
    }

    add('identify', [], function () {
      C.id = E.identify(st);
      var origin = st.source === 'db' ? 'dados da base do app' : st.source === 'custom' ? 'aparelho salvo por você' : st.source === 'manual' ? 'dados informados por você' : 'aparelho genérico (estimado)';
      return C.id.name + ' · ' + C.id.hz + ' Hz' + (C.id.ram ? ' · ' + C.id.ram + ' GB' : '') + ' · ' + origin;
    });
    add('touch', [], function () {
      C.tp = E.touchProfile(C.id);
      return 'toque estimado ' + Math.round(C.tp.touch * 100) + '/100 · tela ~' + Math.round(C.tp.ppi) + ' ppi (estimada)';
    });
    add('perf', [], function () {
      C.pp = E.perfProfile(C.id);
      C.fx = devEffects(C.id, C.tp, C.pp);
      C.step = 2.2 + 1.6 * C.pp.stab;
      return 'desempenho nível ' + C.id.tier + '/5 · ~' + C.pp.fps + ' quadros/s · estabilidade ' + Math.round(C.pp.stab * 100) + '/100';
    });
    add('profile', [], function () {
      /* estilo de jogo (dedos e hábitos), DPI informado e calibração pessoal */
      var parts = [], i, fo = D.FINGERS && D.FINGERS[inp.fingers], tags = (inp.tags || []).filter(function (t) { return D.PLAYSTYLES && D.PLAYSTYLES[t]; });
      var dpi = +inp.dpi, dpiOk = dpi >= D.DPI.min && dpi <= D.DPI.max;
      C.dpiAdj = 0; C.dpiRef = 0;
      if (dpiOk) {
        C.dpiRef = Math.round(C.tp.ppi * 0.95);
        C.dpiAdj = clamp(3.2 * Math.log(dpi / C.dpiRef) / Math.LN2, -D.DPI.maxEffect, D.DPI.maxEffect);
      }
      C.fingerOff = fo ? fo.off.slice() : [0, 0, 0, 0, 0, 0];
      C.tagOff = [0, 0, 0, 0, 0, 0];
      tags.forEach(function (t) { D.PLAYSTYLES[t].off.forEach(function (v, j) { C.tagOff[j] += v; }); });
      for (i = 0; i < 6; i++) {
        C.tagOff[i] = clamp(C.tagOff[i], -8, 8);
        C.pv2[i] = C.fingerOff[i] + C.tagOff[i] + C.dpiAdj * D.DPI.weight[i];
      }
      if (fo) parts.push(fo.label);
      if (tags.length) parts.push(tags.length + (tags.length === 1 ? ' hábito' : ' hábitos'));
      parts.push(dpiOk ? 'DPI ' + dpi + ' (efeito estimado ' + (C.dpiAdj >= 0 ? '+' : '') + (Math.round(C.dpiAdj * 10) / 10) + ')' : 'DPI não informado');
      if (biasArr.some(function (b) { return b; })) parts.push('calibração pessoal aplicada');
      return parts.join(' · ');
    });
    add('geral', ['geral'], function () {
      C.raw[0] = indep(0);
      return (GM ? GM.label + ': ' : '') + 'Geral calculada: movimento da mira e puxada para subir capa';
    });
    add('redDot', ['redDot'], function () {
      var gap = GM ? GM.gap : (P.gap == null ? 6 : P.gap);
      C.gap = gap;
      C.raw[1] = 0.75 * indep(1) + 0.25 * (C.raw[0] + gap);
      return 'Ponto Vermelho acompanha a Geral com folga de ' + gap + ' (' + P.label + ')';
    });
    add('scopes', ['scope2x', 'scope4x', 'awm', 'look'], function () {
      var bl = GM ? GM.blend : 0.4;
      for (var i = 2; i <= 4; i++) C.raw[i] = (1 - bl) * indep(i) + bl * (GM ? GM.ratio[i] : D.ZOOM_RATIO[i]) * C.raw[1];
      C.raw[5] = indep(5);
      return '2x, 4x e AWM seguem o Ponto Vermelho; Olhadinha calculada à parte';
    });
    add('balance', [], function () {
      var hits = 0, out = C.raw.map(function (v, i) {
        var c = ceilOf(i), knee = c - 8, x = v;
        C.ceil[i] = c; C.soft[i] = false;
        if (x > knee) { x = knee + (x - knee) * 0.4; C.soft[i] = true; hits++; }
        return Math.max(D.FLOOR[i], Math.min(c, x));
      });
      /* mais zoom = sensibilidade menor (com folga entre os campos) */
      var ord = 0;
      if (out[2] > out[1] - ordGap[0]) { out[2] = out[1] - ordGap[0]; ord++; }
      if (out[3] > out[2] - ordGap[1]) { out[3] = out[2] - ordGap[1]; ord++; }
      if (out[4] > out[3] - ordGap[2]) { out[4] = out[3] - ordGap[2]; ord++; }
      if (GM && E.genPost) { var pr0 = out.join(); E.genPost(GM.post, out, C); if (out.join() !== pr0) ord++; }
      C.out = out.map(function (v) { return Math.round(clamp(v, SMIN, SMAX)); });
      C.hits = hits; C.ord = ord;
      return hits ? 'teto de segurança do aparelho aplicado em ' + hits + (hits === 1 ? ' campo' : ' campos') : 'nenhum campo passou do teto de segurança do aparelho';
    });
    add('capa', [], function () {
      var G = C.out[0], PV = C.out[1];
      var delta = G - (neutral(0) + devSum(0) + brandAdj(0));
      var pull = delta >= 10 ? 'rápida' : delta <= -6 ? 'controlada' : 'equilibrada';
      var margin = Math.min(C.ceil[0] - G, C.ceil[1] - PV);
      var marginL = margin >= 16 ? 'ampla' : margin >= 7 ? 'média' : 'curta';
      var ctrl = C.pp.stab >= 0.65 && C.tp.touch >= 0.6 ? 'firme' : C.pp.stab >= 0.5 ? 'boa' : 'sensível';
      C.capa = { pull: pull, margin: marginL, marginPts: Math.round(margin), control: ctrl, delta: Math.round(delta) };
      return 'puxada ' + pull + ' · margem de segurança ' + marginL;
    });
    add('final', ['geral', 'redDot', 'scope2x', 'scope4x', 'awm', 'look'], function () {
      C.done = true;
      return '6 valores prontos na escala 0–200 do Free Fire';
    });

    function result() {
      steps.forEach(function (s) { if (!C.ran[s.id]) s.run(); });
      var vals = {}, o = C.out;
      D.FIELDS.forEach(function (f, i) { vals[f.k] = o[i]; });
      var G = o[0], PV = o[1], pr = E.profile(st);
      var pct = function (a, b) { return Math.round(a / b * 100); };
      var notes = {
        geral: 'Puxada ' + C.capa.pull + ' para subir capa. Parte de ' + (D.ANCHOR[0] + D.CAPA_BIAS[0]) + ' (referência de capa) e é deslocada pelo seu aparelho (~' + C.pp.fps + ' quadros/s, toque estimado ' + Math.round(C.tp.touch * 100) + '/100) e pelas suas escolhas.',
        redDot: 'Controle de combate próximo: fica ' + (PV - G >= 0 ? PV - G + ' acima' : (G - PV) + ' abaixo') + ' da Geral (alvo da finalidade: ' + C.gap + '), para a capa subir parecido com a mira aberta e fechada.',
        scope2x: 'Equilíbrio entre velocidade e precisão: cerca de ' + pct(o[2], PV) + '% do Ponto Vermelho, com os ajustes do seu estilo.',
        scope4x: 'Controle em distância maior: cerca de ' + pct(o[3], PV) + '% do Ponto Vermelho, mais contida para a mira não passar da cabeça.',
        awm: 'Precisão e estabilidade: cerca de ' + pct(o[4], PV) + '% do Ponto Vermelho, limitada pela estabilidade esperada do aparelho.',
        look: 'Calculada à parte das miras: giro rápido e confortável, ajustado pela fluidez e pelo toque do aparelho.'
      };
      D.FIELDS.forEach(function (f, i) { if (C.soft[i]) notes[f.k] += ' O teto de segurança do aparelho (' + Math.round(C.ceil[i]) + ') segurou este campo.'; });
      var parts = [{ label: 'Referência Free Fire para celular intermediário de 90 Hz', v: D.ANCHOR[0], base: true }];
      parts.push({ label: 'Foco em subir capa (fixo do app)', v: D.CAPA_BIAS[0] });
      parts.push({ label: 'Velocidade: ' + D.STYLES[styleKey].label + (styleKey === 'custom' ? ' (nível ' + (inp.level || 5) + ')' : ''), v: sOff[0] });
      parts.push({ label: 'Estilo de jogo: ' + D.PLAYERS[playerKey].label, v: pOff[0] });
      parts.push({ label: 'Finalidade: ' + P.label, v: uOff[0] });
      if (GM) parts.push({ label: GM.label, v: gOff[0] });
      if (C.fingerOff && C.fingerOff[0]) parts.push({ label: 'Quantidade de dedos (' + D.FINGERS[inp.fingers].label + ')', v: C.fingerOff[0] });
      if (C.tagOff && C.tagOff[0]) parts.push({ label: 'Hábitos de jogo escolhidos', v: C.tagOff[0] });
      if (C.dpiAdj) parts.push({ label: 'DPI informado (efeito estimado)', v: C.dpiAdj * D.DPI.weight[0] });
      if (biasArr[0]) parts.push({ label: 'Sua calibração pessoal', v: biasArr[0] });
      parts.push({ label: 'Fluidez (~' + C.pp.fps + ' quadros/s estimados)', v: C.fx.smooth * W.smooth[0] });
      parts.push({ label: 'Resposta ao toque (estimada)', v: C.fx.touch * W.touch[0] });
      parts.push({ label: 'Densidade da tela (estimada)', v: C.fx.dens * W.dens[0] });
      parts.push({ label: 'Estabilidade esperada na partida', v: C.fx.instab * W.instab[0] });
      if (brandAdj(0)) parts.push({ label: 'Tendência da marca (' + D.BRAND_LABEL[C.id.brand] + ')', v: brandAdj(0) });
      if (vIdx) parts.push({ label: 'Variação: ' + V.name, v: varAdj(0) });
      var sum = 0; parts.forEach(function (p) { sum += p.v; });
      if (Math.abs(G - sum) >= 0.5) parts.push({ label: 'Teto de segurança / faixa útil', v: G - sum });
      parts.forEach(function (p) { p.v = r1(p.v); });
      return {
        values: vals,
        parts: parts,
        notes: notes,
        capa: C.capa,
        profile: { id: pr.id, touch: Math.round(C.tp.touch * 100), stab: Math.round(C.pp.stab * 100), fps: C.pp.fps, perf: Math.round(C.pp.perf), ppi: Math.round(C.tp.ppi), data: pr.id.data },
        ceil: C.ceil.map(Math.round),
        clamped: C.hits > 0 || C.ord > 0,
        variant: vIdx,
        variantName: V.name,
        meta: {
          game: D.GAME, scale: SMAX,
          device: st.name, hz: st.hz, ram: st.ram || 0, tier: C.id.tier, inch: st.inch, source: st.source, fps: C.pp.fps,
          mode: mode, modeLabel: D.PURPOSES[mode].label, purpose: purposeKey, purposeLabel: P.label,
          style: styleKey, styleLabel: D.STYLES[styleKey].label, player: playerKey, playerLabel: D.PLAYERS[playerKey].label, level: +inp.level || 5,
          gen: genKey, genLabel: GM ? GM.label : '', dpi: (+inp.dpi >= D.DPI.min && +inp.dpi <= D.DPI.max) ? +inp.dpi : 0,
          fingers: D.FINGERS[inp.fingers] ? +inp.fingers : 0, tags: (inp.tags || []).filter(function (t) { return D.PLAYSTYLES[t]; }), calibrated: biasArr.some(function (b) { return b; })
        },
        input: { mode: mode, purpose: purposeKey, style: styleKey, player: playerKey, level: +inp.level || 5, variant: vIdx,
          gen: genKey, dpi: (+inp.dpi >= D.DPI.min && +inp.dpi <= D.DPI.max) ? +inp.dpi : 0, fingers: D.FINGERS[inp.fingers] ? +inp.fingers : 0,
          tags: (inp.tags || []).filter(function (t) { return D.PLAYSTYLES[t]; }), bias: inp.bias || null }
      };
    }
    return { steps: steps, ctx: C, result: result };
  };
  E.generateSensi = function (inp) { return E.start(inp).result(); };

  E.sensiTitle = function (res) { return res.meta.device + ' · ' + (res.meta.genLabel || res.meta.modeLabel) + ' — ' + res.meta.purposeLabel; };
  E.sensiSub = function (res) { return res.meta.styleLabel + ' · ' + res.variantName; };
  E.sensiLines = function (vals) {
    return D.FIELDS.map(function (f) { return f.l + ': ' + vals[f.k]; });
  };
  E.sensiText = function (res, vals) {
    vals = vals || res.values;
    var m = res.meta, legacy = !m.scale;
    return ['JHÔNATA SENSI · Free Fire' + (legacy ? '' : ' · escala 0–200'),
      'Aparelho: ' + m.device + ' (' + m.hz + ' Hz' + (m.ram ? ', ' + m.ram + ' GB' : '') + ')',
      'Tipo: ' + m.modeLabel + ' · ' + m.purposeLabel + ' · ' + m.styleLabel,
      'Variação: ' + res.variantName,
      ''].concat(E.sensiLines(vals)).concat(['', legacy
        ? 'Salvo na escala antiga (até 100). Gere de novo para a escala 0–200 do Free Fire.'
        : 'Recomendação estimada para o Free Fire (escala 0–200). Teste no treino e ajuste de 3 em 3 pontos.']).join('\n');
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
