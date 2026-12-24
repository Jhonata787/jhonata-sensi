/* Teste ponta a ponta: o app (Chrome headless) falando com o servidor KEY MANAGER de verdade.
   Uso: KEY_MANAGER=/caminho/jhonata-sensi-key-manager PLAYWRIGHT_PATH=... node tests/e2e-key.js */
process.removeAllListeners('warning');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), assert = require('assert');
const MGR = process.env.KEY_MANAGER || path.join(__dirname, '..', '..', 'jhonata-sensi-key-manager');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { createApp } = require(path.join(MGR, 'tests/worker-harness'));
const ROOT = path.join(__dirname, '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
let n = 0; const ok = x => { n++; console.log('  ok  ' + x); };
(async () => {
  const appSrv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(r => appSrv.listen(0, '127.0.0.1', r)); const APP = 'http://127.0.0.1:' + appSrv.address().port;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ek-')), M = createApp({ dataDir: dir, port: 0, quiet: true, adminPassword: 'Senha-Teste-1', origins: [APP] }); const mp = await M.start(), API = 'http://127.0.0.1:' + mp + '/api/app';
  let ck = ''; const adm = async (m, p, b) => { const r = await fetch('http://127.0.0.1:' + mp + '/api/admin' + p, { method: m, headers: { 'content-type': 'application/json', 'x-requested-with': 'keymanager', cookie: ck }, body: b ? JSON.stringify(b) : undefined }); if (p === '/login') ck = r.headers.get('set-cookie').split(';')[0]; return r.json(); };
  await adm('POST', '/login', { password: 'Senha-Teste-1' });
  const mk = async d => (await adm('POST', '/keys', { days: d, count: 1 })).keys[0];
  const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const newCtx = async () => { const c = await br.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block' }); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
  const hash = p => p.evaluate(() => location.hash);
  const waitApp = async p => { await p.waitForFunction(() => window.JS && JS.router && !document.getElementById('splash')); await p.waitForTimeout(200); };
  const setEndpoint = async (p, url) => { await p.evaluate(u => { JS.access.state.setEndpoint(u); }, url); };

  const p = await newCtx(); await p.addInitScript(() => { if (!localStorage.getItem('__s')) { localStorage.setItem('__s', '1'); localStorage.setItem('jhs.access.cfg', JSON.stringify({ endpoint: '', off: true })); } }); await p.goto(APP + '/#/sensi'); await waitApp(p);
  assert.equal(await hash(p), '#/sensi'); ok('sem servidor configurado nenhuma função é bloqueada');
  await p.goto(APP + '/#/ativar'); await waitApp(p); assert(/Ative seu acesso/.test(await p.textContent('.ky-hero'))); assert((await p.locator('.ky-inp').count()) === 1 && await p.locator('button:has-text("ATIVAR KEY")').count() === 1); ok('tela "Ative seu acesso"');
  await p.fill('.ky-inp', 'JSEN-AAAA-AAAA-AAAA-AAAA'); await p.click('button:has-text("ATIVAR KEY")'); await p.waitForSelector('.ky-msg'); assert(/Servidor não configurado/.test(await p.textContent('.ky-msg'))); ok('sem servidor: mensagem honesta, sem fingir ativação');

  await p.fill('details input.inp', API); await p.click('details button:has-text("Salvar")'); await waitApp(p); await p.waitForTimeout(300);
  await p.locator('summary:has-text("Servidor de KEYs")').click(); await p.click('details button:has-text("Testar conexão")'); await p.waitForSelector('.ky-msg.ok'); ok('configurar e testar conexão com o servidor real');
  await p.goto(APP + '/#/sensi'); await waitApp(p); assert(/^#\/ativar/.test(await hash(p))); ok('com servidor e sem KEY: função bloqueada, vai para ativação');
  await p.fill('.ky-inp', 'JSEN-AAAA-AAAA-AAAA-AAAA'); await p.click('button:has-text("ATIVAR KEY")'); await p.waitForSelector('.ky-msg.bad'); assert(/Essa KEY é inválida\./.test(await p.textContent('.ky-msg'))); ok('KEY inválida (resposta do servidor)');
  const k30 = await mk(30);
  await p.fill('.ky-inp', k30.code.toLowerCase()); await p.click('button:has-text("ATIVAR KEY")'); await p.waitForSelector('.sheet'); assert(/KEY ativada com sucesso!/.test(await p.textContent('.ky-msg'))); assert(/Sua assinatura está ativa\./.test(await p.textContent('.ky-msg'))); ok('ativação real: "KEY ativada com sucesso!"');
  const ids = await p.locator('.ky-code b').allTextContents(); const ACC = ids[0], REC = ids[1]; assert(/^JS-/.test(ACC) && REC.length >= 24); ok('código de recuperação exibido uma vez');
  await p.click('.sheet button:has-text("Já guardei")'); await p.waitForFunction(() => location.hash.indexOf('minha-key') >= 0); await p.waitForSelector('.ky-status');
  let txt = await p.textContent('.ky-status'); assert(/SEU ACESSO ESTÁ ATIVO/.test(txt) && /Plano: 30 dias/.test(txt) && /Faltam 30 dias para sua KEY expirar\./.test(txt), txt); ok('Minha KEY: "SEU ACESSO ESTÁ ATIVO · Plano: 30 dias · Faltam 30 dias"');
  const panel = await p.textContent('.panel'); assert(panel.includes('••••-••••-••••-••••-' + k30.code.slice(-4)) && !panel.includes(k30.code) && panel.includes(ACC)); ok('KEY parcialmente oculta e ID da conta');
  await p.goto(APP + '/#/sensi'); await waitApp(p); assert.equal(await hash(p), '#/sensi'); ok('com KEY válida o app libera as funções');

  /* progresso na conta */
  await p.evaluate(() => { JS.store.set('dpi.cfg', { dpi: 1234, marca: 'teste' }); JS.store.set('player.cfg', { nick: 'Jogador Teste' }); });
  await p.goto(APP + '/#/minha-key'); await waitApp(p); await p.locator('summary:has-text("Conta e progresso")').click(); await p.click('button:has-text("Salvar progresso agora")'); await p.waitForFunction(() => /Progresso salvo/.test(document.getElementById('toast').textContent)); ok('progresso salvo na conta (servidor)');
  const ls = await p.evaluate(() => ({ a: JSON.parse(localStorage.getItem('jhs.access.acct')), i: JSON.parse(localStorage.getItem('jhs.access.install')) })); const srv = await (await fetch(API + '/data', { headers: { authorization: 'Bearer ' + ls.a.id + '.' + ls.a.secret, 'x-install-id': ls.i } })).json(); assert.equal(srv.data.data['dpi.cfg'].dpi, 1234); ok('servidor realmente guardou os dados');

  /* reuso por outra conta */
  const q = await newCtx(); await q.goto(APP + '/#/ativar'); await waitApp(q); await setEndpoint(q, API); await q.reload(); await waitApp(q);
  await q.fill('.ky-inp', k30.code); await q.click('button:has-text("ATIVAR KEY")'); await q.waitForSelector('.ky-msg.bad'); assert(/Essa KEY já foi utilizada\./.test(await q.textContent('.ky-msg'))); ok('KEY já usada por outra conta é recusada');
  await q.goto(APP + '/#/sensi'); await waitApp(q); assert(/^#\/ativar/.test(await hash(q))); ok('segunda conta continua bloqueada');

  /* renovação / revogação pelo painel e o app percebe */
  const kid = (await adm('GET', '/keys?search=' + k30.id)).items[0].id;
  await adm('POST', '/keys/' + kid + '/renew', { days: 10 }); await p.goto(APP + '/#/minha-key'); await waitApp(p); await p.click('button:has-text("Atualizar do servidor")'); await p.waitForFunction(() => /Faltam 40 dias/.test(document.querySelector('.ky-status').textContent)); ok('renovação (+10) aparece no app: Faltam 40 dias');
  assert((await p.textContent('.ky-hrow >> nth=0')).length > 0); ok('histórico de renovações no app');
  await adm('POST', '/keys/' + kid + '/revoke', {}); await p.click('button:has-text("Atualizar do servidor")'); await p.waitForFunction(() => /REVOGADA/.test(document.querySelector('.ky-status').textContent)); ok('revogação detectada pelo app');
  await p.goto(APP + '/#/sensi'); await waitApp(p); assert(/^#\/ativar/.test(await hash(p))); ok('revogada: funções bloqueadas');
  await adm('POST', '/keys/' + kid + '/unrevoke', {}); await p.goto(APP + '/#/minha-key'); await waitApp(p); await p.waitForFunction(() => /ATIVO/.test(document.querySelector('.ky-status').textContent)); ok('reativada: app volta a ficar ativo');

  /* expiração local (relógio avançado 60 dias, sem internet) */
  await p.waitForTimeout(800); await p.context().setOffline(true);
  await p.evaluate(() => { const r = Date.now.bind(Date); Date.now = () => r() + 60 * 864e5; JS.router.go('sensi'); }); await p.waitForFunction(() => /^#\/ativar/.test(location.hash), null, { timeout: 5000 }); ok('KEY vencida: app bloqueia sozinho, sem internet, pela data de validade');
  await p.context().setOffline(false);

  /* atualização do app não apaga nada */
  const r = await newCtx(); await r.goto(APP + '/#/menu'); await waitApp(r); await setEndpoint(r, API);
  await r.evaluate(() => { JS.store.set('player.cfg', { nick: 'Local' }); JS.store.set('app.ver', '9.0.0'); });
  await r.reload(); await waitApp(r); assert.equal((await r.evaluate(() => JS.store.get('player.cfg', {}).nick)), 'Local'); assert.equal(await r.evaluate(() => JS.store.get('app.ver')), '10.3.0'); ok('atualização de versão preserva os dados locais');

  /* limite de aparelhos: a KEY tem 1 vaga → o 2º aparelho é bloqueado com a mensagem certa */
  const s = await newCtx(); await s.goto(APP + '/#/ativar'); await waitApp(s); await setEndpoint(s, API); await s.reload(); await waitApp(s);
  await s.evaluate(() => JS.store.set('player.cfg', { nick: 'Já tinha aqui' }));
  const doRecover = async () => { await s.click('button:has-text("Já tenho conta")'); await s.fill('.sheet input >> nth=0', ACC); await s.fill('.sheet input >> nth=1', REC); await s.click('.sheet button:has-text("Recuperar")'); };
  await doRecover(); await s.waitForSelector('.sheet .ky-msg'); assert(/dispositivos permitidos/.test(await s.textContent('.sheet .ky-msg'))); ok('2º aparelho com limite 1: bloqueado com "todos os dispositivos permitidos já estão em uso"');
  assert.equal((await p.evaluate(async () => (await JS.access.client.status()).code)), 'ok'); ok('o aparelho que já estava vinculado continua funcionando');
  await s.keyboard.press('Escape'); await s.evaluate(() => { var b = document.querySelector('.sheet .close, .sheet [aria-label="Fechar"]'); if (b) b.click(); });

  /* admin aumenta o limite → o 2º aparelho entra, e o 1º continua valendo */
  const acc = (await adm('GET', '/accounts/' + ACC)); const keyId = acc.keys[0].id;
  assert.equal((await adm('POST', '/keys/' + keyId + '/devices', { max: 2 })).maxDevices, 2);
  await s.reload(); await waitApp(s); await doRecover();
  await s.waitForFunction(() => /recuperados/.test(document.getElementById('toast').textContent)); ok('limite aumentado pelo admin: conta recuperada em aparelho novo');
  assert.equal(await s.evaluate(() => JS.store.get('dpi.cfg', {}).dpi), 1234); assert.equal(await s.evaluate(() => JS.store.get('player.cfg', {}).nick), 'Já tinha aqui'); ok('progresso voltou sem apagar o que já existia no aparelho');
  await s.goto(APP + '/#/sensi'); await waitApp(s); assert.equal(await hash(s), '#/sensi'); ok('após recuperar a conta, acesso válido continua');
  assert.equal((await p.evaluate(async () => (await JS.access.client.status()).code)), 'ok'); ok('com 2 vagas, os dois aparelhos funcionam ao mesmo tempo');
  const dv = await s.evaluate(() => JS.access.state.get().devices); assert.deepEqual(dv, { used: 2, max: 2 }); ok('app mostra aparelhos em uso/permitidos vindos do servidor');

  /* perfil: nome e foto definidos no painel aparecem no app (bolinha no topo e tela Meu perfil) */
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  assert.equal((await adm('POST', '/accounts/' + ACC + '/profile', { name: 'Fulano Teste', avatar: PNG })).name, 'Fulano Teste');
  await s.goto(APP + '/#/menu'); await waitApp(s); await s.evaluate(() => JS.access.refresh()); await s.waitForSelector('#tb-ava img', { timeout: 8000 }); ok('bolinha com a foto aparece no topo do app');
  await s.click('#tb-ava'); await s.waitForSelector('.pf-hero'); const pf = await s.textContent('.pf-hero'); assert(/Fulano Teste/.test(pf) && /KEY ativa/.test(pf)); ok('ao tocar na bolinha abre o perfil completo');
  const tx = await s.textContent('#view'); assert(/Data de ativação/.test(tx) && /Dias restantes/.test(tx) && /Permitidos/.test(tx) && /MINHAS ESTATÍSTICAS/.test(tx)); ok('perfil mostra plano, datas, dias restantes, aparelhos e estatísticas');
  await s.evaluate(() => { JS.saved.add({ type: 'sensi', title: 'x', data: { a: 1 } }); JS.stats.inc('gen'); JS.stats.inc('gen'); return JS.access.stats.push(true); }); await new Promise(r => setTimeout(r, 600));
  const sv = (await adm('GET', '/accounts/' + ACC)).stats; assert.equal(sv.generations >= 2, true); assert.equal(sv.saved, 1); ok('estatísticas reais chegam ao servidor (e ao painel)');
  await adm('POST', '/accounts/' + ACC + '/profile', { avatar: null }); await s.evaluate(() => JS.access.refresh()); await s.waitForFunction(() => !document.querySelector('#tb-ava img')); ok('foto removida no painel some do app');

  /* admin desvincula o aparelho antigo: ele perde o acesso e o app explica */
  const dvs = (await adm('GET', '/accounts/' + ACC)).devices; const old = dvs.sort((a, b) => a.linkedAt - b.linkedAt)[0];
  await adm('POST', '/accounts/' + ACC + '/devices/' + old.id + '/unlink', {});
  const st = await p.evaluate(async () => (await JS.access.refresh()).code); assert.equal(st, 'unlinked'); await p.goto(APP + '/#/sensi'); await waitApp(p);
  assert.equal(await hash(p).then(x => x.split('?')[0]), '#/ativar'); assert(/desvinculou este aparelho/.test(await p.textContent('.ky-msg'))); ok('aparelho desvinculado pelo admin perde o acesso e o app explica o motivo');

  /* servidor fora do ar */
  const t = await newCtx(); await t.goto(APP + '/#/ativar'); await waitApp(t); await setEndpoint(t, 'http://127.0.0.1:1/api/app'); await t.reload(); await waitApp(t);
  await t.evaluate(() => JS.access.state.setAcct({ id: 'JS-AAAAA-BBBBB', secret: 'x'.repeat(30) })); await t.fill('.ky-inp', 'JSEN-AAAA-AAAA-AAAA-AAAA'); await t.click('button:has-text("ATIVAR KEY")'); await t.waitForSelector('.ky-msg'); assert(/Não foi possível conectar ao servidor\./.test(await t.textContent('.ky-msg'))); ok('servidor fora do ar: mensagem real de conexão');

  for (const pg of [p, q, r, s, t]) assert.deepEqual(pg.errs, [], pg.errs.join('|')); ok('sem erros de JavaScript');
  await br.close(); await M.stop(); appSrv.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log('OK e2e-key: ' + n + ' verificações'); process.exit(0);
})().catch(e => { console.error('FALHA', e.message); process.exit(1); });
