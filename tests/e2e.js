/* Teste ponta a ponta no Chrome de verdade (headless). Uso: node tests/e2e.js */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff': 'font/woff' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('nf'); return; }
  r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FALHA', m); } }

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });

  /* dados ANTIGOS (como o app antigo guardava) */
  const oldSaved = [{ id: 'old1', type: 'sensi', key: 'oldkey1', title: 'Galaxy A15 · Rankeada — Subir capa', sub: 'Equilibrada', ts: Date.now() - 864e5,
    data: { input: { mode: 'ranked' }, device: { id: 'x', name: 'Galaxy A15' }, values: { geral: 80, redDot: 85, scope2x: 70, scope4x: 60, awm: 40, look: 30 }, meta: { device: 'Galaxy A15', modeLabel: 'Rankeada', purposeLabel: 'Subir capa', styleLabel: 'Equilibrada' } } },
    { id: 'old2', type: 'sensi', key: 'oldkey2', title: 'Moto G · X1 — Capa no X1', sub: 'Rápida', ts: Date.now() - 4e5,
      data: { input: { mode: 'x1' }, device: { id: 'y', name: 'Moto G' }, values: { geral: 170, redDot: 178, scope2x: 160, scope4x: 140, awm: 100, look: 60 }, meta: { scale: 200, game: 'Free Fire', device: 'Moto G', modeLabel: 'X1', purposeLabel: 'Capa no X1', styleLabel: 'Rápida' } } }];
  await page.addInitScript((d) => {
    if (!localStorage.getItem('__seeded')) {
      localStorage.setItem('jhs.saved', JSON.stringify(d.saved)); localStorage.setItem('jhs.history', JSON.stringify([d.saved[1]]));
      localStorage.setItem('jhs.settings', JSON.stringify({ theme: 'amoled', motion: 'reduced', haptics: false }));
      localStorage.setItem('__seeded', '1');
    }
  }, { saved: oldSaved });

  console.log('# carga e dados antigos');
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForSelector('#splash', { state: 'detached', timeout: 15000 });
  ok(await page.locator('.mrow, .hero').count() >= 12, 'menu com as ferramentas');
  const labels = await page.locator('.mrow b, .hero-t').allTextContents();
  ['Calibrar minha sensi', 'Comparar sensi', 'Minhas sensibilidades', 'Personalizar HUD', 'Meu estilo de jogo', 'Guia de capa', 'Configuração de DPI', 'Evolução da sensi'].forEach(l => ok(labels.some(x => x.includes(l)), 'menu: ' + l));
  ok(labels.some(x => x.includes('Regedit')) && labels.some(x => x.includes('Brevent')) && labels.some(x => x.includes('Full Vermelho')), 'menu: ferramentas antigas preservadas');
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('jhs.saved')));
  ok(saved.length === 2 && saved[0].id === 'old1', 'salvos antigos intactos');
  ok(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'amoled', 'configuração antiga (tema) preservada');

  console.log('# gerador: 5 modos');
  await page.goto(base + '#/sensi'); await page.waitForSelector('.gen-grid');
  ok(await page.locator('.gen').count() === 5, '5 modos de geração');
  const seen = {};
  for (const name of ['Capa', 'Precisão', 'Agressivo', 'Ranqueada', 'X1']) {
    await page.locator('.gen', { hasText: name }).first().click();
    await page.locator('button', { hasText: /Gerar minha sensibilidade|Gerar minha/ }).first().click();
    await page.waitForSelector('.proc', { timeout: 5000 });
    await page.waitForSelector('.proc', { state: 'detached', timeout: 15000 });
    await page.waitForSelector('.res');
    const nums = await page.locator('.res .sv-n').allTextContents();
    seen[name] = nums.join(',');
    ok(nums.length === 6 && nums.every(n => +n >= 0 && +n <= 200), name + ': 6 valores 0–200 → ' + seen[name]);
  }
  ok(new Set(Object.values(seen)).size === 5, 'os 5 modos dão resultados diferentes');
  ok((await page.locator('.res .badge', { hasText: 'Modo X1' }).count()) === 1, 'resultado mostra o modo');
  for (const t of ['Copiar sensibilidade', 'Salvar configuração', 'Favoritar', 'Gerar outra', 'Ajustar minha sensi']) ok(await page.locator('.res button', { hasText: t }).count() >= 1, 'botão: ' + t);

  console.log('# salvar, favoritar, copiar');
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.locator('.res button', { hasText: 'Salvar configuração' }).click();
  await page.locator('.res button', { hasText: 'Favoritar' }).click();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('jhs.saved')));
  ok(saved.length === 3 && saved[0].fav === true, 'salvou e favoritou (dados antigos continuam)');
  await page.locator('.res button', { hasText: 'Copiar sensibilidade' }).click();
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  ok(/Modo X1/.test(clip) && /Geral: \d+/.test(clip), 'texto copiado tem modo e valores');
  const hist = await page.evaluate(() => JSON.parse(localStorage.getItem('jhs.history')));
  ok(hist.length >= 2, 'histórico registrou as gerações');

  console.log('# DPI e estilo');
  await page.goto(base + '#/dpi'); await page.waitForSelector('input[aria-label="DPI do aparelho"]');
  await page.fill('input[aria-label="DPI do aparelho"]', '9999'); await page.locator('button', { hasText: 'Salvar DPI' }).click();
  ok(!(await page.evaluate(() => localStorage.getItem('jhs.dpi.cfg'))), 'DPI inválido recusado');
  await page.fill('input[aria-label="DPI do aparelho"]', '420'); await page.locator('button', { hasText: 'Salvar DPI' }).click();
  ok((await page.evaluate(() => localStorage.getItem('jhs.dpi.cfg'))).includes('420'), 'DPI 420 salvo');
  ok(/não altera/.test(await page.locator('.page').innerText()) && /não é a sensibilidade/i.test(await page.locator('.page').innerText()), 'DPI explica que não é sensi e não altera o aparelho');
  await page.goto(base + '#/estilo'); await page.waitForSelector('.seg');
  await page.locator('.seg button', { hasText: '4 dedos' }).click(); await page.locator('.chip', { hasText: 'Puxada rápida' }).click();
  await page.locator('button', { hasText: 'Salvar meu estilo' }).click();
  ok((await page.evaluate(() => localStorage.getItem('jhs.player.cfg'))).includes('"fingers":4'), 'estilo salvo (4 dedos)');
  await page.goto(base + '#/sensi'); await page.waitForSelector('.gen-grid');
  ok(/DPI 420/.test(await page.locator('.ctx').innerText()) && /4 dedos/.test(await page.locator('.ctx').innerText()), 'gerador mostra DPI e dedos');
  await page.locator('button', { hasText: /Gerar minha sensibilidade/ }).first().click(); await page.waitForSelector('.proc', { timeout: 5000 }); await page.waitForSelector('.proc', { state: 'detached', timeout: 15000 }); await page.waitForSelector('.res');
  ok(await page.locator('.res .badge', { hasText: 'DPI 420' }).count() === 1, 'resultado mostra DPI informado');

  console.log('# minhas sensibilidades, nome, favoritas');
  await page.goto(base + '#/minhas'); await page.waitForSelector('.rec');
  ok(await page.locator('.rec').count() >= 3, 'lista tem antigas + novas');
  ok(await page.locator('.rec .badge', { hasText: 'escala antiga' }).count() === 1, 'sensi antiga marcada como escala antiga');
  await page.locator('.rec').first().locator('button', { hasText: 'Nome' }).click();
  await page.fill('input[aria-label="Nome da sensibilidade"]', 'Minha Sensi de Capa'); await page.locator('.sheet button', { hasText: 'Salvar nome' }).click();
  ok((await page.locator('.rec b', { hasText: 'Minha Sensi de Capa' }).count()) === 1, 'renomear funciona');
  await page.locator('.chip', { hasText: 'Favoritas' }).click();
  ok(await page.locator('.rec').count() >= 1, 'filtro de favoritas');

  console.log('# comparar');
  await page.goto(base + '#/comparar?a=oldkey2'); await page.waitForSelector('.cmp-top');
  await page.locator('select').nth(1).selectOption({ index: 0 });
  ok(await page.locator('.cmp-row').count() === 6, 'comparar mostra 6 linhas');
  const classes = await page.locator('.cmp-row').evaluateAll(els => els.map(e => e.className));
  ok(classes.some(c => /up|down/.test(c)), 'mostra quem subiu/desceu');
  await page.locator('select').nth(0).selectOption('oldkey1');
  ok(/escala antiga/.test(await page.locator('.callout').first().innerText()) , 'não compara escala antiga com nova (avisa)');

  console.log('# calibrar');
  await page.goto(base + '#/calibrar'); await page.waitForSelector('.qq');
  await page.locator('select').first().selectOption('oldkey2');
  const q0 = page.locator('.panel', { hasText: 'passando da cabeça' });
  await q0.locator('button', { hasText: 'Muito' }).click();
  await page.locator('.panel', { hasText: 'muito rápida' }).locator('button', { hasText: 'Às vezes' }).click();
  await page.locator('button', { hasText: 'Ver ajustes sugeridos' }).click(); await page.waitForSelector('.adj');
  const adj = await page.locator('.adj').count(); ok(adj >= 1 && adj <= 3, 'calibrar sugere de 1 a 3 ajustes (' + adj + ')');
  const dsign = await page.locator('.adj .mono.neg').count(); ok(dsign >= 1, 'passando da cabeça → reduz valores');
  await page.locator('button', { hasText: 'Aplicar e salvar' }).click(); await page.waitForSelector('.rec');
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('jhs.saved')));
  ok(saved.some(x => /Calibrada/.test(x.title)) && saved.some(x => x.id === 'old2'), 'nova versão calibrada salva; original preservado');
  ok(await page.evaluate(() => !!localStorage.getItem('jhs.calib.bias')), 'calibração pessoal guardada');

  console.log('# evolução');
  await page.goto(base + '#/evolucao?k=oldkey2'); await page.waitForSelector('.rngf, .rangef');
  await page.locator('button', { hasText: 'Registrar avaliação' }).click();
  ok(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('jhs.evo') || '{}')).includes('oldkey2')), 'avaliação registrada');
  ok(await page.locator('.evo-r').count() === 1 && await page.locator('.panel .evo-b').count() === 5, 'histórico de avaliações e comparação');

  console.log('# guia');
  await page.goto(base + '#/guia'); ok(await page.locator('details.fold').count() === 6, 'guia com 6 seções');

  console.log('# HUD');
  await page.goto(base + '#/hud'); await page.waitForSelector('.stage .hb');
  const box = await page.locator('.stage').boundingBox();
  const g = page.locator('.gh.mv', { hasText: 'joystick' }); const gb = await g.boundingBox();
  const fb = await page.locator('.hb[data-k="fire1"]').boundingBox();
  await page.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2); await page.mouse.down(); await page.mouse.move(gb.x + gb.width / 2 + 40, gb.y + gb.height / 2 - 30, { steps: 5 }); await page.mouse.up();
  const gb2 = await g.boundingBox(); ok(Math.abs(gb2.x - gb.x) > 20, 'arrastou elemento demonstrativo (joystick)');
  await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2); await page.mouse.down(); await page.mouse.move(fb.x + fb.width / 2 - 60, fb.y + fb.height / 2 - 20, { steps: 5 }); await page.mouse.up();
  const fb2 = await page.locator('.hb[data-k="fire1"]').boundingBox(); ok(Math.abs(fb2.x - fb.x) > 30, 'arrastou botão de tiro');
  await page.locator('button', { hasText: 'Restaurar posição inicial' }).click();
  const fb3 = await page.locator('.hb[data-k="fire1"]').boundingBox(); const gb3 = await g.boundingBox();
  ok(Math.abs(fb3.x - fb.x) < 3 && Math.abs(gb3.x - gb.x) < 3, 'restaurar volta tudo à posição inicial');
  await page.locator('button', { hasText: 'Salvar layout' }).first().click(); await page.waitForSelector('.sheet .stage.mini');
  ok(true, 'prévia aparece antes de salvar'); await page.locator('.sheet button', { hasText: 'Salvar layout' }).click();
  ok((await page.evaluate(() => JSON.parse(localStorage.getItem('jhs.saved')))).some(x => x.type === 'hud'), 'layout de HUD salvo');

  console.log('# responsividade (rolagem lateral) e PWA');
  for (const r of ['menu', 'sensi', 'calibrar', 'comparar?a=oldkey2', 'minhas', 'evolucao', 'dpi', 'estilo', 'guia', 'hud']) {
    for (const w of [320, 360, 412]) {
      await page.setViewportSize({ width: w, height: 740 }); await page.goto(base + '#/' + r); await page.waitForTimeout(250);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 1) ok(false, r + ' @' + w + ' rola de lado (' + over + 'px)');
    }
  }
  ok(true, 'sem rolagem lateral em 320/360/412 nas telas novas');
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r; });
  ok(sw, 'service worker registrado');
  const man = await page.evaluate(() => fetch('manifest.json').then(r => r.json()));
  ok(man.display === 'standalone' && man.icons.length === 4, 'manifest PWA intacto');
  const cached = await page.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return (await c.keys()).map(r => new URL(r.url).pathname); });
  ['/js/tools/mega.js', '/js/data/v2.js', '/js/lib/engine-v2.js', '/css/mega.css'].forEach(f => ok(cached.includes(f), 'no cache offline: ' + f));

  ok(errs.length === 0, 'nenhum erro no console' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log('\n' + pass + ' ok, ' + fail + ' falha(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
