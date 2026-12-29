/* MOTOR 9.0 — perfis, aprendizado por avaliação, analisador, armas, leitura de saídas do Android, backup,
 * compartilhamento (texto e QR), comparador de aparelhos, assistente e modelos de HUD.
 * Sem DOM: roda também em Node (tests/). Só Free Fire, escala 0–200. Nada é inventado: sem dado, o motor devolve "sem dado".
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var J = root.JS, D = J.data, E = J.engine, clamp = J.clamp;
  var KEYS = D.FIELDS.map(function (f) { return f.k; });
  function r1(x) { return Math.round(x * 10) / 10; }
  function num(v) { return +v || 0; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ------------------------------------------------------------ estatísticas reais do app */
  J.stats = {
    all: function () { return J.store.get('stats', {}); },
    get: function (k) { return +J.stats.all()[k] || 0; },
    inc: function (k) { var s = J.stats.all(); s[k] = (+s[k] || 0) + 1; J.store.set('stats', s); return s[k]; },
    set: function (k, v) { var s = J.stats.all(); s[k] = v; J.store.set('stats', s); }
  };

  /* ------------------------------------------------------------ perfil Personalizado */
  /* answers: { speed 1–10, priority, dist, move, fingers }. Devolve a entrada do gerador e a lista de razões. */
  E.profileCustom = function (a) {
    a = a || {};
    var speed = clamp(num(a.speed) || 5, 1, 10), pr = D.CUSTOM_Q.priority.opts.some(function (o) { return o[0] === a.priority; }) ? a.priority : 'equil';
    var dist = ['curta', 'media', 'longa', 'mista'].indexOf(a.dist) > -1 ? a.dist : 'mista';
    var move = ['agressiva', 'equil', 'cautelosa'].indexOf(a.move) > -1 ? a.move : 'equil';
    var gen = pr === 'puxada' ? (move === 'agressiva' && speed >= 7 ? 'agressivo' : 'capa')
      : pr === 'controle' ? 'precisao' : (move === 'agressiva' ? 'agressivo' : 'ranqueada');
    var player = dist === 'longa' ? 'longa' : move === 'agressiva' ? 'rush' : move === 'cautelosa' ? 'cauto' : 'equil';
    var tags = [];
    if (pr === 'puxada') tags.push('puxada'); if (pr === 'controle') tags.push('controle');
    if (move === 'agressiva') tags.push('agressiva'); if (dist === 'curta') tags.push('curta'); if (dist === 'media') tags.push('media');
    var why = [];
    why.push('Prioridade "' + D.CUSTOM_Q.priority.opts.filter(function (o) { return o[0] === pr; })[0][1] + '"' + (pr === 'puxada' && gen === 'agressivo' ? ' com avanço e velocidade alta' : '') + ' escolheu o modo ' + D.GEN[gen].label + '.');
    why.push('Velocidade ' + String(speed).replace('.', ',') + ' de 10 virou o nível da velocidade personalizada.');
    why.push('Distância "' + dist + '" e movimentação "' + move + '" definiram o estilo (' + D.PLAYERS[player].label + ') e os hábitos marcados.');
    return { gen: gen, style: 'custom', level: speed, player: player, tags: tags, fingers: D.FINGERS[a.fingers] ? +a.fingers : 0, why: why };
  };

  /* entrada completa do gerador a partir de um perfil 9.0 */
  E.profileInput = function (key, custom) {
    var P = D.PROFILES9[key];
    if (!P) return null;
    if (key === 'personalizado') return E.profileCustom(custom);
    return { gen: P.gen, why: [P.logic] };
  };

  /* ------------------------------------------------------------ aprendizado por avaliação */
  /* Usa só as avaliações que o jogador registrou (Evolução da sensi). Não lê partidas. */
  E.learn = function () {
    var all = J.evo.all(), list = [];
    Object.keys(all).forEach(function (k) { (all[k] || []).forEach(function (e) { list.push(e); }); });
    list.sort(function (a, b) { return b.ts - a.ts; });
    list = list.slice(0, 8);
    var out = { n: list.length, bias: {}, reasons: [], active: false, avg: null };
    KEYS.forEach(function (k) { out.bias[k] = 0; });
    if (list.length < 2) { out.reasons.push('Preciso de pelo menos 2 avaliações suas para começar a propor ajustes.'); return out; }
    var avg = {};
    D.EVO_CRIT.forEach(function (c) { avg[c.k] = list.reduce(function (s, e) { return s + (+e.r[c.k] || 3); }, 0) / list.length; });
    out.avg = avg;
    var b = out.bias, low = 2.5;
    function add(k, v) { b[k] += v; }
    var slow = avg.velocidade <= low, fast = avg.velocidade >= 4.3, ctrlLow = avg.controle <= low;
    if (slow && ctrlLow) out.reasons.push('Você avaliou velocidade e controle baixos ao mesmo tempo. As duas pedem o contrário, então não ajustei a Geral.');
    else if (slow) { add('geral', 2); add('look', 2); out.reasons.push('Você avalia a velocidade como baixa: Geral e Olhadinha ganham +2.'); }
    else if (fast && avg.controle <= 3) { add('geral', -2); add('redDot', -2); add('look', -2); out.reasons.push('Velocidade alta com controle baixo nas suas avaliações: Geral, Ponto Vermelho e Olhadinha perdem 2.'); }
    else if (ctrlLow) { add('geral', -2); add('redDot', -2); out.reasons.push('Você avalia o controle como baixo: prefere uma mira mais controlada, então Geral e Ponto Vermelho perdem 2.'); }
    if (avg.capa <= low) { add('redDot', 2); add('geral', 1); out.reasons.push('Subir capa aparece com nota baixa: Ponto Vermelho +2 e Geral +1.'); }
    if (avg.precisao <= low) { add('scope2x', -2); add('scope4x', -2); add('awm', -2); out.reasons.push('Precisão com nota baixa: as miras de zoom perdem 2.'); }
    KEYS.forEach(function (k) { b[k] = clamp(b[k], -6, 6); });
    out.active = KEYS.some(function (k) { return b[k]; });
    if (!out.active && !out.reasons.length) out.reasons.push('Suas avaliações recentes estão boas: não proponho mudança.');
    return out;
  };

  /* ------------------------------------------------------------ calibração 9.0: perguntas extras */
  var baseCalibrate = E.calibrate;
  E.calibrate9 = function (vals, ans) {
    ans = ans || {};
    var r = baseCalibrate(vals, ans), notes = r.notes.slice();
    var extra = { geral: 0, look: 0, scope4x: 0, awm: 0 }, why = {};
    function add(k, v, why1) { extra[k] += v; (why[k] = why[k] || []).push(why1); }
    var mv = clamp(num(ans.movel), 0, 2), ds = clamp(num(ans.distancia), 0, 2), st = [0, 2, 4];
    if (mv) {
      if (num(ans.rapida)) notes.push('Alvos em movimento difíceis com a mira rápida: o ajuste de velocidade já cobre isso.');
      else if (num(ans.lenta)) notes.push('Alvos em movimento difíceis com a mira lenta: o ajuste de velocidade já cobre isso.');
      else { add('geral', st[mv] / 2, 'acompanhar alvo em movimento pede giro um pouco mais ágil'); add('look', st[mv] / 2, 'acompanhar alvo em movimento pede giro um pouco mais ágil'); notes.push('Alvo em movimento pode ser mira lenta ou rápida demais. Aumentei pouco; se piorar, marque "rápida" na próxima rodada.'); }
    }
    if (ds) { add('scope4x', -st[ds], 'controlar a mira de longe pede zoom mais contido'); add('awm', -st[ds], 'controlar a mira de longe pede zoom mais contido'); }
    var cur = {}; r.changes.forEach(function (c) { cur[c.k] = c; });
    var merged = r.changes.map(function (c) { return clone(c); });
    Object.keys(extra).forEach(function (k) {
      if (!extra[k]) return;
      var hit = merged.filter(function (c) { return c.k === k; })[0];
      if (hit) { hit.to = clamp(Math.round(hit.to + extra[k]), 0, 200); hit.d = hit.to - hit.from; hit.why += ' e ' + why[k][0]; }
      else {
        var from = num(vals[k]), to = clamp(Math.round(from + extra[k]), 0, 200);
        if (to !== from) merged.push({ k: k, l: D.FIELDS.filter(function (f) { return f.k === k; })[0].l, from: from, to: to, d: to - from, why: why[k][0] });
      }
    });
    merged = merged.filter(function (c) { return c.d !== 0; }).sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); });
    var later = [];
    if (merged.length > 3) { later = merged.slice(3).map(function (c) { return c.k; }); merged = merged.slice(0, 3); notes.push('Fiquei em 3 ajustes nesta rodada. O resto fica para a próxima, para você sentir o efeito de cada mudança.'); }
    var next = {}; KEYS.forEach(function (k) { next[k] = num(vals[k]); });
    merged.forEach(function (c) { next[c.k] = c.to; });
    notes = notes.filter(function (n, i, a) { return a.indexOf(n) === i; });
    return { changes: merged, values: next, later: later, notes: notes };
  };

  /* ------------------------------------------------------------ analisador */
  /* ctx: { device (estado), gen, fingers, tags, dpi }. Não classifica valor alto ou baixo como bom ou ruim. */
  E.analyze = function (vals, ctx) {
    ctx = ctx || {};
    var v = {}; KEYS.forEach(function (k) { v[k] = clamp(Math.round(num(vals[k])), 0, 200); });
    var out = { values: v, flags: [], tips: [], ratios: {}, ref: null, diff: null, spread: 0, coherence: 100, pref: [] };
    var vs = KEYS.map(function (k) { return v[k]; }), mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs);
    out.spread = mx - mn;
    out.ratios = { pvGeral: v.redDot - v.geral, r2: v.redDot ? v.scope2x / v.redDot : 0, r4: v.redDot ? v.scope4x / v.redDot : 0, rA: v.redDot ? v.awm / v.redDot : 0 };
    var pen = 0;
    if (v.scope2x > v.redDot) { out.flags.push({ k: 'ordem', t: 'A Mira 2x está acima do Ponto Vermelho. Costuma-se usar valores iguais ou menores a cada zoom.' }); pen += 15; }
    if (v.scope4x > v.scope2x) { out.flags.push({ k: 'ordem', t: 'A Mira 4x está acima da 2x.' }); pen += 15; }
    if (v.awm > v.scope4x) { out.flags.push({ k: 'ordem', t: 'A Mira AWM está acima da 4x.' }); pen += 15; }
    var Z = D.ZOOM_RATIO;
    [['r2', 2, '2x'], ['r4', 3, '4x'], ['rA', 4, 'AWM']].forEach(function (x) {
      var dv = out.ratios[x[0]] - Z[x[1]];
      if (Math.abs(dv) > 0.2) { out.flags.push({ k: 'prop', t: 'A Mira ' + x[2] + ' está a ' + Math.round(out.ratios[x[0]] * 100) + '% do Ponto Vermelho (referência do app: ' + Math.round(Z[x[1]] * 100) + '%). É uma escolha, não um erro.' }); pen += 5; }
    });
    if (out.ratios.pvGeral < 0) { out.flags.push({ k: 'pv', t: 'O Ponto Vermelho está abaixo da Geral. É incomum para quem puxa capa, mas pode ser a sua preferência.' }); pen += 5; }
    if (out.ratios.pvGeral > 20) { out.flags.push({ k: 'pv', t: 'O Ponto Vermelho está ' + out.ratios.pvGeral + ' acima da Geral. A mira pode mudar bastante de sensação ao entrar no Ponto Vermelho.' }); pen += 5; }
    out.coherence = clamp(100 - pen, 0, 100);
    /* referência do app para o aparelho (só se houver aparelho) */
    if (ctx.device) {
      var ref = E.generateSensi({ device: ctx.device, mode: 'ranked', purpose: 'equil', style: 'equil', player: 'equil', gen: ctx.gen || 'ranqueada', dpi: ctx.dpi || 0, fingers: ctx.fingers || 0, tags: ctx.tags || [] });
      out.ref = ref.values; out.diff = {};
      KEYS.forEach(function (k) { out.diff[k] = v[k] - ref.values[k]; });
      out.refNote = 'Referência calculada pelo app para ' + ctx.device.name + ' no modo ' + D.GEN[ctx.gen || 'ranqueada'].label + '. Diferença não é erro: é só a distância da sua configuração para a do app.';
    }
    /* compatibilidade com as preferências informadas */
    var tags = ctx.tags || [];
    if (out.diff) {
      if (tags.indexOf('controle') > -1 && out.diff.geral > 12) out.pref.push('Você marcou "controle de mira", e a sua Geral está bem acima da referência. Pode soltar a mira mais do que você gosta.');
      if (tags.indexOf('puxada') > -1 && out.diff.redDot < -12) out.pref.push('Você marcou "puxada rápida", e o seu Ponto Vermelho está bem abaixo da referência. A capa pode subir menos do que você quer.');
      if (tags.indexOf('media') > -1 && out.diff.scope4x < -12) out.pref.push('Você luta em média distância, e a 4x está bem abaixo da referência: pode ficar lenta para acompanhar.');
      if (tags.indexOf('curta') > -1 && out.diff.redDot > 14) out.pref.push('Você luta de perto, e o Ponto Vermelho está bem acima da referência: pode passar do alvo em combate próximo.');
    }
    if (!out.pref.length) out.pref.push(tags.length ? 'Nada na sua configuração contradiz os hábitos que você marcou.' : 'Marque seus hábitos em Meu estilo de jogo para eu cruzar com a sua configuração.');
    /* ajustes graduais sugeridos (no máximo 3, de 2 em 2 pontos) */
    function tip(k, d, why) { out.tips.push({ k: k, l: D.FIELDS.filter(function (f) { return f.k === k; })[0].l, d: d, from: v[k], to: clamp(v[k] + d, 0, 200), why: why }); }
    if (v.scope2x > v.redDot) tip('scope2x', -(v.scope2x - v.redDot) - 2 < -6 ? -6 : -(v.scope2x - v.redDot) - 2, 'voltar para baixo do Ponto Vermelho');
    if (v.scope4x > v.scope2x && out.tips.length < 3) tip('scope4x', Math.max(-6, -(v.scope4x - v.scope2x) - 2), 'voltar para baixo da 2x');
    if (v.awm > v.scope4x && out.tips.length < 3) tip('awm', Math.max(-6, -(v.awm - v.scope4x) - 2), 'voltar para baixo da 4x');
    out.tips = out.tips.slice(0, 3);
    if (!out.flags.length) out.flags.push({ k: 'ok', t: 'Os campos estão coerentes entre si: Ponto Vermelho acima das miras de zoom e zoom decrescente.' });
    return out;
  };

  /* ------------------------------------------------------------ armas */
  E.weaponProfile = function (wid, scope, styleKey, vals) {
    var W = D.WEAPONS.filter(function (w) { return w.id === wid; })[0], S = D.WEAPON_STYLES[styleKey] || D.WEAPON_STYLES.equil;
    if (!W) return null;
    var field = W.field.indexOf(scope) > -1 ? scope : W.field[0];
    var out = { weapon: W, field: field, style: styleKey, values: {}, changes: [], warn: [] };
    KEYS.forEach(function (k) { out.values[k] = clamp(Math.round(num(vals[k])), 0, 200); });
    /* S.d = [ajuste na Geral, ajuste no campo da mira]. A Geral só entra quando a mira é o Ponto Vermelho. */
    var delta = {};
    if (field === 'redDot') { delta.geral = S.d[0]; delta.redDot = S.d[1]; } else delta[field] = S.d[1];
    Object.keys(delta).forEach(function (k) {
      var to = clamp(out.values[k] + delta[k], 0, 200);
      if (to !== out.values[k]) { out.changes.push({ k: k, from: out.values[k], to: to, d: to - out.values[k] }); out.values[k] = to; }
    });
    var v = out.values;
    if (v.scope2x > v.redDot || v.scope4x > v.scope2x || v.awm > v.scope4x) out.warn.push('Com esse ajuste, uma mira de zoom ficou acima da anterior. Confira em Analisador de sensi.');
    return out;
  };

  /* ------------------------------------------------------------ leitura de saídas do Android (colar o resultado) */
  var P = (E.parse = {});
  function toInt(s) { return parseInt(String(s).replace(/[.,\s]/g, ''), 10); }
  P.battery = function (txt) {
    txt = String(txt || '');
    function g(k) { var m = txt.match(new RegExp('^\\s*' + k + ':\\s*([^\\n\\r]+)', 'mi')); return m ? m[1].trim() : null; }
    var level = g('level'), scale = g('scale'), temp = g('temperature'), status = g('status'), health = g('health'), volt = g('voltage'), tech = g('technology');
    if (level == null && temp == null && status == null) return null;
    var S = { 1: 'desconhecido', 2: 'carregando', 3: 'descarregando', 4: 'não está carregando', 5: 'cheia' }, H = { 1: 'desconhecida', 2: 'boa', 3: 'superaquecida', 4: 'com falha', 5: 'sobretensão', 6: 'falha não especificada', 7: 'fria' };
    var t = temp != null ? parseInt(temp, 10) / 10 : null;
    return {
      level: level != null ? parseInt(level, 10) : null, scale: scale != null ? parseInt(scale, 10) : null,
      tempC: t != null && !isNaN(t) ? t : null, status: status != null ? (S[parseInt(status, 10)] || status) : null,
      health: health != null ? (H[parseInt(health, 10)] || health) : null, mv: volt != null ? parseInt(volt, 10) : null, tech: tech,
      ac: /AC powered:\s*true/i.test(txt), usb: /USB powered:\s*true/i.test(txt), wireless: /Wireless powered:\s*true/i.test(txt)
    };
  };
  P.procMem = function (txt) {
    txt = String(txt || '');
    var t = txt.match(/MemTotal:\s*([\d.,]+)\s*kB/i), a = txt.match(/MemAvailable:\s*([\d.,]+)\s*kB/i), f = txt.match(/MemFree:\s*([\d.,]+)\s*kB/i);
    if (!t) return null;
    var tot = toInt(t[1]), av = a ? toInt(a[1]) : null;
    return { totalMb: Math.round(tot / 1024), availMb: av != null ? Math.round(av / 1024) : null, freeMb: f ? Math.round(toInt(f[1]) / 1024) : null, usedPct: av != null ? Math.round((1 - av / tot) * 100) : null };
  };
  /* "dumpsys meminfo": resumo de RAM e a lista "Total PSS by process" */
  P.meminfo = function (txt) {
    txt = String(txt || '');
    var out = { procs: [], totalMb: null, freeMb: null, usedMb: null }, m;
    if ((m = txt.match(/Total RAM:\s*([\d.,]+)\s*K/i))) out.totalMb = Math.round(toInt(m[1]) / 1024);
    if ((m = txt.match(/Free RAM:\s*([\d.,]+)\s*K/i))) out.freeMb = Math.round(toInt(m[1]) / 1024);
    if ((m = txt.match(/Used RAM:\s*([\d.,]+)\s*K/i))) out.usedMb = Math.round(toInt(m[1]) / 1024);
    var lines = txt.split(/\r?\n/), on = false;
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (/^\s*Total PSS by process:/i.test(ln)) { on = true; continue; }
      if (on && /^\s*Total PSS by (OOM|category)/i.test(ln)) break;
      if (!on) continue;
      var mm = ln.match(/^\s*([\d.,]+)K:\s*(\S+)\s*\(pid\s*(\d+)/);
      if (mm) out.procs.push({ mb: Math.round(toInt(mm[1]) / 1024 * 10) / 10, name: mm[2], pid: +mm[3] });
    }
    if (!out.procs.length && out.totalMb == null) return null;
    return out;
  };
  /* separa candidatos (apps comuns, opcionais) de protegidos (sistema, chamadas, conectividade, o próprio jogo) */
  E.classifyProcs = function (procs) {
    var res = { candidates: [], protectedList: [], other: [] };
    procs.forEach(function (p) {
      var name = p.name.replace(/:.*$/, '');
      if (D.PROTECTED_PKG.test(name)) res.protectedList.push(p);
      else if (D.OPTIONAL_PKG.test(name)) res.candidates.push(p);
      else res.other.push(p);
    });
    return res;
  };
  P.wm = function (txt) {
    txt = String(txt || '');
    var s = txt.match(/Physical size:\s*(\d+)x(\d+)/i), d = txt.match(/Physical density:\s*(\d+)/i), od = txt.match(/Override density:\s*(\d+)/i);
    if (!s && !d) return null;
    return { w: s ? +s[1] : null, h: s ? +s[2] : null, dpi: d ? +d[1] : null, override: od ? +od[1] : null };
  };

  /* aviso de temperatura: referência geral, o limite real muda por fabricante */
  E.tempLevel = function (c) {
    if (c == null || isNaN(c)) return null;
    if (c >= 45) return { k: 'hot', l: 'Muito quente', t: 'Pare de jogar e deixe o aparelho esfriar. Tire a capinha e saia do sol.' };
    if (c >= 40) return { k: 'warm', l: 'Quente', t: 'Faça uma pausa curta, tire a capinha e evite jogar carregando.' };
    if (c >= 35) return { k: 'mid', l: 'Morno', t: 'Normal durante o jogo. Fique de olho se continuar subindo.' };
    return { k: 'ok', l: 'Normal', t: 'Sem alerta de aquecimento.' };
  };

  /* ------------------------------------------------------------ comparador de aparelhos */
  E.compareDevices = function (a, b) {
    var pa = E.profile(a), pb = E.profile(b), rows = [];
    function src(st) { return st.source === 'db' ? 'base do app' : st.source === 'custom' ? 'salvo por você' : st.source === 'manual' ? 'informado por você' : 'estimado'; }
    rows.push({ l: 'Processador', a: 'não consta na base do app', b: 'não consta na base do app', note: 'O app guarda a classe de desempenho, não o chip exato.', estimated: true });
    rows.push({ l: 'Classe de desempenho', a: 'nível ' + pa.id.tier + ' de 5', b: 'nível ' + pb.id.tier + ' de 5', estimated: true, w: pa.id.tier === pb.id.tier ? 0 : pa.id.tier > pb.id.tier ? -1 : 1 });
    rows.push({ l: 'Memória RAM', a: a.ram ? a.ram + ' GB' : (a.ramOptions && a.ramOptions.length ? a.ramOptions.join(' / ') + ' GB (conforme a versão)' : 'não informada'), b: b.ram ? b.ram + ' GB' : (b.ramOptions && b.ramOptions.length ? b.ramOptions.join(' / ') + ' GB (conforme a versão)' : 'não informada'), w: 0 });
    rows.push({ l: 'Resolução', a: '~' + pa.shortPx + ' px de largura (estimada)', b: '~' + pb.shortPx + ' px de largura (estimada)', estimated: true, w: 0 });
    rows.push({ l: 'Tamanho da tela', a: String(a.inch).replace('.', ',') + ' pol', b: String(b.inch).replace('.', ',') + ' pol', w: 0 });
    rows.push({ l: 'Taxa de atualização', a: a.hz + ' Hz', b: b.hz + ' Hz', w: a.hz === b.hz ? 0 : a.hz > b.hz ? -1 : 1 });
    rows.push({ l: 'Resposta ao toque', a: Math.round(pa.touch * 100) + '/100 (estimada)', b: Math.round(pb.touch * 100) + '/100 (estimada)', estimated: true, w: 0 });
    rows.push({ l: 'Quadros por segundo esperados no jogo', a: '~' + pa.fps + ' (estimado)', b: '~' + pb.fps + ' (estimado)', estimated: true, w: 0 });
    rows.push({ l: 'Armazenamento', a: 'não consta na base do app', b: 'não consta na base do app', estimated: true });
    rows.push({ l: 'Versão do Android', a: a.android ? 'Android ' + a.android : 'não informada', b: b.android ? 'Android ' + b.android : 'não informada' });
    rows.push({ l: 'Origem dos dados', a: src(a), b: src(b) });
    var infl = [];
    if (a.hz !== b.hz) infl.push('A taxa de atualização maior deixa a tela mais fluida, mas só ajuda se o jogo gerar quadros suficientes.');
    if (pa.id.tier !== pb.id.tier) infl.push('A classe de desempenho maior tende a manter os quadros mais estáveis, o que muda a sensação da mira.');
    if (Math.abs(a.inch - b.inch) >= 0.3) infl.push('Tela maior tem mais espaço para o polegar, e o botão de tiro pode pedir tamanho diferente no HUD.');
    infl.push('Especificação melhor não significa sensibilidade maior: a conta do app mostra isso nas duas colunas.');
    return { rows: rows, influence: infl };
  };

  /* ------------------------------------------------------------ assistente (regras locais, funciona offline) */
  var INTENT = [
    { k: 'cabeca', rx: /passa(ndo)?\s+(d[ao]\s+)?cabeca|passa\s+direto|sobe\s+demais|voa\s+(pra|para)\s+cima|ultrapassa|por\s+cima|exagerad|alta\s+demais/, ans: { passando: 2 } },
    { k: 'peito', rx: /no\s+peito|fica\s+baixa|mira\s+baixa|nao\s+sobe|desce\s+demais|fica\s+embaixo|pux(a|ando)\s+(pra|para)\s+baixo|insuficiente|baixa\s+demais/, ans: { baixa: 2 } },
    { k: 'capa', rx: /puxar\s+capa|dificil.*capa|capa.*dificil|nao\s+consigo.*capa|capa\s+nao/, ans: { capa: 2 } },
    { k: 'rapida', rx: /\brapid[ao]\b|rapida\s+demais|solta\s+demais|escapa|muito\s+solta|muito\s+leve|leve\s+demais/, ans: { rapida: 2 } },
    { k: 'lenta', rx: /\blent[ao]\b|lenta\s+demais|devagar|pesad[ao]|travada|dura\b/, ans: { lenta: 2 } },
    { k: 'pv', rx: /ponto\s+vermelho|\bpv\b|red\s*dot/, ans: { pv: 2 }, need: /control|dificil|ruim|estranh|tremend|treme/ },
    { k: 'movel', rx: /alvo.*(movimento|se\s+mexe|correndo)|acompanhar|rastrear|inimigo.*correndo/, ans: { movel: 2 } },
    { k: 'distancia', rx: /\blonge\b|distancia\s+maior|\b4x\b|\bawm\b|sniper|luneta/, ans: { distancia: 2 } },
    { k: 'curta', rx: /curta\s+distancia|de\s+perto|\bx1\b.*(dificil|ruim|erro)/, ans: { pv: 2 } },
    { k: 'media', rx: /media\s+distancia|\b2x\b/, ans: { distancia: 1 } },
    { k: 'precisao', rx: /precisao|impreci|erro\s+muito|nao\s+acerto/, ans: { rapida: 1 } },
    { k: 'treme', rx: /tremend|\btreme\b|tremor|\btremida/, ans: { distancia: 1 } }
  ];
  E.assist = function (text, ctx) {
    ctx = ctx || {};
    var t = J.norm(text).replace(/[?!.,;]/g, ' ').replace(/\s+/g, ' ').trim();
    var res = { kind: 'info', text: '', changes: [], values: null, links: [] };
    if (!t) { res.text = 'Escreva o que você está sentindo na mira, por exemplo "minha mira está passando da cabeça" ou "está difícil puxar capa".'; return res; }
    if (/garant|100\s*%|sempre\s+(na\s+)?cabeca|nunca\s+erra|aimbot|hack|trapaca|automatic/.test(t)) {
      res.text = 'Nenhuma sensibilidade garante acerto, e eu não automatizo mira nem tiro. O que dá para fazer é achar uma configuração confortável para o seu aparelho e o seu jeito de jogar, com ajustes pequenos e treino.';
      res.links.push(['calibrar', 'Calibrar minha sensi']); return res;
    }
    if (/\bdpi\b/.test(t)) {
      res.text = 'DPI é a densidade da tela do Android e não é a sensibilidade do Free Fire. Ele muda o tamanho dos elementos e pode mexer um pouco na sensação de controle. O app usa o seu DPI como fator pequeno (no máximo 4 pontos na Geral) e nunca altera o DPI do celular.';
      res.links.push(['dpi', 'Abrir a Central de DPI']); return res;
    }
    if (/\bfps\b|trav|lag|esquent|calor/.test(t)) {
      res.text = 'Travamento e calor vêm do desempenho do aparelho, não da sensibilidade. Feche apps em segundo plano, evite jogar carregando e confira a Central de FPS e Estabilidade. O app não mede o FPS do Free Fire, então não vou citar número.';
      res.links.push(['fps', 'Central de FPS e Estabilidade'], ['brevent', 'Brevent 9.0']); return res;
    }
    if (/\bhud\b|botao\s+de\s+tiro|botao.*tiro/.test(t)) { res.text = 'O botão de tiro você planeja no editor de HUD: arraste, mude o tamanho e salve o layout. Depois reproduza no editor do próprio jogo.'; res.links.push(['hud9', 'Abrir o editor de HUD']); return res; }
    if (/^(oi|ola|e\s*ai|bom\s+dia|boa\s+tarde|boa\s+noite)/.test(t) && t.split(' ').length < 4) { res.text = 'Oi. Me conta o que está sentindo na mira e eu proponho um ajuste pequeno para testar.'; return res; }
    var ans = {}, hit = [];
    INTENT.forEach(function (it) {
      if (it.rx.test(t) && (!it.need || it.need.test(t))) { Object.keys(it.ans).forEach(function (k) { ans[k] = Math.max(ans[k] || 0, it.ans[k]); }); hit.push(it.k); }
    });
    if (/\bum\s+pouco|as\s+vezes|de\s+vez\s+em\s+quando|leve/.test(t)) Object.keys(ans).forEach(function (k) { ans[k] = 1; });
    if (!hit.length) {
      res.text = 'Não entendi bem. Tente dizer o sintoma: "passando da cabeça", "fica no peito", "difícil puxar capa", "muito rápida", "muito lenta", "difícil no Ponto Vermelho", "alvo em movimento" ou "longe".';
      return res;
    }
    var openers = {
      cabeca: 'Vamos reduzir gradualmente a configuração responsável pelo movimento excessivo e testar de novo.',
      peito: 'Vamos subir um pouco a Geral e o Ponto Vermelho, de pouco em pouco, e testar.',
      capa: 'Vamos avaliar a sensibilidade Geral e o Ponto Vermelho antes de modificar as outras miras.',
      rapida: 'Vamos baixar a velocidade com calma, começando pela Geral e pela Olhadinha.',
      lenta: 'Vamos subir a velocidade um pouco, começando pela Geral e pela Olhadinha.',
      pv: 'Vamos mexer só no Ponto Vermelho primeiro, para você sentir o efeito.',
      movel: 'Acompanhar alvo em movimento depende de a mira estar nem lenta nem rápida demais. Vamos testar um ajuste pequeno.',
      distancia: 'Em distância maior, o zoom mais contido costuma dar mais controle. Vamos mexer no 4x e na AWM.',
      curta: 'De perto quem manda é o Ponto Vermelho, então começo por ele.',
      media: 'Em média distância a Mira 2x é a primeira a revisar.',
      precisao: 'Falta de precisão costuma melhorar com a mira um pouco menos solta.',
      treme: 'Tremor muitas vezes vem do toque e da pegada, não só da sensibilidade. Vamos baixar um pouco o 4x e a AWM e você testa apoiando melhor o dedo.'
    };
    res.text = openers[hit[0]];
    if (ctx.values) {
      var r = E.calibrate9(ctx.values, ans);
      res.changes = r.changes; res.values = r.values; res.kind = r.changes.length ? 'adjust' : 'info';
      if (r.changes.length) res.text += ' Proposta (no máximo 3 mudanças, de pouco em pouco): ' + r.changes.map(function (c) { return c.l + ' ' + c.from + ' → ' + c.to; }).join('; ') + '. Treine 5 minutos antes de mudar mais.';
      else res.text += ' Com o que você contou, não tem ajuste claro. Marque mais detalhes ou treine mais um pouco.';
    } else {
      res.text += ' Gere ou escolha uma sensibilidade primeiro para eu propor números.';
      res.links.push(['sensi', 'Gerar sensibilidade']);
    }
    res.text += ' Isso é um ponto de partida: não garante acerto.';
    res.ans = ans;
    return res;
  };

  /* ------------------------------------------------------------ modelos de HUD */
  E.hud9 = {
    clampEl: function (e, aspect) {
      aspect = aspect || 2.22;
      var h = (clamp(num(e.size), 40, 200) / 100) * 0.18, rx = h / (2 * aspect), ry = h / 2;
      return { on: !!e.on, x: clamp(num(e.x), rx, 1 - rx), y: clamp(num(e.y), ry, 1 - ry), size: clamp(Math.round(num(e.size)), 40, 200), op: clamp(Math.round(num(e.op) || 90), 30, 100) };
    },
    template: function (fingers) {
      var T = D.HUD9_TPL[fingers] || D.HUD9_TPL[3], els = {};
      D.HUD9_ORDER.forEach(function (id) { var a = T.els[id]; els[id] = { on: !!a[3], x: a[0], y: a[1], size: a[2], op: 90 }; });
      return els;
    },
    layout: function (fingers, name) {
      var f = D.HUD9_TPL[fingers] ? fingers : 3;
      return { id: J.uid(), name: name || ('Layout ' + f + ' dedos'), fingers: f, ts: Date.now(), els: E.hud9.template(f) };
    },
    text: function (lay, devName) {
      var L = ['JHÔNATA SENSI — layout de HUD' + (devName ? ' (' + devName + ')' : ''), lay.name + ' · ' + lay.fingers + ' dedos', ''];
      D.HUD9_ORDER.forEach(function (id) {
        var e = lay.els[id]; if (!e || !e.on) return;
        L.push(D.HUD9_EL[id].l + ': tamanho ' + e.size + '% · opacidade ' + e.op + '% · posição ' + Math.round(e.x * 100) + '% da largura, ' + Math.round(e.y * 100) + '% da altura');
      });
      L.push('', 'Posições medidas com o celular deitado, a partir do canto superior esquerdo. O app não altera o HUD do jogo: reproduza no editor do Free Fire.');
      return L.join('\n');
    },
    valid: function (lay) {
      if (!lay || typeof lay !== 'object' || !lay.els) return false;
      return D.HUD9_ORDER.every(function (id) { var e = lay.els[id]; return e && isFinite(e.x) && isFinite(e.y) && isFinite(e.size); });
    }
  };

  /* ------------------------------------------------------------ compartilhamento */
  var GEN_CODE = { capa: 'C', x1: 'X', ranqueada: 'R', agressivo: 'A', precisao: 'P', '': 'M' };
  var GEN_DECODE = { C: 'capa', X: 'x1', R: 'ranqueada', A: 'agressivo', P: 'precisao', M: '' };
  /* O QR leva só os seis valores, o modo e (se você pedir) o modelo do aparelho. Sem nome, sem DPI, sem notas. */
  E.qrPayload = function (card, withModel) {
    var v = card.values;
    var s = 'JS9|1|' + (GEN_CODE[card.gen || ''] || 'M') + '|' + KEYS.map(function (k) { return clamp(Math.round(num(v[k])), 0, 200); }).join(',');
    if (withModel && card.device) s += '|' + String(card.device).replace(/\|/g, ' ').slice(0, 48);
    return s;
  };
  E.qrParse = function (txt) {
    var m = String(txt || '').trim().match(/^JS9\|1\|([CXRAPM])\|(\d{1,3}(?:,\d{1,3}){5})(?:\|(.{1,48}))?$/);
    if (!m) return null;
    var nums = m[2].split(',').map(Number), values = {};
    if (nums.some(function (n) { return n < 0 || n > 200; })) return null;
    KEYS.forEach(function (k, i) { values[k] = nums[i]; });
    return { gen: GEN_DECODE[m[1]], values: values, device: m[3] || '' };
  };
  E.shareText = function (card) {
    var v = card.values;
    return ['JHÔNATA SENSI 9.0 · Free Fire · escala 0–200', card.name ? 'Perfil: ' + card.name : null, card.device ? 'Aparelho: ' + card.device : null, card.modeLabel ? 'Modo: ' + card.modeLabel : null, ''].filter(function (x) { return x !== null; })
      .concat(D.FIELDS.map(function (f) { return f.l + ': ' + v[f.k]; }))
      .concat(['', 'Recomendação estimada. Teste no treino e ajuste de 3 em 3 pontos.']).join('\n');
  };

  /* ------------------------------------------------------------ backup 9.0 */
  var GROUPS = {
    sens: { l: 'Sensibilidades salvas, histórico e avaliações', keys: ['saved', 'history', 'evo', 'sensi.last', 'weapon9', 'learn.log'] },
    perfil: { l: 'Perfil do jogador e favoritos', keys: ['profile9', 'player.cfg', 'device.last', 'device.manual', 'devices.custom', 'stats'] },
    dpi: { l: 'Configurações de DPI', keys: ['dpi.cfg', 'dpi.hist'] },
    hud: { l: 'Layouts de HUD', keys: ['hud.cfg', 'hud.custom', 'hud.demo', 'hud9'] },
    calib: { l: 'Histórico de calibração', keys: ['calib.bias', 'calib.log'] },
    lab: { l: 'Sensi LAB e treinamento', keys: ['lab', 'train9', 'assist9'] },
    ia: { l: 'JHÔNATA AI, aparelhos e atalhos', keys: ['ia.conversas', 'ia.mem', 'meus.disp', 'atalhos'] },
    app: { l: 'Aparência e avisos', keys: ['settings', 'notices9', 'perf9', 'health9', 'brev9', 'optimize.checks'] }
  };
  E.BACKUP_GROUPS = GROUPS;
  var ALLOWED = {}; Object.keys(GROUPS).forEach(function (g) { GROUPS[g].keys.forEach(function (k) { ALLOWED[k] = g; }); });
  var TYPE = { saved: 'array', history: 'array', evo: 'object', 'sensi.last': 'object', weapon9: 'object', 'learn.log': 'array', profile9: 'object', 'player.cfg': 'object', 'device.last': 'object', 'device.manual': 'object',
    'devices.custom': 'array', stats: 'object', 'dpi.cfg': 'object', 'dpi.hist': 'array', 'hud.cfg': 'object', 'hud.custom': 'object', 'hud.demo': 'object', hud9: 'object', 'calib.bias': 'object', 'calib.log': 'array',
    lab: 'object', 'ia.conversas': 'array', 'ia.mem': 'array', 'meus.disp': 'array', atalhos: 'array', train9: 'object', assist9: 'array', settings: 'object', notices9: 'object', perf9: 'object', health9: 'object', brev9: 'object', 'optimize.checks': 'object' };
  var SAVED_TYPES = ['sensi', 'hud', 'brevent', 'fullred', 'optimize', 'liso'];
  E.BACKUP_MAX = 3 * 1024 * 1024;

  function sum(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function validSensiValues(v) { return v && typeof v === 'object' && KEYS.every(function (k) { return typeof v[k] === 'number' && isFinite(v[k]) && v[k] >= 0 && v[k] <= 200; }); }
  function cleanRecord(r) {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || typeof r.type !== 'string' || SAVED_TYPES.indexOf(r.type) < 0 || typeof r.key !== 'string') return null;
    if (r.type === 'sensi' && !(r.data && validSensiValues(r.data.values))) return null;
    r.title = String(r.title || '').slice(0, 120); r.sub = String(r.sub || '').slice(0, 160);
    if (r.name != null) r.name = String(r.name).slice(0, 60);
    if (r.note != null) r.note = String(r.note).slice(0, 400);
    return r;
  }
  /* dump: { chave: valor } do armazenamento atual (JS.store.dump) */
  E.backupBuild = function (groups, dump, meta) {
    var data = {};
    (groups || Object.keys(GROUPS)).forEach(function (g) { (GROUPS[g] ? GROUPS[g].keys : []).forEach(function (k) { if (dump[k] !== undefined) data[k] = dump[k]; }); });
    var body = JSON.stringify(data);
    return { app: 'jhonata-sensi', format: 1, version: '9.0.0', created: Date.now(), groups: groups || Object.keys(GROUPS), device: (meta && meta.device) || '', check: sum(body), data: data };
  };
  E.backupValidate = function (txt) {
    var r = { ok: false, errors: [], warnings: [], data: {}, info: null }, o;
    if (typeof txt !== 'string') { r.errors.push('Arquivo ilegível.'); return r; }
    if (txt.length > E.BACKUP_MAX) { r.errors.push('Arquivo grande demais (limite de 3 MB).'); return r; }
    try { o = JSON.parse(txt); } catch (e) { r.errors.push('O arquivo não é um backup válido (não é JSON).'); return r; }
    if (!o || typeof o !== 'object' || o.app !== 'jhonata-sensi') { r.errors.push('Este arquivo não é um backup do Jhônata Sensi.'); return r; }
    if (typeof o.format !== 'number' || o.format < 1) { r.errors.push('Formato de backup desconhecido.'); return r; }
    if (o.format > 1) { r.errors.push('Backup de uma versão mais nova do app. Atualize o app antes de importar.'); return r; }
    if (!o.data || typeof o.data !== 'object' || Array.isArray(o.data)) { r.errors.push('O backup não tem dados.'); return r; }
    if (o.check && o.check !== sum(JSON.stringify(o.data))) r.warnings.push('A verificação de integridade não bate: o arquivo pode ter sido editado ou corrompido. Confira o resumo antes de importar.');
    var skipped = 0, bad = 0;
    Object.keys(o.data).forEach(function (k) {
      if (!ALLOWED[k]) { skipped++; return; }
      var v = o.data[k], t = TYPE[k];
      if ((t === 'array' && !Array.isArray(v)) || (t === 'object' && (!v || typeof v !== 'object' || Array.isArray(v)))) { bad++; r.warnings.push('"' + k + '" veio com formato inesperado e foi ignorado.'); return; }
      if (k === 'saved' || k === 'history') {
        var before = v.length; v = v.map(cleanRecord).filter(Boolean); bad += before - v.length;
        if (before !== v.length) r.warnings.push((before - v.length) + ' item(ns) de "' + k + '" inválido(s) foi(ram) descartado(s).');
        if (v.length > 300) v = v.slice(0, 300);
      }
      if (k === 'settings') { var s = {}; ['theme', 'motion', 'haptics', 'accent', 'intensity', 'cards', 'corners'].forEach(function (x) { if (v[x] !== undefined) s[x] = v[x]; }); v = s; }
      if (k === 'hud9') {
        var lays = {};
        Object.keys(v.layouts || {}).forEach(function (id) { if (E.hud9.valid(v.layouts[id])) lays[id] = v.layouts[id]; });
        v = { layouts: lays, byFingers: v.byFingers && typeof v.byFingers === 'object' ? v.byFingers : {}, cur: v.cur || null };
      }
      r.data[k] = v;
    });
    if (skipped) r.warnings.push(skipped + ' item(ns) desconhecido(s) foi(ram) ignorado(s).');
    if (!Object.keys(r.data).length) { r.errors.push('Nenhum dado utilizável no arquivo.'); return r; }
    r.ok = true;
    r.info = { version: o.version || '?', created: o.created || 0, groups: o.groups || [], keys: Object.keys(r.data), bad: bad };
    return r;
  };
  E.backupSummary = function (data) {
    function n(k) { return data[k] ? (Array.isArray(data[k]) ? data[k].length : Object.keys(data[k]).length) : 0; }
    var sv = (data.saved || []).filter(function (x) { return x.type === 'sensi'; });
    return [
      ['Sensibilidades salvas', sv.length], ['Favoritas', sv.filter(function (x) { return x.fav; }).length], ['Histórico', (data.history || []).length],
      ['Layouts de HUD', data.hud9 ? Object.keys(data.hud9.layouts || {}).length : 0], ['Calibrações', n('calib.log')], ['Valores de DPI no histórico', n('dpi.hist')], ['Experimentos do LAB', data.lab ? (data.lab.items || []).length : 0]
    ].filter(function (r) { return r[1] > 0; });
  };
  /* aplica sobre o armazenamento. mode: 'merge' (não apaga nada) ou 'replace' (troca as chaves incluídas). Devolve as chaves alteradas. */
  E.backupApply = function (data, mode, store) {
    var changed = [];
    Object.keys(data).forEach(function (k) {
      var cur = store.get(k, undefined), inc = data[k];
      if (mode === 'replace' || cur === undefined) { store.set(k, inc); changed.push(k); return; }
      var next = cur, did = false;
      if (k === 'saved' || k === 'history') {
        var seen = {}; cur.forEach(function (x) { seen[x.type + '|' + x.key] = 1; seen[x.id] = 1; });
        var add = inc.filter(function (x) { return !seen[x.type + '|' + x.key] && !seen[x.id]; });
        if (add.length) { next = cur.concat(add).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, k === 'saved' ? 300 : 100); did = true; }
      } else if (k === 'evo') {
        next = clone(cur); Object.keys(inc).forEach(function (key) { if (!next[key]) { next[key] = inc[key]; did = true; } });
      } else if (k === 'hud9') {
        next = clone(cur); next.layouts = next.layouts || {};
        Object.keys(inc.layouts || {}).forEach(function (id) { if (!next.layouts[id]) { next.layouts[id] = inc.layouts[id]; did = true; } });
      } else if (k === 'lab') {
        next = clone(cur); var ids = {}; (next.items || []).forEach(function (x) { ids[x.id] = 1; });
        var ai = (inc.items || []).filter(function (x) { return !ids[x.id]; });
        if (ai.length) { next.items = (next.items || []).concat(ai); did = true; }
      } else if (k === 'calib.log' || k === 'dpi.hist' || k === 'learn.log' || k === 'assist9') {
        var tss = {}; cur.forEach(function (x) { tss[x.ts] = 1; });
        var ad = inc.filter(function (x) { return !tss[x.ts]; });
        if (ad.length) { next = cur.concat(ad).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 60); did = true; }
      } else if (k === 'ia.conversas' || k === 'ia.mem' || k === 'meus.disp') {
        var tem = {}; cur.forEach(function (x) { tem[x.id || x.ts] = 1; });
        var novos = inc.filter(function (x) { return !tem[x.id || x.ts]; });
        if (novos.length) { next = cur.concat(novos).slice(0, 60); did = true; }
      } else if (k === 'weapon9' || k === 'train9' || k === 'notices9') {
        next = clone(cur); Object.keys(inc).forEach(function (key) { if (next[key] === undefined) { next[key] = inc[key]; did = true; } });
      }
      if (did) { store.set(k, next); changed.push(k); }
    });
    return changed;
  };

  /* ------------------------------------------------------------ recomendações de desempenho (regras, sem número inventado) */
  E.perfAdvice = function (info) {
    var out = [], tier = info.tier || 0, ram = info.ram || 0;
    if (ram && ram <= 3) out.push({ k: 'ram', t: 'Pouca memória (' + ram + ' GB): jogue com o mínimo de apps abertos e prefira gráficos mais leves no Free Fire.' });
    else if (ram && ram <= 4) out.push({ k: 'ram', t: 'Memória limitada (' + ram + ' GB): feche apps pesados antes de jogar.' });
    if (info.jank != null && info.jank >= 8) out.push({ k: 'jank', t: 'O teste de fluidez do navegador teve quedas em ' + String(info.jank).replace('.', ',') + '% dos quadros. Feche outros apps e repita o teste.' });
    if (info.hz && info.hz >= 120) out.push({ k: 'hz', t: 'Tela de ' + info.hz + ' Hz: só ajuda se o jogo gerar esses quadros. Se esquentar, use uma taxa de quadros menor no jogo.' });
    if (tier && tier <= 2) out.push({ k: 'tier', t: 'Classe de desempenho baixa (estimada): priorize estabilidade em vez de gráficos altos.' });
    if (info.charging) out.push({ k: 'chg', t: 'O celular está carregando: jogar carregando aumenta o calor. Se esquentar, desconecte o carregador.' });
    if (info.batteryLevel != null && info.batteryLevel <= 20 && !info.charging) out.push({ k: 'bat', t: 'Bateria em ' + info.batteryLevel + '%: alguns aparelhos limitam o desempenho com bateria baixa.' });
    if (!out.length) out.push({ k: 'ok', t: 'Nada no que o navegador consegue medir pede atenção. Continue acompanhando a temperatura pelo comando de leitura.' });
    return out;
  };
})();
