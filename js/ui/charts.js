/* GRÁFICOS LEVES (SVG e CSS, sem biblioteca) — radar das 6 miras, barras comparativas, medidor e linha. */
(function () {
  'use strict';
  var J = window.JS, h = J.h, U = J.ui, D = J.data, NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag), k;
    for (k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* radar: series = [{ vals:{geral..look}, cls:'a'|'b'|'ref', label }]; escala fixa 0–200 */
  U.radar = function (series, o) {
    o = o || {};
    var S = o.size || 280, c = S / 2, R = S / 2 - 46, F = D.FIELDS, n = F.length;
    var svg = el('svg', { viewBox: '0 0 ' + S + ' ' + S, class: 'radar', role: 'img', 'aria-label': o.label || 'Gráfico das seis sensibilidades' });
    function pt(i, v) { var a = -Math.PI / 2 + (i * 2 * Math.PI) / n, r = (J.clamp(v, 0, 200) / 200) * R; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; }
    [0.25, 0.5, 0.75, 1].forEach(function (g) {
      var ps = F.map(function (f, i) { return pt(i, 200 * g).join(','); }).join(' ');
      el('polygon', { points: ps, class: 'rd-grid' }, svg);
    });
    F.forEach(function (f, i) {
      var p = pt(i, 200), q = pt(i, 232);
      el('line', { x1: c, y1: c, x2: p[0], y2: p[1], class: 'rd-axis' }, svg);
      var t = el('text', { x: q[0], y: q[1] + 3, 'text-anchor': q[0] < c - 4 ? 'end' : q[0] > c + 4 ? 'start' : 'middle', class: 'rd-lbl' }, svg);
      t.textContent = f.l;
    });
    series.forEach(function (s) {
      var ps = F.map(function (f, i) { return pt(i, +s.vals[f.k] || 0).join(','); }).join(' ');
      el('polygon', { points: ps, class: 'rd-area rd-' + (s.cls || 'a') }, svg);
      F.forEach(function (f, i) { var p = pt(i, +s.vals[f.k] || 0); el('circle', { cx: p[0], cy: p[1], r: 3, class: 'rd-dot rd-' + (s.cls || 'a') }, svg); });
    });
    return svg;
  };
  /* legenda do radar */
  U.legend = function (series) {
    var box = h('div', { class: 'lgd' });
    series.forEach(function (s) { box.appendChild(h('span', null, h('i', { class: 'lg-' + (s.cls || 'a') }), s.label)); });
    return box;
  };

  /* barras lado a lado para cada campo: a = valores A, b = valores B (opcional) */
  U.duoBars = function (a, b, la, lb) {
    var box = h('div', { class: 'duo' });
    D.FIELDS.forEach(function (f) {
      var row = h('div', { class: 'duo-r' }, h('span', { class: 'duo-l' }, f.l),
        h('span', { class: 'duo-b' }, h('i', { class: 'da', style: { width: J.clamp(a[f.k], 0, 200) / 2 + '%' } }), b ? h('i', { class: 'db', style: { width: J.clamp(b[f.k], 0, 200) / 2 + '%' } }) : null),
        h('span', { class: 'duo-n mono' }, String(a[f.k]) + (b ? ' · ' + b[f.k] : '')));
      box.appendChild(row);
    });
    if (b) box.appendChild(U.legend([{ cls: 'a', label: la || 'A' }, { cls: 'b', label: lb || 'B' }]));
    return box;
  };

  /* medidor circular 0–100 (CSS). tone: ok|warn|bad|'' */
  U.gauge = function (pct, label, sub, tone) {
    var p = pct == null ? 0 : J.clamp(pct, 0, 100);
    return h('div', { class: 'gauge' + (pct == null ? ' empty' : '') + (tone ? ' ' + tone : ''), style: { '--p': p + '%' }, role: 'img', 'aria-label': label + ': ' + (pct == null ? 'indisponível' : Math.round(p) + '%') },
      h('div', { class: 'gauge-in' }, h('b', { class: 'mono' }, pct == null ? '—' : Math.round(p) + '%'), h('small', null, label)),
      sub ? h('p', { class: 'gauge-s' }, sub) : null);
  };

  /* linha simples: values = [n,...] */
  U.spark = function (values, o) {
    o = o || {};
    var W = o.w || 240, H = o.h || 56, svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'spark', role: 'img', 'aria-label': o.label || 'Linha de valores' });
    if (!values.length) return svg;
    var mn = Math.min.apply(null, values), mx = Math.max.apply(null, values), span = mx - mn || 1;
    var pts = values.map(function (v, i) { return [values.length === 1 ? W / 2 : 6 + (i * (W - 12)) / (values.length - 1), H - 8 - ((v - mn) / span) * (H - 16)]; });
    el('polyline', { points: pts.map(function (p) { return p.join(','); }).join(' '), class: 'sp-line' }, svg);
    pts.forEach(function (p) { el('circle', { cx: p[0], cy: p[1], r: 2.6, class: 'sp-dot' }, svg); });
    return svg;
  };

  /* ilustrações simples da Central de Ajuda (feitas no app, sem imagem externa) */
  U.illus = function (kind) {
    var svg = el('svg', { viewBox: '0 0 240 120', class: 'ill', role: 'img', 'aria-label': 'Ilustração: ' + kind });
    function rect(x, y, w, hh, r, cls) { return el('rect', { x: x, y: y, width: w, height: hh, rx: r || 6, class: cls || 'il-box' }, svg); }
    function line(x1, y1, x2, y2, cls) { return el('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: cls || 'il-ln' }, svg); }
    function circ(x, y, r, cls) { return el('circle', { cx: x, cy: y, r: r, class: cls || 'il-box' }, svg); }
    function tx(x, y, t, cls) { var n = el('text', { x: x, y: y, class: cls || 'il-tx', 'text-anchor': 'middle' }, svg); n.textContent = t; }
    rect(70, 6, 100, 108, 12);
    if (kind === 'gerar' || kind === 'calib' || kind === 'lab' || kind === 'dpi') {
      [30, 52, 74].forEach(function (y, i) { line(86, y, 154, y); circ(100 + i * 20, y, 5, 'il-hot'); });
      rect(94, 92, 52, 14, 7, 'il-hot'); tx(120, 102, kind === 'calib' ? 'AJUSTAR' : kind === 'dpi' ? 'SALVAR' : 'GERAR', 'il-tx on');
    } else if (kind === 'hud') {
      rect(30, 20, 180, 80, 8); circ(70, 70, 14); circ(180, 62, 12, 'il-hot'); circ(190, 34, 8); circ(52, 40, 8); tx(120, 112, 'arraste e salve', 'il-tx');
    } else if (kind === 'brevent') {
      rect(82, 20, 76, 12, 3); rect(82, 38, 76, 12, 3); rect(82, 56, 76, 12, 3, 'il-hot'); rect(94, 90, 52, 14, 7, 'il-hot'); tx(120, 100, 'EXECUTAR', 'il-tx on');
    } else if (kind === 'diag') {
      circ(120, 52, 28); line(120, 52, 136, 38, 'il-hot'); tx(120, 100, 'medido · estimado', 'il-tx');
    } else if (kind === 'backup') {
      rect(92, 24, 56, 64, 6); line(102, 44, 138, 44); line(102, 56, 138, 56); line(102, 68, 124, 68); circ(120, 100, 6, 'il-hot'); tx(120, 117, 'arquivo .json', 'il-tx');
    } else {
      rect(86, 20, 68, 16, 4); rect(86, 44, 68, 16, 4, 'il-hot'); rect(86, 68, 68, 16, 4); tx(120, 106, 'estrela = salvar', 'il-tx');
    }
    return svg;
  };
})();
