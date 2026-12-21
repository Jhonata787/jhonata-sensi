/* MOTOR 2 — regra final de cada modo, calibração, comparação e armazenamento das novas ferramentas.
 * Sem DOM: roda também em Node (tests/). Só Free Fire, escala 0–200.
 */
(function () {
  'use strict';
  var J = window.JS, D = J.data, E = J.engine, clamp = J.clamp;

  /* ---------------------------------------------------- regra final por modo */
  E.genPost = function (id, o, C) {
    var stab = C.pp ? C.pp.stab : 0.6;
    if (id === 'capa') {
      /* folga contra passar da cabeça + Ponto Vermelho numa faixa útil acima da Geral */
      o[0] = Math.min(o[0], C.ceil[0] - 6);
      o[1] = Math.min(o[1], C.ceil[1] - 3);
      if (o[1] - o[0] < 8) o[0] = Math.max(D.FLOOR[0], o[1] - 8);
      if (o[1] - o[0] > 14) o[1] = o[0] + 14;
    } else if (id === 'precisao') {
      /* quanto menos estável o aparelho, menor o limite da Geral e do Ponto Vermelho */
      var lim = 120 + 62 * stab;
      o[0] = Math.min(o[0], lim); o[1] = Math.min(o[1], lim + 4);
    } else if (id === 'agressivo') {
      o[0] = Math.max(o[0], 150); o[1] = Math.max(o[1], 154); o[5] = Math.max(o[5], 56);
    } else if (id === 'ranqueada') {
      /* aproxima Geral e Ponto Vermelho: sem extremos */
      var m = (o[0] + o[1]) / 2;
      o[0] = o[0] * 0.8 + (m - 3) * 0.2; o[1] = o[1] * 0.8 + (m + 3) * 0.2;
    } else if (id === 'x1') {
      if (o[1] - o[0] < 8) o[1] = o[0] + 8;
      if (o[4] > o[3] - 10) o[4] = o[3] - 10;
    }
    /* mantém a ordem do zoom depois da regra do modo */
    var g = (D.GEN[Object.keys(D.GEN).filter(function (k) { return D.GEN[k].post === id; })[0]] || {}).ord || [4, 4, 8];
    if (o[2] > o[1] - g[0]) o[2] = o[1] - g[0];
    if (o[3] > o[2] - g[1]) o[3] = o[2] - g[1];
    if (o[4] > o[3] - g[2]) o[4] = o[3] - g[2];
    for (var i = 0; i < 6; i++) o[i] = Math.max(D.FLOOR[i], Math.min(C.ceil[i] + 4, o[i]));
  };

  /* ---------------------------------------------------- calibração
   * answers: { passando, baixa, capa, rapida, lenta, pv } com 0, 1 ou 2.
   * Poucos ajustes por rodada (no máximo 3 campos), em passos de 2 (às vezes) ou 4 (muito). */
  var STEP = [0, 2, 4];
  E.calibrate = function (vals, ans) {
    ans = ans || {};
    var d = { geral: 0, redDot: 0, scope2x: 0, scope4x: 0, awm: 0, look: 0 }, why = {}, notes = [];
    function add(k, v, reason) { d[k] += v; (why[k] = why[k] || []).push(reason); }
    function lv(k) { return clamp(+ans[k] || 0, 0, 2); }
    var up = lv('passando'), low = lv('baixa'), cape = lv('capa'), fast = lv('rapida'), slow = lv('lenta'), pv = lv('pv');
    if (up && low) { notes.push('Você marcou "passando da cabeça" e "muito baixa" juntas. Isso costuma vir de puxada irregular, não só da sensibilidade. Faça a menor das duas mudanças e treine o movimento curto.'); }
    var eUp = up && low ? Math.max(0, up - low) : up, eLow = up && low ? Math.max(0, low - up) : low;
    if (eUp) { add('geral', -STEP[eUp], 'a mira passa da cabeça'); add('redDot', -STEP[eUp], 'a mira passa da cabeça'); if (eUp === 2) add('scope2x', -2, 'a mira passa da cabeça'); }
    if (eLow) { add('geral', STEP[eLow], 'a mira fica baixa'); add('redDot', STEP[eLow], 'a mira fica baixa'); if (eLow === 2) add('scope2x', 2, 'a mira fica baixa'); }
    if (cape) { add('redDot', STEP[cape], 'dificuldade para puxar capa'); if (cape === 2) add('geral', 2, 'dificuldade para puxar capa'); }
    if (fast) { add('geral', -STEP[fast], 'a mira está rápida'); add('look', -STEP[fast], 'a mira está rápida'); }
    if (slow) { add('geral', STEP[slow], 'a mira está lenta'); add('look', STEP[slow], 'a mira está lenta'); }
    if (pv) { add('redDot', -(pv === 2 ? 3 : 2), 'dificuldade com o Ponto Vermelho'); }
    var keys = Object.keys(d).filter(function (k) { return d[k] !== 0; });
    keys.sort(function (a, b) { return Math.abs(d[b]) - Math.abs(d[a]); });
    var use = keys.slice(0, 3), later = keys.slice(3);
    var next = {}; D.FIELDS.forEach(function (f) { next[f.k] = +vals[f.k] || 0; });
    var changes = use.map(function (k) {
      var nv = clamp(Math.round(next[k] + d[k]), 0, 200), real = nv - next[k];
      next[k] = nv;
      return { k: k, l: D.FIELDS.filter(function (f) { return f.k === k; })[0].l, from: nv - real, to: nv, d: real, why: why[k].filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' e ') };
    }).filter(function (c) { return c.d !== 0; });
    if (!keys.length) notes.push('Nenhuma queixa marcada: mantenha a sensibilidade e teste mais algumas partidas.');
    if (later.length) notes.push('Deixei ' + later.length + ' ajuste(s) para a próxima rodada, para você sentir o efeito de poucas mudanças de cada vez.');
    if (changes.length) notes.push('Treine 5 minutos com os valores novos antes de calibrar de novo.');
    return { changes: changes, values: next, later: later, notes: notes };
  };

  /* ---------------------------------------------------- comparação */
  E.scaleOf = function (rec) { return (rec && rec.data && rec.data.meta && rec.data.meta.scale) || 100; };
  E.compareRecs = function (a, b) {
    var sa = E.scaleOf(a), sb = E.scaleOf(b);
    if (sa !== sb) return { ok: false, reason: 'Uma das sensibilidades é da escala antiga (0–100) e a outra da escala 0–200 do Free Fire. Comparar números de escalas diferentes engana. Gere de novo a antiga para comparar.' };
    var rows = D.FIELDS.map(function (f) {
      var x = a.data.values[f.k], y = b.data.values[f.k], dd = y - x;
      return { k: f.k, l: f.l, a: x, b: y, d: dd, dir: dd > 0 ? 'up' : dd < 0 ? 'down' : 'same' };
    });
    return { ok: true, rows: rows, up: rows.filter(function (r) { return r.d > 0; }).length, down: rows.filter(function (r) { return r.d < 0; }).length, same: rows.filter(function (r) { return r.d === 0; }).length };
  };

  /* ---------------------------------------------------- armazenamento das novas ferramentas */
  /* avaliações (evolução): { [chave da sensibilidade]: [ { ts, r:{capa,...}, note } ] } */
  J.evo = {
    all: function () { return J.store.get('evo', {}); },
    of: function (key) { return J.evo.all()[key] || []; },
    add: function (key, ratings, note) {
      var all = J.evo.all(), list = all[key] || [];
      list.unshift({ ts: Date.now(), r: ratings, note: String(note || '').slice(0, 200) });
      all[key] = list.slice(0, 30);
      var keys = Object.keys(all);
      if (keys.length > 200) { keys.sort(function (a, b) { return all[a][0].ts - all[b][0].ts; }); delete all[keys[0]]; }
      return J.store.set('evo', all);
    },
    last: function (key) { return J.evo.of(key)[0] || null; },
    score: function (r) { var v = D.EVO_CRIT.map(function (c) { return +r[c.k] || 0; }); return Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10; },
    remove: function (key) { var all = J.evo.all(); delete all[key]; J.store.set('evo', all); }
  };
  J.dpiCfg = {
    get: function () { var v = +J.store.get('dpi.cfg', {}).dpi; return v >= D.DPI.min && v <= D.DPI.max ? v : 0; },
    set: function (v) { v = Math.round(+v); if (!(v >= D.DPI.min && v <= D.DPI.max)) return false; J.store.set('dpi.cfg', { dpi: v, ts: Date.now() }); return true; },
    clear: function () { J.store.remove('dpi.cfg'); }
  };
  J.playerCfg = {
    get: function () {
      var c = J.store.get('player.cfg', null) || {};
      return { fingers: D.FINGERS[c.fingers] ? +c.fingers : 0, tags: (c.tags || []).filter(function (t) { return D.PLAYSTYLES[t]; }) };
    },
    set: function (c) { J.store.set('player.cfg', { fingers: c.fingers || 0, tags: c.tags || [], ts: Date.now() }); },
    clear: function () { J.store.remove('player.cfg'); }
  };
  J.calibBias = {
    get: function () { var b = J.store.get('calib.bias', {}), o = {}; D.FIELDS.forEach(function (f) { o[f.k] = clamp(+b[f.k] || 0, -12, 12); }); return o; },
    any: function () { var b = J.calibBias.get(); return D.FIELDS.some(function (f) { return b[f.k]; }); },
    add: function (changes) { var b = J.calibBias.get(); changes.forEach(function (c) { b[c.k] = clamp(b[c.k] + c.d, -12, 12); }); J.store.set('calib.bias', b); },
    clear: function () { J.store.remove('calib.bias'); }
  };

  /* texto para copiar */
  E.sensiTextV2 = function (res, vals) {
    var m = res.meta || {}, lines = E.sensiText(res, vals).split('\n');
    var extra = [];
    if (m.genLabel) extra.push('Modo: ' + m.genLabel);
    if (m.dpi) extra.push('DPI informado: ' + m.dpi + ' (não é a sensibilidade do jogo)');
    if (m.fingers) extra.push('Dedos: ' + m.fingers);
    if (extra.length) lines.splice(3, 0, extra.join(' · '));
    return lines.join('\n');
  };
})();
