/* 1) o motor novo, sem opções novas, dá EXATAMENTE os mesmos números do motor antigo.
   2) cada modo de geração dá resultado próprio, dentro de 0–200, com a ordem do zoom certa. */
const load = require('./harness.js');
const J = load(); const E = J.engine, D = J.data;
const old = require('./snapshot-old.json');
const db = E.buildDb(); const byId = {}; db.forEach(d => byId[d.id] = d);
let bad = 0;
old.forEach(o => {
  const [id, mode, purpose, style, player, variant] = o.k.split('|');
  const r = E.generateSensi({ device: E.stateFromDb(byId[id]), mode, purpose, style, player, level: 5, variant: +variant });
  if (JSON.stringify(r.values) !== JSON.stringify(o.v)) { if (bad++ < 3) console.log('DIFERENTE', o.k, o.v, r.values); }
});
console.log(bad ? 'REGRESSÃO: ' + bad + ' casos mudaram' : 'OK regressão: ' + old.length + ' casos idênticos ao motor antigo');

let fails = 0; const fk = D.FIELDS.map(f => f.k);
const step = Math.floor(db.length / 80), sums = {}, cnt = {};
for (let i = 0; i < db.length; i += step) {
  const st = E.stateFromDb(db[i]);
  const res = {};
  D.GEN_ORDER.forEach(g => {
    const r = E.generateSensi({ device: st, mode: 'ranked', purpose: 'equil', style: 'equil', player: 'equil', gen: g, dpi: 420, fingers: 3, tags: ['puxada'] });
    res[g] = r.values; const v = r.values;
    fk.forEach(k => { if (!(v[k] >= 0 && v[k] <= 200) || !Number.isInteger(v[k])) { fails++; console.log('fora', g, k, v[k]); } });
    if (v.scope2x > v.redDot || v.scope4x > v.scope2x || v.awm > v.scope4x) { fails++; console.log('ordem', g, db[i].id, v); }
    fk.forEach((k, j) => { sums[g] = sums[g] || []; sums[g][j] = (sums[g][j] || 0) + v[k]; });
    cnt[g] = (cnt[g] || 0) + 1;
    const r2 = E.generateSensi({ device: st, mode: 'ranked', purpose: 'equil', style: 'equil', player: 'equil', gen: g, dpi: 420, fingers: 3, tags: ['puxada'] });
    if (JSON.stringify(r2.values) !== JSON.stringify(v)) { fails++; console.log('não determinístico'); }
  });
  const sig = D.GEN_ORDER.map(g => JSON.stringify(res[g]));
  if (new Set(sig).size < 5) { fails++; if (fails < 6) console.log('modos iguais em', db[i].id); }
}
D.GEN_ORDER.forEach(g => console.log(g.padEnd(10), sums[g].map(s => (s / cnt[g]).toFixed(0)).join(' '), ' PV-Geral=' + ((sums[g][1] - sums[g][0]) / cnt[g]).toFixed(1)));
{ const r = E.generateSensi({ device: E.stateFromDb(db[5]), gen: 'capa', dpi: 400, fingers: 4, tags: ['puxada'] }); if (r.meta.genLabel !== 'Modo Capa' || r.meta.dpi !== 400 || r.input.gen !== 'capa' || !r.parts.some(p => /Modo Capa/.test(p.label))) { fails++; console.log('meta/parts do modo ausentes', r.meta.genLabel); } }
console.log(fails ? 'FALHAS: ' + fails : 'OK modos: faixa 0–200, ordem do zoom, determinismo e 5 resultados distintos');
process.exit(bad || fails ? 1 : 0);
