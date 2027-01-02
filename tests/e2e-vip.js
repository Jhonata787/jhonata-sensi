/* App (Chrome) + Worker de verdade: Normal não vê nem libera o VIP; KEY VIP mostra o selo e gera no servidor.
   Uso: KEY_MANAGER=/caminho PLAYWRIGHT_PATH=... node tests/e2e-vip.js */
process.removeAllListeners('warning');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), assert = require('assert');
const MGR = process.env.KEY_MANAGER || path.join(__dirname, '..', '..', 'jhonata-sensi-key-manager');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const { createApp } = require(path.join(MGR, 'tests/worker-harness'));
const ROOT = path.join(__dirname, '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff': 'font/woff' };
let n = 0; const ok = x => { n++; console.log('  ok  ' + x); };
(async () => {
  const appSrv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(r => appSrv.listen(0, '127.0.0.1', r)); const APP = 'http://127.0.0.1:' + appSrv.address().port;
  const M = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'ev-')), port: 0, quiet: true, adminPassword: 'Senha-Teste-1', origins: [APP] }); const mp = await M.start(), API = 'http://127.0.0.1:' + mp + '/api/app';
  let ck = ''; const adm = async (m, p, b) => { const r = await fetch('http://127.0.0.1:' + mp + '/api/admin' + p, { method: m, headers: { 'content-type': 'application/json', 'x-requested-with': 'keymanager', cookie: ck }, body: b ? JSON.stringify(b) : undefined }); if (p === '/login') ck = r.headers.get('set-cookie').split(';')[0]; return r.json(); };
  await adm('POST', '/login', { password: 'Senha-Teste-1' });
  const mk = async (days, tier) => (await adm('POST', '/keys', { days, tier, count: 1 })).keys[0].code;
  const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const c = await br.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(u => { if (!localStorage.getItem('__s')) { localStorage.setItem('__s', '1'); localStorage.setItem('jhs.access.cfg', JSON.stringify({ endpoint: u })); localStorage.setItem('jhs.release11.seen', 'true'); } }, API);
  const ready = async () => { await p.waitForFunction(() => window.JS && JS.router && !document.getElementById('splash'), null, { timeout: 20000 }); await p.waitForTimeout(300); };
  const go = async r => { await p.evaluate(r => { location.hash = '#/' + r; }, r); await p.waitForTimeout(400); };
  const activate = async code => { await go('ativar'); await p.fill('.ky-inp', code); await p.click('button:has-text("ATIVAR KEY")'); await p.waitForSelector('.ky-msg.ok'); const s = p.locator('.sheet button:has-text("Já guardei")'); if (await s.count()) await s.click(); await p.waitForTimeout(1500); };
  await p.goto(APP + '/#/ativar'); await ready();
  await activate(await mk(30, 'normal'));
  await go('menu'); assert.equal(await p.locator('.h11 .vip-selo').count(), 0); ok('Normal: sem selo');
  await go('vip-gerador'); assert(/Exclusivo VIP/.test(await p.textContent('.page'))); ok('Normal: gerador VIP fechado');
  await p.evaluate(() => { const s = JS.store.get('access.state'); s.tier = 'vip'; JS.store.set('access.state', s); JS.util.saveSensi({ geral: 170, redDot: 180, scope2x: 160, scope4x: 140, awm: 100, look: 60 }, 'Base', 'X1', null); });
  await go('menu'); await go('vip-gerador'); await p.click('button:has-text("Gerar 3 variações")'); await p.waitForSelector('.ky-msg.warn'); assert(/não confirmado/.test(await p.textContent('.ky-msg'))); assert.equal(await p.locator('.vip-card').count(), 0); ok('nível adulterado no aparelho: servidor recusa');
  await activate(await mk(7, 'vip'));
  await go('menu'); await p.waitForSelector('.h11 .vip-selo'); await p.screenshot({ path: '/tmp/vip-home.png' }); ok('VIP: selo ao lado da saudação');
  await p.click('.h11 .vip-selo'); await p.waitForSelector('.vip-hero.on'); assert(/Faltam 7 dias/.test(await p.textContent('.vip-hero'))); await p.screenshot({ path: '/tmp/vip-central.png' }); ok('Central VIP com validade real');
  await p.click('a:has-text("Abrir Gerador VIP")'); await p.locator('.chip:has-text("Não sobe")').click(); await p.click('button:has-text("Gerar 3 variações")'); await p.waitForSelector('.vip-card'); assert.equal(await p.locator('.vip-card').count(), 3); await p.screenshot({ path: '/tmp/vip-gen.png', fullPage: true }); ok('VIP: 3 variações vindas do servidor');
  const antes = await p.evaluate(() => JS.saved.all().length); await p.locator('.vip-card button:has-text("Salvar")').first().click(); assert.equal(await p.evaluate(() => JS.saved.all().length), antes + 1); ok('variação salva no histórico');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= 360)); assert.deepEqual(errs, []); ok('sem rolagem lateral nem erros de JS');
  console.log(n + ' ok'); await br.close(); await M.stop(); appSrv.close(); process.exit(0);
})().catch(e => { console.log('FALHA ' + e.message); process.exit(1); });
