/* INICIALIZAÇÃO — abertura com progresso real, partículas leves, modo offline e roteador. */
(function () {
  'use strict';
  var J = window.JS;
  var splash = document.getElementById('splash'), bar = document.getElementById('splash-bar'),
    msg = document.getElementById('splash-msg'), pct = document.getElementById('splash-pct');
  var t0 = Date.now(), reduced = J.reducedMotion(), MIN = reduced ? 450 : 1900, fxStop = false;

  function prog(p, m) {
    if (bar) bar.style.width = p + '%';
    if (pct) pct.textContent = Math.round(p) + '%';
    if (m && msg) msg.textContent = m;
  }
  function withTimeout(p, ms) { return Promise.race([Promise.resolve(p), new Promise(function (r) { setTimeout(r, ms); })]); }

  function particles() {
    var c = document.getElementById('splash-fx');
    if (!c || !c.getContext || reduced) return;
    var ctx = c.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight, ps = [], i;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (i = 0; i < 36; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.5 + 0.4, v: Math.random() * 0.35 + 0.12, a: Math.random() * 0.5 + 0.15, red: Math.random() < 0.55 });
    (function frame() {
      if (fxStop) return;
      ctx.clearRect(0, 0, W, H);
      ps.forEach(function (p) {
        p.y -= p.v; if (p.y < -4) { p.y = H + 4; p.x = Math.random() * W; }
        ctx.globalAlpha = p.a; ctx.fillStyle = p.red ? '#e5222b' : '#f3efea';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      });
      requestAnimationFrame(frame);
    })();
  }

  function hideSplash() {
    if (!splash) return;
    splash.classList.add('out');
    fxStop = true;
    setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); var v = document.getElementById('view'); if (v) v.focus({ preventScroll: true }); }, 480);
  }

  function boot() {
    particles();
    prog(6, 'Iniciando');
    var steps = [
      ['Lendo suas configurações', function () { J.settings.apply(); }],
      ['Conferindo seus dados salvos', function () { if (J.migrate9) J.migrate9(); }],
      ['Preparando a base de aparelhos', function () { J.engine.buildDb(); }],
      ['Carregando fontes', function () { return withTimeout(document.fonts && document.fonts.ready, 1500); }],
      ['Ativando o modo offline', function () { return withTimeout(J.sw.register(), 2600); }]
    ];
    var chain = Promise.resolve();
    steps.forEach(function (s, i) {
      chain = chain.then(function () {
        prog(10 + (i / steps.length) * 78, s[0]);
        return Promise.resolve().then(s[1]).catch(function (e) { console.warn(s[0], e); });
      });
    });
    chain.then(function () {
      prog(92, 'Montando o início');
      J.router.start();
      var wait = Math.max(0, MIN - (Date.now() - t0));
      return new Promise(function (r) { setTimeout(r, wait); });
    }).then(function () {
      prog(100, 'Pronto');
      setTimeout(hideSplash, reduced ? 0 : 260);
      J.bus.emit('ready');
    }).catch(function (e) {
      console.error(e);
      try { J.router.start(); } catch (x) { /* ignore */ }
      hideSplash();
    });
  }
  boot();
})();
