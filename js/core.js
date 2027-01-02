/* Jhônata Sensi — núcleo: armazenamento, utilidades, interface base e roteador */
(function () {
  'use strict';
  var JS = (window.JS = window.JS || {});
  JS.VERSION = '11.0.0';
  JS.NAME = 'JHÔNATA SENSI 11.0';
  JS.data = JS.data || {};
  JS.tools = {};
  JS.ui = {};
  JS.engine = {};

  /* ------------------------------------------------------------------ util */
  JS.clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  JS.lerp = function (a, b, t) { return a + (b - a) * t; };
  JS.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  JS.hash = function (s) {
    var h = 5381; s = String(s);
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };
  JS.norm = function (s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  };
  JS.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  JS.debounce = function (fn, ms) {
    var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); };
  };
  JS.timeAgo = function (ts) {
    var d = Math.max(0, Date.now() - ts), m = Math.floor(d / 60000);
    if (m < 1) return 'agora';
    if (m < 60) return 'há ' + m + ' min';
    var h = Math.floor(m / 60);
    if (h < 24) return 'há ' + h + ' h';
    var dd = Math.floor(h / 24);
    if (dd < 7) return 'há ' + dd + (dd === 1 ? ' dia' : ' dias');
    return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };
  JS.$ = function (s, r) { return (r || document).querySelector(s); };
  JS.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ----------------------------------------------------------- DOM helper */
  JS.h = function (tag, attrs) {
    var el = document.createElement(tag), k, v;
    if (attrs) for (k in attrs) {
      v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') { for (var d in v) el.dataset[d] = v[d]; }
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v; /* somente conteúdo estático do próprio app */
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) JS.append(el, arguments[i]);
    return el;
  };
  JS.append = function (el, c) {
    if (c == null || c === false) return el;
    if (Array.isArray(c)) { c.forEach(function (x) { JS.append(el, x); }); return el; }
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  };
  JS.icon = function (name, cls) {
    var NS = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'ico' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(NS, 'use');
    u.setAttribute('href', '#i-' + name);
    s.appendChild(u);
    return s;
  };
  JS.empty = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  JS.bindRange = function (input, cb) {
    function paint() {
      var min = +input.min || 0, max = +input.max || 100;
      input.style.setProperty('--p', ((input.value - min) / (max - min)) * 100 + '%');
    }
    input.addEventListener('input', function () { paint(); if (cb) cb(+input.value); });
    paint();
    return paint;
  };

  /* ------------------------------------------------------- barramento simples */
  var subs = {};
  JS.bus = {
    on: function (e, fn) { (subs[e] = subs[e] || []).push(fn); return function () { JS.bus.off(e, fn); }; },
    off: function (e, fn) { subs[e] = (subs[e] || []).filter(function (f) { return f !== fn; }); },
    emit: function (e, p) { (subs[e] || []).slice().forEach(function (f) { try { f(p); } catch (x) { console.error(x); } }); }
  };

  /* ---------------------------------------------------------- armazenamento */
  var mem = {};
  var LS = (function () { try { var k = '__jhs'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } })();
  JS.store = {
    persistent: LS,
    get: function (k, def) {
      var raw;
      try { raw = LS ? localStorage.getItem('jhs.' + k) : mem[k]; } catch (e) { raw = mem[k]; }
      if (raw == null) return def;
      try { return JSON.parse(raw); } catch (e) { return def; }
    },
    set: function (k, v) {
      var s = JSON.stringify(v); mem[k] = s;
      if (LS) { try { localStorage.setItem('jhs.' + k, s); } catch (e) { return false; } }
      return true;
    },
    remove: function (k) { delete mem[k]; if (LS) { try { localStorage.removeItem('jhs.' + k); } catch (e) { /* ignore */ } } },
    /* tudo que o app guarda (todas as chaves jhs.*), menos cópias automáticas de segurança */
    dump: function () {
      var out = {}, keys = {};
      Object.keys(mem).forEach(function (k) { keys[k] = 1; });
      if (LS) { try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('jhs.') === 0) keys[k.slice(4)] = 1; } } catch (e) { /* ignore */ } }
      Object.keys(keys).forEach(function (k) {
        if (k.indexOf('__') === 0 || k.indexOf('backup.') === 0) return;
        var v = JS.store.get(k, undefined); if (v !== undefined) out[k] = v;
      });
      return out;
    }
  };

  /* ------------------------------------------------------------ configurações */
  var DEF = { theme: 'dark', motion: 'auto', haptics: true, accent: 'neon', intensity: 'normal', cards: 'solid', corners: 'cut' };
  JS.settings = {
    get: function () { return Object.assign({}, DEF, JS.store.get('settings', {})); },
    set: function (patch) { var s = Object.assign(JS.settings.get(), patch); JS.store.set('settings', s); JS.settings.apply(); JS.bus.emit('settings', s); return s; },
    reset: function () { JS.store.remove('settings'); JS.settings.apply(); JS.bus.emit('settings', JS.settings.get()); },
    apply: function () {
      var s = JS.settings.get(), r = document.documentElement, A = (JS.data && JS.data.ACCENTS) || {};
      /* cor VIP sem VIP ativo: usa a padrão, sem apagar a escolha (volta quando renovar) */
      var vipOk = !!(JS.access && JS.access.state && JS.access.client && JS.access.state.isVip()), key = A[s.accent] && A[s.accent].vip && !vipOk ? DEF.accent : s.accent, ac = A[key] || A.red;
      var theme = s.theme === 'amoled' || s.theme === 'light' ? s.theme : 'dark';
      r.setAttribute('data-theme', theme);
      r.setAttribute('data-motion', s.motion);
      r.setAttribute('data-accent', A[key] ? key : 'red');
      r.setAttribute('data-intens', s.intensity === 'low' || s.intensity === 'high' ? s.intensity : 'normal');
      r.setAttribute('data-cards', s.cards === 'glass' || s.cards === 'outline' ? s.cards : 'solid');
      r.setAttribute('data-corners', s.corners === 'round' ? 'round' : 'cut');
      if (ac) { r.style.setProperty('--red', ac.c); r.style.setProperty('--red2', ac.c2); r.style.setProperty('--redd', ac.d); r.style.setProperty('--redg', ac.g); }
      var m = document.querySelector('meta[name="theme-color"]');
      if (m) m.setAttribute('content', theme === 'amoled' ? '#000000' : theme === 'light' ? '#f4f1ec' : '#0b0b0d');
      var cs = document.querySelector('meta[name="color-scheme"]');
      if (cs) cs.setAttribute('content', theme === 'light' ? 'light' : 'dark');
    }
  };
  JS.vibe = function (ms) {
    try { if (JS.settings.get().haptics && navigator.vibrate) navigator.vibrate(ms || 10); } catch (e) { /* ignore */ }
  };
  JS.reducedMotion = function () {
    var m = JS.settings.get().motion;
    return m === 'reduced' || (m === 'auto' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  /* ----------------------------------------------------- salvos e histórico */
  JS.saved = {
    all: function () { return JS.store.get('saved', []); },
    byType: function (t) { return JS.saved.all().filter(function (i) { return i.type === t; }); },
    has: function (type, key) { return JS.saved.all().some(function (i) { return i.type === type && i.key === key; }); },
    add: function (item) {
      var list = JS.saved.all().filter(function (i) { return !(i.type === item.type && i.key === item.key); });
      var rec = { id: JS.uid(), type: item.type, key: item.key || JS.hash(JSON.stringify(item.data)), title: item.title, sub: item.sub || '', data: item.data, ts: Date.now() };
      list.unshift(rec);
      if (list.length > 300) list.length = 300;
      if (!JS.store.set('saved', list)) JS.toast('Armazenamento cheio — não foi possível salvar', 'warn');
      JS.bus.emit('saved'); return rec;
    },
    remove: function (id) { JS.store.set('saved', JS.saved.all().filter(function (i) { return i.id !== id; })); JS.bus.emit('saved'); },
    toggle: function (item) {
      var key = item.key || JS.hash(JSON.stringify(item.data));
      item.key = key;
      if (JS.saved.has(item.type, key)) {
        JS.store.set('saved', JS.saved.all().filter(function (i) { return !(i.type === item.type && i.key === key); }));
        JS.bus.emit('saved'); return false;
      }
      JS.saved.add(item); return true;
    },
    clear: function (type) {
      JS.store.set('saved', type ? JS.saved.all().filter(function (i) { return i.type !== type; }) : []);
      JS.bus.emit('saved');
    }
  };
  /* nome personalizado e favorito dentro dos salvos (campos novos: os antigos continuam iguais) */
  JS.saved.update = function (id, patch) {
    var list = JS.saved.all(), hit = null;
    list.forEach(function (i) { if (i.id === id) { Object.assign(i, patch); hit = i; } });
    if (hit) { JS.store.set('saved', list); JS.bus.emit('saved'); }
    return hit;
  };
  JS.saved.byKey = function (type, key) { return JS.saved.all().filter(function (i) { return i.type === type && i.key === key; })[0] || null; };
  JS.saved.setFav = function (item, fav) {
    var rec = JS.saved.byKey(item.type, item.key || JS.hash(JSON.stringify(item.data)));
    if (!rec) { if (!fav) return null; rec = JS.saved.add(item); }
    return JS.saved.update(rec.id, { fav: !!fav });
  };

  JS.history = {
    all: function () { return JS.store.get('history', []); },
    add: function (item) {
      var list = JS.history.all();
      var key = item.key || JS.hash(JSON.stringify(item.data) + item.type);
      /* evita repetir o mesmo item em sequência */
      if (list[0] && list[0].type === item.type && list[0].key === key) { list[0].ts = Date.now(); JS.store.set('history', list); return list[0]; }
      var rec = { id: JS.uid(), key: key, type: item.type, title: item.title, sub: item.sub || '', data: item.data, ts: Date.now() };
      list.unshift(rec);
      if (list.length > 100) list.length = 100;
      JS.store.set('history', list); JS.bus.emit('history'); return rec;
    },
    remove: function (id) { JS.store.set('history', JS.history.all().filter(function (i) { return i.id !== id; })); JS.bus.emit('history'); },
    clear: function () { JS.store.set('history', []); JS.bus.emit('history'); }
  };
  JS.lookup = function (id) {
    return JS.saved.all().concat(JS.history.all()).filter(function (i) { return i.id === id; })[0] || null;
  };
  JS.TYPES = {
    sensi: { label: 'Sensibilidade', icon: 'crosshair', route: 'sensi' },
    hud: { label: 'Botão de tiro', icon: 'fire', route: 'hud' },
    brevent: { label: 'Comando', icon: 'terminal', route: 'brevent-lib' },
    fullred: { label: 'Full Vermelho', icon: 'reddot', route: 'fullred' },
    optimize: { label: 'Otimização', icon: 'chip', route: 'otimizar' },
    liso: { label: 'Celular liso', icon: 'bolt', route: 'liso' }
  };

  /* -------------------------------------------------------------- toast/copiar */
  var toastTimer;
  JS.toast = function (msg, kind, ms) {
    var t = document.getElementById('toast'); if (!t) return;
    t.textContent = msg; t.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 2200);
  };
  JS.copy = function (text, okMsg) {
    function fallback() {
      var ok = false, ta = JS.h('textarea', { 'aria-hidden': 'true', readonly: true, style: { position: 'fixed', top: '0', left: '0', opacity: '0', fontSize: '16px' } });
      ta.value = text; document.body.appendChild(ta); ta.focus(); ta.select();
      try { ta.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta); return ok;
    }
    function done(ok) {
      if (ok) { JS.toast(okMsg || 'Copiado', 'ok'); JS.vibe(12); }
      else JS.toast('Não deu para copiar automaticamente. Toque e segure no texto para copiar.', 'warn', 3600);
      return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return done(true); }, function () { return done(fallback()); });
    }
    return Promise.resolve(done(fallback()));
  };
  /* feedback visual no botão depois de copiar */
  JS.flash = function (btn, label) {
    if (!btn) return;
    var old = btn.dataset.lbl || (btn.dataset.lbl = btn.textContent);
    var had = btn.classList.contains('ok');
    btn.classList.add('ok');
    if (label !== false && btn.querySelector('.t')) btn.querySelector('.t').textContent = label || 'Copiado';
    clearTimeout(btn._ft);
    btn._ft = setTimeout(function () {
      if (!had) btn.classList.remove('ok');
      if (btn.querySelector('.t')) btn.querySelector('.t').textContent = old;
    }, 1400);
  };

  /* ----------------------------------------------------------- folha/dialog */
  JS.sheet = function (o) {
    var layer = document.getElementById('layer');
    var scrim = JS.h('div', { class: 'scrim' });
    var body = JS.h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Janela' });
    function close() {
      var had = scrim.parentNode || body.parentNode;
      if (scrim.parentNode) layer.removeChild(scrim); if (body.parentNode) layer.removeChild(body); document.removeEventListener('keydown', onKey);
      if (had && o.onClose) { var f = o.onClose; o.onClose = null; f(); }
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    if (o.title) body.appendChild(JS.h('h3', { text: o.title }));
    if (o.body) body.appendChild(typeof o.body === 'string' ? JS.h('p', { class: 'note', text: o.body }) : o.body);
    if (o.actions && o.actions.length) {
      var acts = JS.h('div', { class: 'acts' });
      o.actions.forEach(function (a) {
        acts.appendChild(JS.h('button', {
          class: a.kind === 'primary' ? 'btn sm' : ('ghost' + (a.kind === 'danger' ? ' danger' : '')), type: 'button', text: a.label,
          onClick: function () { if (a.onClick) a.onClick(); if (a.close !== false) close(); }
        }));
      });
      body.appendChild(acts);
    }
    scrim.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    layer.appendChild(scrim); layer.appendChild(body);
    return { close: close, el: body };
  };
  JS.closeLayer = function () { var l = document.getElementById('layer'); if (l) JS.empty(l); };
  JS.confirm = function (title, msg, okLabel, danger) {
    return new Promise(function (res) {
      var done = false;
      function fin(v) { if (!done) { done = true; res(v); } }
      var s = JS.sheet({
        title: title, body: msg,
        actions: [
          { label: 'Cancelar', onClick: function () { fin(false); } },
          { label: okLabel || 'Confirmar', kind: danger ? 'danger' : 'primary', onClick: function () { fin(true); } }
        ]
      });
      var scrim = document.querySelector('#layer .scrim');
      if (scrim) scrim.addEventListener('click', function () { fin(false); });
    });
  };

  /* ---------------------------------------------------------------- roteador */
  JS.router = {
    routes: {}, dispose: null, ctx: null,
    add: function (name, mod) { this.routes[name] = mod; },
    parse: function () {
      var raw = (location.hash || '').replace(/^#\/?/, ''), q = raw.indexOf('?');
      var path = q < 0 ? raw : raw.slice(0, q), qs = q < 0 ? '' : raw.slice(q + 1), query = {};
      qs.split('&').forEach(function (p) { if (!p) return; var kv = p.split('='); query[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); });
      return { path: path || 'menu', query: query };
    },
    go: function (path, replace) {
      var t = '#/' + path;
      if (replace) { try { history.replaceState(null, '', t); } catch (e) { location.hash = t; return; } this.render(); } else if (location.hash === t) this.render(); else location.hash = t;
    },
    render: function () {
      var ctx = this.parse(), mod = this.routes[ctx.path];
      if (!mod) { ctx = { path: 'menu', query: {} }; mod = this.routes.menu; }
      if (this.dispose) { try { this.dispose(); } catch (e) { console.error(e); } this.dispose = null; }
      JS.closeLayer();
      document.body.classList.remove('immersive');
      var view = document.getElementById('view'); JS.empty(view);
      var page = JS.h('div', { class: 'page', dataset: { page: ctx.path } }); view.appendChild(page);
      document.body.setAttribute('data-route', ctx.path);
      document.getElementById('page-title').textContent = mod.title || '';
      document.title = (mod.title ? mod.title + ' · ' : '') + 'Jhônata Sensi';
      var back = document.getElementById('btn-back');
      back.setAttribute('href', '#/' + (mod.parent || 'menu'));
      back.setAttribute('aria-label', mod.parent ? 'Voltar' : 'Voltar ao menu');
      var tab = mod.tab || ctx.path;
      JS.$$('#tabbar a').forEach(function (a) { a.classList.toggle('on', a.dataset.tab === tab); });
      JS.tabPill && JS.tabPill();
      this.ctx = ctx;
      try {
        var res = mod.render(page, ctx);
        this.dispose = typeof res === 'function' ? res : (res && res.destroy) || null;
      } catch (err) {
        console.error(err);
        JS.empty(page);
        page.appendChild(JS.h('div', { class: 'empty' },
          JS.h('b', { text: 'Algo deu errado' }),
          JS.h('p', { text: 'Esta tela não carregou direito. Volte ao menu e tente de novo.' }),
          JS.h('a', { class: 'btn sm mt2', href: '#/menu' }, 'Voltar ao menu')));
      }
      window.scrollTo(0, 0);
      view.focus({ preventScroll: true });
      JS.bus.emit('route', ctx);
    },
    start: function () {
      var self = this;
      window.addEventListener('hashchange', function () { self.render(); });
      this.render();
    }
  };

  /* erros inesperados: não derrubam o app, só avisam uma vez */
  var lastErr = 0;
  window.addEventListener('error', function (e) {
    console.error(e.error || e.message);
    if (Date.now() - lastErr > 6000) { lastErr = Date.now(); JS.toast('Algo falhou aqui. Se repetir, reabra o app.', 'warn', 3200); }
  });
  window.addEventListener('unhandledrejection', function (e) { console.error(e.reason); });

  /* ------------------------------------------------- instalação / atualização */
  JS.isStandalone = function () {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  };
  JS.install = { deferred: null };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); JS.install.deferred = e; JS.bus.emit('installable'); });
  window.addEventListener('appinstalled', function () { JS.install.deferred = null; JS.bus.emit('installed'); JS.toast('App instalado. Abra pela tela inicial.', 'ok', 3200); });
  JS.install.prompt = function () {
    var d = JS.install.deferred; if (!d) return Promise.resolve('indisponivel');
    d.prompt();
    return d.userChoice.then(function (c) { JS.install.deferred = null; return c.outcome; });
  };
  JS.sw = {
    reg: null, waiting: null,
    register: function () {
      if (!('serviceWorker' in navigator) || window.JS_NO_SW) return Promise.resolve(null); /* JS_NO_SW: versão de teste embutida em outra página */
      var hadCtl = !!navigator.serviceWorker.controller, reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadCtl || reloading) { hadCtl = true; return; } reloading = true;
        JS.toast('Atualizando o aplicativo…', 'ok', 1400); setTimeout(function () { location.reload(); }, 1200);
      });
      function recheck() { if (JS.sw.reg) JS.sw.reg.update().catch(function () {}); }
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') recheck(); });
      setInterval(recheck, 30 * 60000);
      return navigator.serviceWorker.register('service-worker.js').then(function (reg) {
        JS.sw.reg = reg; setTimeout(recheck, 1500);
        function track(w) {
          w.addEventListener('statechange', function () {
            if (w.state === 'installed' && navigator.serviceWorker.controller) { JS.sw.waiting = w; JS.bus.emit('sw-update'); }
          });
        }
        if (reg.waiting && navigator.serviceWorker.controller) { JS.sw.waiting = reg.waiting; JS.bus.emit('sw-update'); }
        reg.addEventListener('updatefound', function () { if (reg.installing) track(reg.installing); });
        return reg;
      }).catch(function (e) { console.warn('SW:', e); return null; });
    },
    check: function () { return JS.sw.reg ? JS.sw.reg.update().then(function () { return !!(JS.sw.reg.waiting); }) : Promise.resolve(false); },
    apply: function () {
      var w = JS.sw.waiting || (JS.sw.reg && JS.sw.reg.waiting); if (!w) return;
      var reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloaded) return; reloaded = true; location.reload(); });
      w.postMessage('SKIP_WAITING');
    },
    version: function () {
      return new Promise(function (res) {
        if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return res(null);
        var done = false;
        function on(e) { if (e.data && e.data.type === 'VERSION') { done = true; navigator.serviceWorker.removeEventListener('message', on); res(e.data.versao); } }
        navigator.serviceWorker.addEventListener('message', on);
        navigator.serviceWorker.controller.postMessage('GET_VERSION');
        setTimeout(function () { if (!done) { navigator.serviceWorker.removeEventListener('message', on); res(null); } }, 1500);
      });
    }
  };

  JS.settings.apply();
})();

/* barra inferior: posiciona o indicador deslizante */
(function () {
  JS.tabPill = function () {
    var bar = document.getElementById('tabbar'); if (!bar) return;
    var pill = bar.querySelector('.tb-pill'), links = bar.querySelectorAll('a'), idx = -1;
    for (var i = 0; i < links.length; i++) if (links[i].classList.contains('on')) idx = i;
    if (!pill) return;
    if (idx < 0) { bar.classList.remove('rdy'); return; }
    var w = links[idx].offsetWidth, x = links[idx].offsetLeft;
    pill.style.width = w + 'px';
    if (!bar.classList.contains('rdy')) { pill.style.transition = 'none'; pill.style.transform = 'translateX(' + x + 'px)'; void pill.offsetWidth; pill.style.transition = ''; bar.classList.add('rdy'); }
    else pill.style.transform = 'translateX(' + x + 'px)';
  };
  window.addEventListener('resize', function () { JS.tabPill(); });
  try { var n = navigator; if ((n.hardwareConcurrency && n.hardwareConcurrency <= 6) || (n.deviceMemory && n.deviceMemory <= 4)) document.documentElement.classList.add('lite'); } catch (e) {}
})();
