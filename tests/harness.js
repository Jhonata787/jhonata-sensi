/* Carrega o motor do app em Node (sem navegador) para teste. Uso: const J = require('./harness.js')(); */
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load(files) {
  const root = path.resolve(__dirname, '..');
  const mem = {};
  const win = { JS: null };
  win.JS = {
    clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    uid: () => 'id' + Math.random().toString(36).slice(2, 9),
    hash: (s) => { let h = 5381; s = String(s); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); },
    norm: (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
    data: {}, engine: {}, tools: {}, ui: {},
    store: {
      get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d),
      set: (k, v) => { mem[k] = JSON.stringify(v); return true; },
      remove: (k) => { delete mem[k]; }
    },
    bus: { on() {}, off() {}, emit() {} }
  };
  win.window = win;
  const ctx = vm.createContext(win);
  (files || ['js/data/devices-1.js', 'js/data/devices-2.js', 'js/data/devices-3.js', 'js/data/profiles.js', 'js/data/v2.js', 'js/data/v9.js', 'js/lib/engine.js', 'js/lib/engine-v2.js', 'js/lib/engine-v9.js'])
    .forEach((f) => {
      const p = path.join(root, f);
      if (!fs.existsSync(p)) return;
      vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
    });
  win.JS._mem = mem;
  return win.JS;
};
