/* Testes do motor 9.0 (Node, sem navegador). Uso: node tests/v9.js */
const load = require('./harness.js');
const J = load(); const E = J.engine, D = J.data;
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; } else { fail++; console.log('  FALHA', m); } }
const K = D.FIELDS.map(f => f.k);
const db = E.buildDb(); const st = E.stateFromDb(db[100]);

/* perfis */
D.PROFILE9_ORDER.forEach(p => {
  const pi = E.profileInput(p, { speed: 7, priority: 'puxada', dist: 'curta', move: 'agressiva', fingers: 4 });
  ok(pi && pi.why.length, 'perfil ' + p + ' devolve entrada');
  const r = E.generateSensi(Object.assign({ device: st, mode: 'ranked', purpose: 'capa' }, pi));
  K.forEach(k => ok(Number.isInteger(r.values[k]) && r.values[k] >= 0 && r.values[k] <= 200, p + ' ' + k + ' em 0–200'));
  ok(r.values.scope2x <= r.values.redDot && r.values.scope4x <= r.values.scope2x && r.values.awm <= r.values.scope4x, p + ' ordem do zoom');
});
{ /* perfis distintos entre si */
  const sig = new Set(['capa', 'x1', 'ranqueada', 'agressivo', 'precisao'].map(p => JSON.stringify(E.generateSensi({ device: st, gen: E.profileInput(p).gen }).values)));
  ok(sig.size === 5, 'cinco perfis dão cinco resultados diferentes');
  const a = E.profileCustom({ speed: 9, priority: 'puxada', move: 'agressiva' }), b = E.profileCustom({ speed: 2, priority: 'controle', move: 'cautelosa', dist: 'longa' });
  ok(a.gen === 'agressivo' && b.gen === 'precisao' && b.player === 'longa', 'personalizado escolhe base pelas respostas');
  const va = E.generateSensi(Object.assign({ device: st }, a)).values, vb = E.generateSensi(Object.assign({ device: st }, b)).values;
  ok(va.geral > vb.geral, 'personalizado rápido > personalizado firme na Geral');
  ok(E.profileCustom({}).gen === 'ranqueada', 'personalizado vazio usa padrão equilibrado');
}

/* aprendizado: só com avaliações */
{
  ok(E.learn().n === 0 && !E.learn().active, 'sem avaliação não aprende');
  J.evo.add('k1', { capa: 3, controle: 2, precisao: 3, velocidade: 3, conforto: 3 }, '');
  ok(!E.learn().active, '1 avaliação não basta');
  J.evo.add('k2', { capa: 3, controle: 2, precisao: 3, velocidade: 3, conforto: 3 }, '');
  const l = E.learn();
  ok(l.active && l.bias.geral < 0 && l.bias.redDot < 0, 'controle baixo -> mira mais controlada');
  const base = E.generateSensi({ device: st, gen: 'ranqueada' }).values, adj = E.generateSensi({ device: st, gen: 'ranqueada', bias: l.bias }).values;
  ok(adj.geral < base.geral, 'o gerador aplica o viés aprendido');
  J.store.remove('evo');
  J.evo.add('a', { capa: 3, controle: 2, precisao: 3, velocidade: 2, conforto: 3 }, ''); J.evo.add('b', { capa: 3, controle: 2, precisao: 3, velocidade: 2, conforto: 3 }, '');
  ok(!E.learn().bias.geral, 'velocidade e controle baixos juntos: sem ajuste da Geral');
  J.store.remove('evo');
}

/* calibração 9.0 */
{
  const v = { geral: 170, redDot: 178, scope2x: 160, scope4x: 140, awm: 100, look: 60 };
  const r = E.calibrate9(v, { passando: 2, capa: 2, rapida: 1, movel: 2, distancia: 2, pv: 1 });
  ok(r.changes.length <= 3, 'no máximo 3 ajustes por rodada (' + r.changes.length + ')');
  K.forEach(k => ok(r.values[k] >= 0 && r.values[k] <= 200, 'calibrado ' + k));
  ok(r.changes.every(c => Math.abs(c.d) <= 8), 'ajustes graduais (até 8 pontos)');
  const d = E.calibrate9(v, { distancia: 2 });
  ok(d.values.scope4x < v.scope4x && d.values.awm < v.awm, 'distância maior baixa 4x e AWM');
  const m = E.calibrate9(v, { movel: 1 });
  ok(m.values.geral >= v.geral, 'alvo em movimento sem outra queixa não baixa a Geral');
  const none = E.calibrate9(v, {});
  ok(!none.changes.length, 'sem queixa, sem ajuste');
  ok(D.CALIB_Q9.length === 8, '8 perguntas');
}

/* analisador */
{
  const bad = E.analyze({ geral: 150, redDot: 150, scope2x: 160, scope4x: 170, awm: 175, look: 50 }, {});
  ok(bad.flags.some(f => f.k === 'ordem') && bad.coherence < 100 && bad.tips.length > 0 && bad.tips.length <= 3, 'detecta ordem do zoom invertida');
  const hi = E.analyze({ geral: 199, redDot: 199, scope2x: 180, scope4x: 160, awm: 120, look: 80 }, { device: st, gen: 'ranqueada', tags: ['controle'] });
  ok(!hi.flags.some(f => /ruim|errad/i.test(f.t)), 'valor alto não é chamado de ruim');
  ok(hi.diff && hi.pref.some(t => /controle/.test(t)), 'cruza preferência de controle com a Geral alta');
  const good = E.analyze({ geral: 160, redDot: 168, scope2x: 150, scope4x: 134, awm: 100, look: 60 }, {});
  ok(good.coherence === 100 && good.flags[0].k === 'ok', 'configuração coerente = 100');
}

/* armas */
{
  const v = { geral: 170, redDot: 178, scope2x: 160, scope4x: 140, awm: 100, look: 60 };
  const w = E.weaponProfile('ump', 'redDot', 'puxada', v);
  ok(w.values.redDot === 181 && w.values.geral === 172, 'UMP puxada ajusta Ponto Vermelho e Geral');
  const aw = E.weaponProfile('awm', 'awm', 'controle', v);
  ok(aw.field === 'awm' && aw.values.awm === 97 && aw.values.geral === 170, 'AWM só mexe no campo AWM');
  ok(D.WEAPONS.some(x => /Desert/.test(x.n) && /Águia/.test(x.n)), 'Desert Eagle e Águia do Deserto tratadas como a mesma arma');
  ok(E.weaponProfile('xx', 'redDot', 'puxada', v) === null, 'arma desconhecida devolve null');
}

/* leitura de saídas do Android */
{
  const bat = E.parse.battery('Current Battery Service state:\n  AC powered: false\n  USB powered: true\n  status: 2\n  health: 2\n  level: 82\n  scale: 100\n  voltage: 4123\n  temperature: 412\n  technology: Li-ion\n');
  ok(bat.level === 82 && bat.tempC === 41.2 && bat.status === 'carregando' && bat.usb, 'dumpsys battery');
  ok(E.parse.battery('qualquer coisa') === null, 'battery inválido = null');
  const pm = E.parse.procMem('MemTotal:        5812345 kB\nMemFree:          123456 kB\nMemAvailable:    2345678 kB\n');
  ok(pm.totalMb === 5676 && pm.availMb === 2291 && pm.usedPct === 60, '/proc/meminfo');
  const mi = E.parse.meminfo('Total RAM: 5,812,345K (status normal)\n Free RAM: 2,345,678K (  200,000K cached pss +  300,000K cached kernel)\n Used RAM: 3,100,000K\n\nTotal PSS by process:\n    512,000K: com.dts.freefireth (pid 4321 / activities)\n    300,100K: com.whatsapp (pid 1111 / services)\n    280,000K: system (pid 900)\n    150,000K: com.instagram.android (pid 2222 / activities)\n    90,000K: com.google.android.gms.persistent (pid 700)\n\nTotal PSS by OOM adjustment:\n    999,999K: Native\n');
  ok(mi.procs.length === 5 && mi.totalMb === 5676 && mi.procs[0].mb === 500, 'dumpsys meminfo lista 5 processos');
  const cl = E.classifyProcs(mi.procs);
  ok(cl.candidates.map(p => p.name).join() === 'com.whatsapp,com.instagram.android', 'candidatos = WhatsApp e Instagram');
  ok(cl.protectedList.some(p => p.name === 'com.dts.freefireth') && cl.protectedList.some(p => p.name === 'system') && cl.protectedList.some(p => /gms/.test(p.name)), 'protegidos: jogo, sistema e Google Play Services');
  const wm = E.parse.wm('Physical size: 1080x2400\nPhysical density: 440\nOverride density: 420');
  ok(wm.w === 1080 && wm.dpi === 440 && wm.override === 420, 'wm size e density');
  ok(E.tempLevel(41).k === 'warm' && E.tempLevel(46).k === 'hot' && E.tempLevel(30).k === 'ok' && E.tempLevel(null) === null, 'níveis de temperatura');
}

/* QR / compartilhar */
{
  const card = { gen: 'capa', device: 'Galaxy A15', name: 'João da Capa', values: { geral: 166, redDot: 174, scope2x: 154, scope4x: 140, awm: 104, look: 64 } };
  const p = E.qrPayload(card, false);
  ok(p === 'JS9|1|C|166,174,154,140,104,64' && !/João|Galaxy/.test(p), 'QR sem nome nem aparelho por padrão');
  ok(/\|Galaxy A15$/.test(E.qrPayload(card, true)), 'QR com modelo quando pedido');
  const back = E.qrParse(p);
  ok(back.gen === 'capa' && back.values.awm === 104, 'ida e volta do QR');
  ok(E.qrParse('JS9|1|C|166,174,154,140,104,999') === null && E.qrParse('lixo') === null && E.qrParse('JS9|1|Z|1,2,3,4,5,6') === null, 'QR inválido recusado');
  ok(E.shareText(card).indexOf('Geral: 166') > -1, 'texto de compartilhamento');
}

/* HUD */
{
  [2, 3, 4, 5].forEach(n => {
    const l = E.hud9.layout(n);
    ok(E.hud9.valid(l), 'modelo de ' + n + ' dedos válido');
    const fire = ['fire1', 'fire2', 'fire3'].filter(id => l.els[id].on).length;
    ok(fire === Math.min(3, Math.max(1, n === 2 ? 1 : n === 3 ? 2 : 3)), n + ' dedos: ' + fire + ' botões de tiro');
    D.HUD9_ORDER.forEach(id => { const c = E.hud9.clampEl(l.els[id], 2.22); ok(c.x > 0 && c.x < 1 && c.y > 0 && c.y < 1, n + ' ' + id + ' dentro da tela'); });
  });
  const c = E.hud9.clampEl({ on: true, x: 5, y: -3, size: 500, op: 5 }, 2.22);
  ok(c.x < 1 && c.y > 0 && c.size === 200 && c.op === 30, 'clamp segura posição, tamanho e opacidade');
  ok(!E.hud9.valid({ els: {} }) && !E.hud9.valid(null), 'layout inválido recusado');
}

/* backup */
{
  const store = J.store; store.set('saved', [{ id: 'a1', type: 'sensi', key: 'k1', title: 'Teste', sub: '', ts: 5, data: { values: { geral: 1, redDot: 2, scope2x: 3, scope4x: 4, awm: 5, look: 6 } } }]);
  store.set('dpi.cfg', { dpi: 420 }); store.set('hud9', { layouts: { x: E.hud9.layout(3) }, byFingers: {}, cur: null });
  const dump = {}; ['saved', 'dpi.cfg', 'hud9', 'evo'].forEach(k => { const v = store.get(k, undefined); if (v !== undefined) dump[k] = v; });
  const bk = E.backupBuild(null, dump, {}); const txt = JSON.stringify(bk);
  const v = E.backupValidate(txt);
  ok(v.ok && !v.warnings.length && v.info.keys.length === 3, 'backup válido passa sem avisos');
  ok(E.backupSummary(v.data).some(r => r[0] === 'Sensibilidades salvas' && r[1] === 1), 'resumo do backup');
  ok(!E.backupValidate('não é json').ok && !E.backupValidate('{"app":"outro","format":1,"data":{}}').ok && !E.backupValidate(JSON.stringify(Object.assign({}, bk, { format: 99 }))).ok, 'recusa lixo, app errado e formato futuro');
  ok(!E.backupValidate(JSON.stringify({ app: 'jhonata-sensi', format: 1, data: {} })).ok, 'recusa backup vazio');
  ok(!E.backupValidate('x'.repeat(E.BACKUP_MAX + 1)).ok, 'recusa arquivo enorme');
  const tampered = JSON.parse(txt); tampered.data['dpi.cfg'].dpi = 999;
  ok(E.backupValidate(JSON.stringify(tampered)).warnings.some(w => /integridade/.test(w)), 'detecta arquivo alterado');
  const evil = { app: 'jhonata-sensi', format: 1, data: { saved: [{ id: 'z', type: 'sensi', key: 'q', title: 'x', data: { values: { geral: 999 } } }, { id: 'y', type: 'virus', key: 'q', data: {} }, 5], __proto__: { a: 1 }, 'constructor': 1, evo: [], hacker: { a: 1 } } };
  const ve = E.backupValidate(JSON.stringify(evil));
  ok(!ve.ok || (!ve.data.saved || ve.data.saved.length === 0) && !('hacker' in ve.data) && !('evo' in ve.data), 'itens inválidos, tipos errados e chaves desconhecidas são descartados');
  /* mesclar não apaga */
  store.set('saved', [{ id: 'mine', type: 'sensi', key: 'own', title: 'Minha', ts: 9, data: { values: { geral: 1, redDot: 2, scope2x: 3, scope4x: 4, awm: 5, look: 6 } } }]);
  store.set('dpi.cfg', { dpi: 400 });
  E.backupApply(v.data, 'merge', store);
  ok(store.get('saved', []).length === 2 && store.get('dpi.cfg', {}).dpi === 400, 'mesclar soma itens e mantém o DPI atual');
  E.backupApply(v.data, 'replace', store);
  ok(store.get('saved', []).length === 1 && store.get('dpi.cfg', {}).dpi === 420, 'substituir troca as chaves do backup');
}

/* assistente */
{
  const v = { geral: 170, redDot: 178, scope2x: 160, scope4x: 140, awm: 100, look: 60 };
  const a = E.assist('Minha mira está passando da cabeça', { values: v });
  ok(a.kind === 'adjust' && a.values.geral < v.geral && /gradualmente/.test(a.text), 'passando da cabeça reduz aos poucos');
  const c = E.assist('está difícil puxar capa', { values: v });
  ok(c.values.redDot > v.redDot && /Geral e o Ponto Vermelho/.test(c.text), 'difícil puxar capa mexe no Ponto Vermelho');
  ok(/Nenhuma sensibilidade garante/.test(E.assist('quero sempre acertar a cabeça 100%', { values: v }).text), 'não promete acerto');
  ok(E.assist('blablabla xyz', {}).kind === 'info', 'não entendi = pergunta de volta');
  ok(/Gere ou escolha/.test(E.assist('mira lenta', {}).text), 'sem valores pede para gerar primeiro');
  ok(/não é a sensibilidade/.test(E.assist('o que é dpi?', {}).text), 'explica DPI');
}

/* comparador */
{
  const a = E.stateFromDb(db[10]), b = E.stateFromDb(db[600]);
  const c = E.compareDevices(a, b);
  ok(c.rows.length >= 10 && c.rows[0].a.indexOf('não consta') > -1, 'comparador não inventa processador');
  ok(c.influence.some(t => /não significa/.test(t)), 'aviso de que spec maior não é sensi maior');
}

/* desempenho */
ok(E.perfAdvice({ ram: 3, jank: 12, charging: true }).length >= 3 && E.perfAdvice({}).length === 1, 'recomendações de desempenho por regra');

console.log(fail ? 'FALHAS: ' + fail + ' (de ' + (pass + fail) + ')' : 'OK v9: ' + pass + ' verificações');
process.exit(fail ? 1 : 0);
