/* DETECÇÃO — só lê o que o navegador realmente informa. Nada é inventado.
 * O Chrome não revela processador, nem o modelo em todos os casos; quando faltar, o usuário informa à mão.
 */
(function () {
  'use strict';
  var J = window.JS, det = (J.detect = {});

  det.screen = function () {
    var dpr = window.devicePixelRatio || 1, w = screen.width || 0, h = screen.height || 0;
    var lo = Math.min(w, h), hi = Math.max(w, h);
    var pxS = Math.round(lo * dpr), pxL = Math.round(hi * dpr);
    return {
      dpr: Math.round(dpr * 100) / 100, cssW: w, cssH: h, pxS: pxS, pxL: pxL, label: pxL + '×' + pxS,
      aspect: lo ? Math.round((hi / lo) * 100) / 100 : 2.2,
      /* 1 dp ≈ 1/160 pol. no Android: serve só como estimativa de tamanho */
      inchEst: Math.round((Math.sqrt(w * w + h * h) / 160) * 10) / 10
    };
  };

  det.hints = function () {
    var ua = navigator.userAgent || '', out = { model: '', android: 0, uaAndroid: 0, isAndroid: /Android/i.test(ua), isIOS: /iPhone|iPad|iPod/i.test(ua), highEntropy: false };
    var m = ua.match(/Android\s([\d.]+)/); if (m) out.uaAndroid = parseFloat(m[1]);
    var mm = ua.match(/Android[^;]*;\s*([^;)]+?)(?:\sBuild|\)|;)/);
    if (mm && mm[1].trim().length > 1) out.model = mm[1].trim();
    var uad = navigator.userAgentData;
    if (uad && uad.getHighEntropyValues) {
      return uad.getHighEntropyValues(['model', 'platformVersion', 'platform']).then(function (h) {
        if (h.model && h.model.length > 1) out.model = h.model;
        if (h.platformVersion) { var v = parseInt(h.platformVersion, 10); if (v > 0) out.android = v; }
        out.platform = h.platform || '';
        out.highEntropy = true;
        return out;
      }).catch(function () { return out; });
    }
    return Promise.resolve(out);
  };

  det.gpu = function () {
    try {
      var c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return null;
      var ext = gl.getExtension('WEBGL_debug_renderer_info');
      var r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      var v = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      r = String(r || '').replace(/^ANGLE \((.*)\)$/, '$1');
      return { renderer: r, vendor: String(v || ''), family: det.gpuFamily(r) };
    } catch (e) { return null; }
  };
  det.gpuFamily = function (r) {
    r = String(r || '');
    if (/adreno/i.test(r)) return { name: 'Adreno', soc: 'Snapdragon (Qualcomm)' };
    if (/immortalis/i.test(r)) return { name: 'Immortalis', soc: 'Dimensity (MediaTek) ou Exynos de topo' };
    if (/xclipse/i.test(r)) return { name: 'Xclipse', soc: 'Exynos (Samsung)' };
    if (/mali/i.test(r)) return { name: 'Mali', soc: 'MediaTek, Exynos, Tensor ou Kirin (a GPU Mali não diz qual)' };
    if (/powervr/i.test(r)) return { name: 'PowerVR', soc: 'MediaTek (modelos mais antigos)' };
    if (/apple/i.test(r)) return { name: 'Apple GPU', soc: 'Chip Apple' };
    return { name: '', soc: '' };
  };

  det.refresh = function (ms) {
    return new Promise(function (res) {
      if (document.hidden || !window.requestAnimationFrame) return res(null);
      var ts = [], t0 = 0, finished = false;
      function done() {
        if (finished) return; finished = true;
        var d = [];
        for (var i = 6; i < ts.length; i++) d.push(ts[i] - ts[i - 1]);
        if (d.length < 12) return res(null);
        var s = d.slice().sort(function (a, b) { return a - b; }), med = s[Math.floor(s.length / 2)];
        var hz = 1000 / med, best = hz;
        [30, 48, 50, 60, 72, 90, 100, 120, 144, 165, 180, 240].forEach(function (x) { if (Math.abs(hz - x) / x < 0.07) best = x; });
        var avg = d.reduce(function (a, b) { return a + b; }, 0) / d.length;
        res({
          hz: Math.round(best), medianMs: Math.round(med * 10) / 10, avgFps: Math.round((1000 / avg) * 10) / 10,
          worstMs: Math.round(Math.max.apply(null, d)), jankPct: Math.round((d.filter(function (x) { return x > med * 1.5; }).length / d.length) * 1000) / 10, frames: d.length
        });
      }
      function f(t) { if (!t0) t0 = t; ts.push(t); if (t - t0 < (ms || 1200)) requestAnimationFrame(f); else done(); }
      requestAnimationFrame(f);
      setTimeout(done, (ms || 1200) + 2500);
    });
  };

  det.battery = function () {
    if (!navigator.getBattery) return Promise.resolve(null);
    return navigator.getBattery().then(function (b) { return { level: Math.round(b.level * 100), charging: !!b.charging }; }).catch(function () { return null; });
  };
  det.connection = function () {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return null;
    return { type: c.effectiveType || '', downlink: c.downlink || 0, rtt: c.rtt || 0, saveData: !!c.saveData };
  };

  /* roda tudo; o que o navegador não informar volta vazio */
  det.all = function (withRefresh) {
    return Promise.all([det.hints(), det.battery(), withRefresh ? det.refresh(1200) : Promise.resolve(null)]).then(function (r) {
      var out = {
        hints: r[0], screen: det.screen(), gpu: det.gpu(), memory: navigator.deviceMemory || 0, cores: navigator.hardwareConcurrency || 0,
        battery: r[1], conn: det.connection(), refresh: r[2], secure: window.isSecureContext, standalone: J.isStandalone()
      };
      var model = out.hints.model;
      out.match = model ? J.engine.findByModelCode(model) : null;
      return out;
    });
  };
})();
