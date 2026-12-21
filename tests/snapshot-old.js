/* Gera a foto (snapshot) das saídas do motor ANTES da atualização. Rodar uma vez no commit antigo. */
const load = require('./harness.js');
const J = load(['js/data/devices-1.js', 'js/data/devices-2.js', 'js/data/devices-3.js', 'js/data/profiles.js', 'js/lib/engine.js']);
const E = J.engine, D = J.data;
const db = E.buildDb();
const out = [];
const step = Math.max(1, Math.floor(db.length / 120));
const modes = ['ranked', 'x1', 'all'];
for (let i = 0; i < db.length; i += step) {
  const st = E.stateFromDb(db[i]);
  modes.forEach((mode) => {
    const purposes = Object.keys(D.PURPOSES[mode].items);
    ['equil', 'rapida', 'precisa', 'muito'].forEach((style, si) => {
      const purpose = purposes[(i + si) % purposes.length];
      const player = Object.keys(D.PLAYERS)[(i + si) % 4];
      const variant = (i + si) % D.VARIANTS.length;
      const r = E.generateSensi({ device: st, mode, purpose, style, player, level: 5, variant });
      out.push({ k: [db[i].id, mode, purpose, style, player, variant].join('|'), v: r.values, c: r.ceil, cl: r.clamped });
    });
  });
}
require('fs').writeFileSync(__dirname + '/snapshot-old.json', JSON.stringify(out));
console.log('snapshot:', out.length, 'casos');
