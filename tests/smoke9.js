/* Visita toda rota do app em 3 larguras e falha se houver erro de JS/console ou estouro horizontal. Uso: node tests/smoke9.js */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff': 'font/woff', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('nf'); return; }
  r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  let bad = 0; const only = process.argv[2];
  for (const w of [320, 360, 412]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = await ctx.newPage(); let errs = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await page.addInitScript(() => { try { localStorage.setItem('jhs.release10.seen', 'true'); localStorage.setItem('jhs.access.cfg', JSON.stringify({ endpoint: '', off: true })); } catch (e) {} });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForSelector('#splash', { state: 'detached', timeout: 15000 }).catch(() => { errs.push('splash não saiu'); });
    const routes = await page.evaluate(() => Object.keys(JS.router.routes));
    if (w === 320) console.log('rotas:', routes.length, routes.join(' '));
    for (const r of routes) {
      if (only && r !== only) continue;
      errs = [];
      await page.goto(base + '#/' + r); await page.waitForTimeout(250);
      const info = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, len: (document.querySelector('.page') || {}).innerText ? document.querySelector('.page').innerText.length : 0, title: document.querySelector('.tb-title') ? document.querySelector('.tb-title').textContent : '' }));
      const over = info.sw > info.cw + 1;
      if (errs.length || over || info.len < 20) { bad++; console.log('[' + w + '] #/' + r, errs.join(' | '), over ? 'ESTOURO ' + info.sw + '>' + info.cw : '', info.len < 20 ? 'PÁGINA VAZIA' : ''); }
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(bad ? 'PROBLEMAS: ' + bad : 'smoke ok'); process.exit(bad ? 1 : 0);
})();
