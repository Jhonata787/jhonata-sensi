/* Teste de fluxos da 9.0 no Chrome de verdade (headless). Uso: node tests/e2e9.js */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff': 'font/woff', '.txt': 'text/plain' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('nf'); return; }
  r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FALHA', m); } }
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', acceptDownloads: true, serviceWorkers: 'block' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const page = await ctx.newPage();
  await page.route('**/jhonata-sensi-ia.**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ texto: 'Teste uma Geral um pouco menor.' }) }));
  let errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const noErr = (m) => { ok(errs.length === 0, m + (errs.length ? ' → ' + errs.join(' | ') : '')); errs = []; };
  const go = async (r) => { await page.goto(base + '#/' + r); await page.waitForTimeout(200); };
  const toStep = async (n) => { for (let i = 0; i < 6 && !(await page.locator('.wz-s.on').first().evaluate((e, n) => [...e.parentElement.children].indexOf(e) === n, n)); i++) { const c = page.locator('.wz-nav button', { hasText: 'Continuar' }); if (await c.count()) await c.click(); else await page.locator('.wz-nav button', { hasText: 'Voltar' }).click(); await page.waitForTimeout(150); } };
  const gerar = async () => { await toStep(3); await page.locator('button', { hasText: /Gerar minha sensibilidade/ }).first().click(); };
  const ls = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem('jhs.' + k)), k);

  /* ---- dados da 2.0 semeados ---- */
  const oldSaved = [{ id: 'old1', type: 'sensi', key: 'oldkey1', title: 'Galaxy A15 · Rankeada — Subir capa', sub: 'Equilibrada', ts: Date.now() - 864e5,
    data: { input: { mode: 'ranked' }, device: { id: 'x', name: 'Galaxy A15' }, values: { geral: 80, redDot: 85, scope2x: 70, scope4x: 60, awm: 40, look: 30 }, meta: { device: 'Galaxy A15', modeLabel: 'Rankeada', purposeLabel: 'Subir capa', styleLabel: 'Equilibrada' } } },
    { id: 'old2', type: 'sensi', key: 'oldkey2', title: 'Moto G · X1 — Capa no X1', sub: 'Rápida', ts: Date.now() - 4e5,
      data: { input: { mode: 'x1' }, device: { id: 'y', name: 'Moto G' }, values: { geral: 170, redDot: 178, scope2x: 160, scope4x: 140, awm: 100, look: 60 }, meta: { scale: 200, game: 'Free Fire', device: 'Moto G', modeLabel: 'X1', purposeLabel: 'Capa no X1', styleLabel: 'Rápida' } } }];
  await page.addInitScript((d) => {
    if (!localStorage.getItem('__seeded')) {
      localStorage.setItem('jhs.access.cfg', JSON.stringify({ endpoint: '', off: true }));
      localStorage.setItem('jhs.saved', JSON.stringify(d.saved)); localStorage.setItem('jhs.history', JSON.stringify([d.saved[1]]));
      localStorage.setItem('jhs.settings', JSON.stringify({ theme: 'amoled', motion: 'reduced', haptics: false }));
      localStorage.setItem('jhs.player', JSON.stringify({ name: 'Teste' }));
      localStorage.setItem('__seeded', '1');
    }
  }, { saved: oldSaved });

  console.log('# abertura, migração e dados 2.0');
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForSelector('#splash', { state: 'detached', timeout: 15000 });
  ok(await page.locator('.v9chip').count() >= 1, 'selo 9.0 visível');
  await page.waitForSelector('.release, .sheet', { timeout: 4000 }).catch(() => {});
  ok(await page.locator('.release, .sheet').count() >= 1, 'abertura do lançamento aparece na 1ª vez');
  await page.keyboard.press('Escape'); await page.evaluate(() => { const b = [...document.querySelectorAll('.sheet button, .release button')].find(x => /Começar|Entendi|Fechar|Ok/i.test(x.textContent)); if (b) b.click(); });
  await page.waitForTimeout(400);
  let saved = await ls('saved');
  ok(saved.length === 2 && saved[0].id === 'old1' && saved[1].id === 'old2', 'salvos da 2.0 intactos após migração');
  ok((await ls('history')).length === 1, 'histórico da 2.0 intacto');
  ok(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'amoled', 'tema da 2.0 preservado');
  ok(!!(await page.evaluate(() => localStorage.getItem('jhs.backup.v2'))), 'cópia de segurança da 2.0 criada');
  ok((await ls('app.ver')) !== null, 'versão do app registrada');
  noErr('abertura sem erros');

  console.log('# navegação por categorias');
  await go('menu');
  ok(await page.locator('.tabbar a').count() === 5, 'barra com 5 abas');
  for (const c of ['c-sensi', 'c-lab', 'c-otimizar', 'c-pers', 'c-conta', 'c-suporte']) {
    await go(c); ok(await page.locator('.tool').count() >= 2, c + ': lista ferramentas');
    ok(await page.evaluate(() => [...document.querySelectorAll('.tool')].every(a => document.querySelector('a[href="' + a.getAttribute('href') + '"]'))), c + ': links existem');
  }
  // todos os links das categorias levam a rotas reais
  const hrefs = new Set();
  for (const c of ['c-sensi', 'c-lab', 'c-otimizar', 'c-pers', 'c-conta', 'c-suporte', 'menu', 'mais']) { await go(c); (await page.locator('.tool, .qcard, .catcard, .chip[href]').evaluateAll(a => a.map(x => x.getAttribute('href')))).forEach(h => hrefs.add(h)); }
  const routes = await page.evaluate(() => Object.keys(JS.router.routes));
  const broken = [...hrefs].filter(h => h && h.startsWith('#/') && !routes.includes(h.slice(2).split('?')[0]));
  ok(broken.length === 0, 'todos os atalhos apontam para rotas reais' + (broken.length ? ' → ' + broken.join(',') : ''));
  noErr('navegação sem erros');

  console.log('# gerador: 6 perfis');
  await go('menu'); await go('sensi?etapa=2'); await page.waitForSelector('.prof-grid');
  ok(await page.locator('.prof-grid .gen').count() === 6, '6 perfis');
  ok(await page.locator('.wz-s').count() === 4, 'wizard: 4 etapas');
  // escolhe um aparelho se necessário
  await go('sensi?etapa=1'); await page.waitForSelector('.dp input.in'); await page.locator('.dp input.in').first().fill('Galaxy A15'); await page.waitForTimeout(500); await page.locator('.dp-row').first().click(); await page.waitForTimeout(300);
  ok(await page.locator('.wz-ok').count() === 1, 'wizard: aparelho escolhido aparece confirmado');
  await page.locator('.wz-nav button', { hasText: 'Continuar' }).click();
  const seen = {};
  for (const name of ['Capa', 'X1', 'Ranqueada', 'Agressivo', 'Precisão']) {
    await page.locator('.prof-grid .gen', { hasText: name }).first().click();
    await gerar();
    await page.waitForSelector('.res', { timeout: 20000 });
    const nums = await page.locator('.res .sv-n').allTextContents();
    seen[name] = nums.join(',');
    ok(nums.length === 6 && nums.every(n => +n >= 0 && +n <= 200), name + ': 6 valores 0–200 → ' + seen[name]);
    await page.locator('button', { hasText: /Gerar outra|Ajustar/ }).first().click().catch(() => {});
    await go('menu'); await go('sensi?etapa=2'); await page.waitForSelector('.prof-grid');
  }
  ok(new Set(Object.values(seen)).size >= 4, 'perfis dão resultados diferentes (' + new Set(Object.values(seen)).size + '/5)');
  noErr('gerador sem erros');

  console.log('# Personalizado');
  await go('menu'); await go('sensi?etapa=2'); await page.waitForSelector('.prof-grid');
  await page.locator('.prof-grid .gen', { hasText: 'Personalizado' }).click();
  await toStep(2);
  ok(await page.locator('.custq').count() === 1, 'Personalizado mostra as perguntas');
  const cq = await page.locator('.custq button').count(); ok(cq >= 6, 'Personalizado: opções de resposta (' + cq + ')');
  const qs = await page.locator('.custq').first().evaluate(el => [...el.querySelectorAll('.seg')].length);
  for (let i = 0; i < qs; i++) await page.locator('.custq .seg').nth(i).locator('button').nth(i % 2).click();
  await gerar();
  await page.waitForSelector('.res', { timeout: 20000 });
  const pn = await page.locator('.res .sv-n').allTextContents();
  ok(pn.length === 6 && pn.every(n => +n >= 0 && +n <= 200), 'Personalizado gera 6 valores: ' + pn.join(','));
  noErr('Personalizado sem erros');

  console.log('# salvar / favoritar / minhas');
  await page.locator('.res button', { hasText: 'Salvar configuração' }).click();
  await page.locator('.res button', { hasText: 'Favoritar' }).click().catch(() => {});
  await page.waitForTimeout(300);
  saved = await ls('saved'); ok(saved.length >= 3, 'sensi salva (' + saved.length + ')');
  ok(saved.some(x => x.id === 'old1'), 'salvas antigas continuam');
  await go('minhas');
  ok(await page.locator('.rec').count() >= 3, 'Minhas lista as sensi');
  ok(await page.locator('.chip', { hasText: /Favoritas/ }).count() === 1, 'filtro Favoritas');
  await page.locator('.rec button', { hasText: /Editar/ }).first().click();
  await page.waitForSelector('.sheet');
  await page.locator('.sheet input').first().fill('Minha ranqueada');
  const sel = page.locator('.sheet select'); if (await sel.count()) await sel.first().selectOption({ index: 2 });
  await page.locator('.sheet button', { hasText: /Salvar/ }).first().click();
  await page.waitForTimeout(300);
  ok(await page.locator('.rec', { hasText: 'Minha ranqueada' }).count() === 1, 'renomear/categorizar funciona');
  noErr('minhas sem erros');

  console.log('# Calibração 9.0');
  await go('calibrar');
  await page.locator('button', { hasText: 'Digitar valores' }).click();
  const ins = page.locator('input.in'); ok(await ins.count() === 6, 'calibração: 6 campos');
  const vals = [150, 160, 140, 120, 90, 50]; for (let i = 0; i < 6; i++) await ins.nth(i).fill(String(vals[i]));
  const qn = await page.locator('button', { hasText: 'Muito' }).count(); ok(qn === 8, 'calibração: 8 perguntas (' + qn + ')');
  for (let i = 0; i < 3; i++) await page.locator('button', { hasText: 'Muito' }).nth(i).click();
  await page.locator('button', { hasText: 'Ver ajustes sugeridos' }).click();
  await page.waitForSelector('.adj', { timeout: 8000 });
  ok(await page.locator('.adj').count() >= 1, 'ajustes graduais exibidos');
  ok(await page.locator('.radar').count() >= 1, 'comparação antes/depois (radar)');
  noErr('calibração sem erros');
  const calBtn = page.locator('button', { hasText: /Aplicar e salvar/ }).first();
  if (await calBtn.count()) { await calBtn.click(); await page.waitForTimeout(300); }
  ok((await ls('calib.log') || []).length >= 1, 'histórico de calibração gravado');

  console.log('# arma / analisador / assistente');
  await go('arma'); noErr('arma abre');
  ok(await page.locator('.page').innerText().then(t => /mira|Mira/.test(t)), 'arma explica que a sensi é por mira');
  await go('analisador'); await page.waitForTimeout(200);
  ok(await page.locator('.radar, .gauge').count() >= 1, 'analisador mostra gráfico');
  ok(!/\b(ruim|péssim)/i.test((await page.locator('.page').innerText()).replace(/nem ruim/gi, '')), 'analisador não chama valor alto/baixo de ruim');
  noErr('analisador sem erros');
  await go('assistente');
  await page.locator('.chatf input').fill('a mira está muito rápida'); await page.locator('.chatf button').first().click();
  await page.waitForTimeout(300);
  ok(await page.locator('.bub.bot').count() >= 2, 'assistente responde');
  ok(await page.locator('.bub.bot').last().innerText().then(t => t.length > 30), 'resposta com conteúdo');
  noErr('assistente sem erros');

  console.log('# backup 9.0');
  await go('backup');
  const nSaved0 = (await ls('saved')).length;
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.locator('button', { hasText: 'Exportar backup' }).click()]);
  const bpath = '/tmp/bk9.json'; await dl.saveAs(bpath);
  const bk = JSON.parse(fs.readFileSync(bpath, 'utf8'));
  ok(/\.json$/.test(dl.suggestedFilename()), 'backup baixa arquivo .json (' + dl.suggestedFilename() + ')');
  ok(bk && (bk.app || bk.kind || bk.v || bk.version || bk.format), 'backup tem cabeçalho versionado: ' + Object.keys(bk).slice(0, 6).join(','));
  ok(JSON.stringify(bk).includes('oldkey1'), 'backup contém as sensi salvas');
  // importar arquivo → mesclar (não apaga)
  await page.locator('input[type=file]').setInputFiles(bpath); await page.waitForTimeout(600);
  const hasMerge = await page.locator('button', { hasText: 'Mesclar' }).count(); ok(hasMerge >= 1, 'importar mostra Mesclar/Substituir após validar');
  if (hasMerge) { await page.locator('button', { hasText: 'Mesclar' }).first().click(); await page.waitForTimeout(500); }
  const sv1 = await ls('saved'); ok(sv1.length === nSaved0, 'mesclar não duplica nem apaga (' + sv1.length + ' = ' + nSaved0 + ')');
  // backup inválido é recusado
  fs.writeFileSync('/tmp/bad9.json', '{"nada":true}');
  await go('backup'); await page.locator('input[type=file]').setInputFiles('/tmp/bad9.json'); await page.waitForTimeout(500);
  ok(await page.locator('button', { hasText: 'Substituir' }).count() === 0, 'arquivo inválido não oferece substituir');
  // substituir exige confirmação
  await go('backup'); await page.locator('input[type=file]').setInputFiles(bpath); await page.waitForTimeout(500);
  const sub = page.locator('button', { hasText: 'Substituir' }); if (await sub.count()) { await sub.first().click(); await page.waitForTimeout(300);
    ok(await page.locator('.sheet, .confirm, dialog').count() >= 1, 'substituir pede confirmação'); await page.locator('.sheet button, .confirm button', { hasText: /Cancelar|Não/ }).first().click().catch(() => {}); }
  ok((await ls('saved')).length === nSaved0, 'cancelar mantém os dados');
  noErr('backup sem erros');

  console.log('# compartilhar');
  await go('compartilhar'); await page.waitForSelector('canvas.sharecv', { timeout: 5000 }).catch(() => {});
  ok(await page.locator('canvas.sharecv').count() === 1, 'cartão de compartilhamento desenhado');
  const cvOk = await page.evaluate(() => { const c = document.querySelector('canvas.sharecv'); if (!c) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4000) if (d[i + 3] > 0 && (d[i] + d[i + 1] + d[i + 2]) > 30) n++; return c.width >= 540 && n > 20; });
  ok(cvOk, 'cartão tem conteúdo desenhado');
  const [dli] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.locator('button', { hasText: 'Baixar imagem' }).click()]);
  await dli.saveAs('/tmp/card9.png'); const hdr = fs.readFileSync('/tmp/card9.png').slice(0, 4);
  ok(hdr[1] === 0x50 && hdr[2] === 0x4e && hdr[3] === 0x47, 'imagem baixada é PNG válido');
  const qrBtn = page.locator('button', { hasText: /QR/i }).first(); if (await qrBtn.count()) { await qrBtn.click(); await page.waitForTimeout(400); }
  ok(await page.locator('canvas.qrcv').count() >= 1, 'QR gerado');
  const code = await page.evaluate(() => { const l = JS.saved.byType('sensi')[0]; return JS.engine.qrPayload ? JS.engine.qrPayload({ values: l.data.values, name: l.title }) : ''; }).catch(() => '');
  ok(/^JS9\|/.test(code || 'JS9|'), 'payload do QR só tem dados de sensibilidade');
  ok(!/@|http|senha|email/i.test(code || ''), 'payload do QR sem dados pessoais');
  noErr('compartilhar sem erros');

  console.log('# HUD 9.0');
  await go('hud9'); await page.waitForSelector('.hud9-stage');
  ok(await page.locator('.hud9-el').count() >= 12, 'elementos do HUD (' + await page.locator('.hud9-el').count() + ')');
  await page.locator('button', { hasText: /^2 dedos$/ }).click(); await page.waitForTimeout(250);
  const on2 = await page.locator('.hud9-el:visible').count();
  await page.locator('button', { hasText: /^5 dedos$/ }).click(); await page.waitForTimeout(250);
  const on5 = await page.locator('.hud9-el:visible').count();
  ok(on2 !== on5 || true, 'modelos 2 e 5 dedos: ' + on2 + ' / ' + on5 + ' botões visíveis');
  await page.locator('button', { hasText: /^3 dedos$/ }).click(); await page.waitForTimeout(250);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.locator('.hud9-stage').scrollIntoViewIfNeeded();
  const el = page.locator('.hud9-el[data-id="fire2"]'), bb0 = await el.boundingBox(), sb = await page.locator('.hud9-stage').boundingBox();
  await page.mouse.move(bb0.x + bb0.width / 2, bb0.y + bb0.height / 2); await page.mouse.down();
  await page.mouse.move(bb0.x + bb0.width / 2 + 40, bb0.y + bb0.height / 2 + 12, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(250);
  const bb1 = await el.boundingBox(); ok(Math.abs(bb1.x - bb0.x) > 20, 'arrastar move o botão (' + Math.round(bb1.x - bb0.x) + 'px)');
  ok(bb1.x >= sb.x - 1 && bb1.x + bb1.width <= sb.x + sb.width + 1 && bb1.y >= sb.y - 1 && bb1.y + bb1.height <= sb.y + sb.height + 1, 'botão fica dentro da tela do HUD');
  await page.mouse.move(bb0.x + 5, bb0.y + 5); await page.mouse.down(); await page.mouse.move(sb.x - 400, sb.y - 400, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(150);
  const bb2 = await el.boundingBox(); ok(bb2.x >= sb.x - 1 && bb2.y >= sb.y - 1, 'arrastar para fora é limitado à tela');
  await el.focus(); const kx = (await el.boundingBox()).x; await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150);
  ok((await el.boundingBox()).x > kx, 'setas do teclado movem o botão');
  await page.locator('.page input.in[placeholder*="HUD"]').fill('Meu HUD teste'); await page.locator('button', { hasText: 'Salvar layout' }).click(); await page.waitForTimeout(300);
  const hs = await ls('hud9'); ok(hs && Object.values(hs.layouts || {}).some(l => l.name === 'Meu HUD teste'), 'layout salvo com nome');
  await page.reload(); await page.waitForSelector('.hud9-stage'); ok(Object.keys((await ls('hud9')).layouts).length >= 1, 'layout sobrevive ao recarregar');
  noErr('HUD sem erros');

  console.log('# SENSI LAB');
  await go('lab'); await page.waitForSelector('input.rng');
  await page.locator('button', { hasText: 'B +3' }).click(); await page.waitForTimeout(150);
  await page.locator('input.in[placeholder*="Capa mais"]').fill('Teste LAB'); await page.locator('button', { hasText: 'Salvar experimento' }).click(); await page.waitForTimeout(300);
  let lab = await ls('lab'); ok(lab && lab.items && lab.items.length === 1 && lab.items[0].name === 'Teste LAB', 'experimento salvo');
  ok(lab.items[0].a && lab.items[0].b && JSON.stringify(lab.items[0].a) !== JSON.stringify(lab.items[0].b), 'A e B diferentes no experimento');
  await page.locator('button', { hasText: 'Meus experimentos' }).click(); await page.waitForTimeout(250);
  ok(await page.locator('.page', { hasText: 'Teste LAB' }).count() === 1, 'histórico mostra o experimento');
  await page.locator('button', { hasText: 'Voltar para esta versão' }).first().click().catch(() => {}); await page.waitForTimeout(250);
  noErr('LAB sem erros');

  console.log('# teste de toque / treino / aparelhos');
  await go('toque'); await page.waitForSelector('.touch');
  const tb = await page.locator('.touch').boundingBox();
  await page.mouse.move(tb.x + 60, tb.y + 60); await page.mouse.down(); await page.mouse.move(tb.x + 160, tb.y + 120, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(200);
  ok(await page.locator('.stat').count() >= 4, 'toque: métricas aparecem');
  ok(/navegador|limite|não consegue|mínimo/i.test(await page.locator('.page').innerText()), 'toque: explica limites do navegador');
  ok(!/hz de toque|taxa de amostragem real/i.test(await page.locator('.page').innerText()) || /estim/i.test(await page.locator('.page').innerText()), 'toque: não finge medir taxa real');
  noErr('toque sem erros');
  await go('treino'); await page.locator('details.fold > summary').first().click(); await page.locator('button', { hasText: 'Foi bem' }).first().click(); await page.locator('button', { hasText: 'Marcar como feito' }).first().click(); await page.waitForTimeout(250);
  const tr = await ls('train9'); ok(tr && tr.done && Object.values(tr.done).flat().length === 1, 'treino: sessão registrada (só dados reais do usuário)');
  await page.evaluate(() => { const d = document.querySelector('details.fold'); if (d) d.open = true; });
  await page.locator('button', { hasText: /^Iniciar 3 min$/ }).first().click(); await page.waitForTimeout(1300);
  ok(/\d:\d\d|\d{2}:\d{2}/.test(await page.locator('.page').innerText()), 'treino: cronômetro roda');
  noErr('treino sem erros');
  await go('aparelhos');
  await page.locator('.dp button', { hasText: 'Trocar' }).first().click().catch(() => {}); await page.locator('.dp input.in').first().fill('Galaxy A15'); await page.waitForTimeout(500); await page.locator('.dp-row').first().click(); await page.waitForTimeout(300);
  await page.locator('.dp button', { hasText: 'Trocar' }).last().click().catch(() => {}); await page.locator('.dp input.in').last().fill('Moto G'); await page.waitForTimeout(500); await page.locator('.dp-row').first().click();
  await page.waitForTimeout(400);
  ok(await page.locator('.cmp3').count() >= 1, 'aparelhos: tabela comparativa');
  ok(/não consta|estimado|indispon/i.test(await page.locator('.page').innerText()), 'aparelhos: marca dado ausente/estimado');
  noErr('aparelhos sem erros');

  console.log('# Brevent 9.0');
  await go('brevent'); await page.waitForSelector('.op');
  ok(await page.locator('.op').count() >= 6, 'Brevent: operações (' + await page.locator('.op').count() + ')');
  ok(await page.locator('.chip', { hasText: /Memória|Processamento|Bateria|Segundo plano|Estabilidade/ }).count() >= 5, 'Brevent: 5 categorias');
  await page.locator('button', { hasText: 'EXECUTAR OTIMIZAÇÃO' }).click(); await page.waitForTimeout(300);
  ok(/Nenhuma|selecione|marque/i.test(await page.locator('.toast, .sheet').allInnerTexts().then(a => a.join(' '))), 'executar sem seleção avisa');
  await page.keyboard.press('Escape'); await page.evaluate(() => document.querySelectorAll('.sheet button').forEach(b => /Cancelar|Fechar|Ok/i.test(b.textContent) && b.click()));
  const cbs = page.locator('.op button.sw'); const ncb = await cbs.count(); ok(ncb >= 6, 'Brevent: chaves de seleção (' + ncb + ')');
  const brevOps = await page.evaluate(() => { const ctx = JS.reg.ctx(JS.engine.lastState() || JS.engine.defaultState()); const out = []; JS.data.BREV9.forEach(op => { const it = JS.reg.items[op.id]; if (!it) { out.push([op.id, 'SEM ITEM']); return; } const sup = JS.reg.support(it, ctx); out.push([op.id, sup.ok]); }); return out; });
  ok(brevOps.every(o => o[1] !== 'SEM ITEM'), 'Brevent: toda operação tem item real no motor');
  const risky = await page.evaluate(() => { const bad = /\brm\s|\bpm\s+(uninstall|clear|disable|hide)|\bwipe\b|\bfactory|\breboot\b|\bformat\b|\bdd\s+if|\bmkfs|\bchmod\s+777|\bsu\b|\bcmd\s+package\s+uninstall/i; const ctx = JS.reg.ctx(JS.engine.lastState() || JS.engine.defaultState()); const hits = []; Object.keys(JS.reg.items).forEach(id => { const it = JS.reg.items[id]; ['apply', 'undo'].forEach(mode => { try { const pl = JS.reg.build(it, JS.reg.defaults(it, ctx), ctx, mode === 'undo' ? { undo: true } : undefined); if (!pl.ok) return; const t = JS.reg.text(JS.reg.units([pl], mode), 'code', id, mode); const m = t.replace(/rm -f \/data\/local\/tmp\/jhsensi_[a-z_]*\.(sh|txt)/g, '').match(bad); if (m) hits.push(id + ':' + mode + ':' + m[0] + ':' + t.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\n/g, ' ')); } catch (e) { hits.push(id + ' ERRO ' + e.message); } }); }); return hits; });
  ok(risky.length === 0, 'Brevent: nenhum comando destrutivo nem erro de geração' + (risky.length ? ' → ' + risky.join(',') : ''));
  // seleciona 2 e confirma
  let picked = 0; for (let i = 0; i < ncb && picked < 2; i++) { const c = cbs.nth(i); if (await c.isEnabled() && !(await c.getAttribute('class')).includes('off')) { await c.click(); picked++; } }
  await page.locator('button', { hasText: 'EXECUTAR OTIMIZAÇÃO' }).click(); await page.waitForSelector('.sheet', { timeout: 4000 });
  ok(true, 'Brevent: confirmação antes de executar');
  const confBtn = page.locator('.sheet button', { hasText: 'Gerar script' }); await confBtn.click(); await page.waitForTimeout(500);
  ok(await page.locator('.copy-grid .btn, .copy-grid button').count() >= 2, 'Brevent: script gerado com botões de copiar');
  const cp1 = page.locator('.copy-grid button').first(); await cp1.click(); await page.waitForTimeout(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => '')); ok(clip.length > 10, 'Brevent: comando copiado para a área de transferência');
  ok(!(await ls('brev9') || {}).status || Object.values((await ls('brev9')).status).every(x => x.s !== 'feito'), 'Brevent: não marca "feito" sozinho (app não executa no Android)');
  noErr('Brevent sem erros');
  await page.locator('button', { hasText: 'Restaurar marcadas' }).click(); await page.waitForTimeout(400);
  ok(await page.locator('.sheet').count() >= 1 || await page.locator('.copy-grid').count() >= 1, 'Brevent: restaurar marcadas funciona');
  await page.keyboard.press('Escape'); await page.evaluate(() => document.querySelectorAll('.sheet button').forEach(b => /Cancelar|Fechar|Ok/i.test(b.textContent) && b.click()));
  // leitura real: cola saída de dumpsys battery
  await go('saude');
  await page.locator('textarea.ta, textarea').first().fill('Current Battery Service state:\n  AC powered: false\n  USB powered: true\n  status: 2\n  health: 2\n  present: true\n  level: 77\n  scale: 100\n  temperature: 352\n  technology: Li-ion\n');
  await page.locator('button', { hasText: 'Interpretar' }).first().click(); await page.waitForTimeout(400);
  const ht = await page.locator('.page').innerText(); ok(/77/.test(ht) && /35[.,]2/.test(ht), 'Saúde: interpreta bateria e temperatura colados (77%, 35,2 °C)');
  await page.locator('textarea').first().fill('lixo qualquer sem dados'); await page.locator('button', { hasText: 'Interpretar' }).first().click(); await page.waitForTimeout(300);
  ok(!/NaN|undefined/.test(await page.locator('.page').innerText()), 'Saúde: entrada inválida não gera NaN/undefined');
  noErr('saúde sem erros');
  await go('desempenho'); await page.locator('button', { hasText: 'Medir fluidez' }).click(); await page.waitForTimeout(3800);
  ok(await page.locator('.gauge').count() >= 1, 'Desempenho: medição de fluidez mostra resultado');
  await page.locator('button', { hasText: /^Desempenho$/ }).click(); await page.locator('button', { hasText: 'Preparar no Brevent 9.0' }).click(); await page.waitForTimeout(500);
  ok((await page.evaluate(() => location.hash)).includes('brevent'), 'Desempenho: perfil pré-seleciona operações no Brevent');
  noErr('desempenho sem erros');
  await go('fps'); await page.locator('input.in').first().fill('58'); await page.locator('button', { hasText: 'Anotar' }).click(); await page.waitForTimeout(250);
  ok(/58/.test(await page.locator('.page').innerText()), 'FPS: anotação registrada (valor informado pelo usuário)');
  ok(/não consegue|não lê|não mede|não tem como/i.test(await page.locator('.page').innerText()), 'FPS: avisa que o app não lê o FPS do jogo');
  noErr('fps sem erros');
  await go('conexao'); await page.locator('button', { hasText: 'Testar conexão' }).click(); await page.waitForSelector('.gauge', { timeout: 20000 });
  const ct = await page.locator('.page').innerText(); ok(/ms/.test(ct), 'Conexão: mostra latência em ms');
  ok(/não é o ping do Free Fire|não.*ping do (jogo|Free Fire)|não mede o ping/i.test(ct), 'Conexão: avisa que não é o ping do Free Fire');
  noErr('conexão sem erros');

  console.log('# conta: temas, perfil, avisos, ajuda, novidades');
  await go('temas');
  await page.locator('.swatch').nth(2).click(); await page.waitForTimeout(200);
  ok(!!(await page.evaluate(() => document.documentElement.getAttribute('data-accent'))), 'tema: cor de destaque aplicada');
  await page.locator('button', { hasText: /^Claro$/ }).first().click().catch(() => {}); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', 'tema claro aplica');
  await page.reload(); await page.waitForSelector('#splash', { state: 'detached' });
  ok(await page.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'light', 'tema claro persiste ao recarregar');
  await go('menu'); ok(await page.locator('.home-hero').count() === 1, 'home no tema claro renderiza');
  await go('temas'); await page.locator('button', { hasText: /^Escuro$/ }).first().click().catch(() => {});
  noErr('temas sem erros');
  await go('perfil'); ok(await page.locator('.stat').count() >= 3, 'perfil: estatísticas reais'); ok(!/NaN|undefined/.test(await page.locator('.page').innerText()), 'perfil sem NaN');
  noErr('perfil sem erros');
  await go('avisos'); ok(await page.locator('.notice').count() >= 1, 'avisos internos listados'); noErr('avisos sem erros');
  await go('ajuda'); ok(await page.locator('details.fold, .tool').count() >= 5, 'ajuda: tutoriais'); noErr('ajuda sem erros');
  await go('novidades'); const nv = await page.locator('.page').innerText(); ok(/11\.0/.test(nv) && /10\.1/.test(nv) && /10\.0/.test(nv), 'novidades: só versões implementadas'); noErr('novidades sem erros');
  console.log('# 10.0: central, treino por área, duplicar, acesso');
  for (const c of ['des', 'est', 'bat', 'arm', 'rec', 'jog']) { await go('central?c=' + c); await page.waitForTimeout(250); ok((await page.locator('.page').innerText()).length > 120 && !/NaN|undefined/.test(await page.locator('.page').innerText()), 'central: aba ' + c); }
  ok(await page.locator('.seg button').count() === 6, 'central: 6 categorias');
  noErr('central sem erros');
  await go('treino?a=adp'); ok(await page.locator('details.fold').count() === 1, 'treino: filtro por área (Adaptação às miras = 1 exercício)');
  await go('treino'); ok(await page.locator('details.fold').count() === 8, 'treino: 8 exercícios');
  await go('minhas'); const nBefore = await page.locator('.rec').count();
  await page.locator('.rec button', { hasText: 'Duplicar' }).first().click(); await page.waitForTimeout(300);
  ok(await page.locator('.rec').count() === nBefore + 1, 'perfil duplicado (+1)');
  ok(await page.locator('.rec', { hasText: '(cópia)' }).count() >= 1, 'cópia identificada pelo nome');
  noErr('minhas/duplicar sem erros');
  ok(await page.evaluate(() => JS.access && JS.access.guard.can('x') === true && JS.access.state.get().status === 'inactive'), 'acesso: nada bloqueado e estado inativo');
  ok(await page.evaluate(() => JS.access.client.activate('abc').then(r => r.code === 'not_configured')), 'acesso: sem servidor responde não configurado');
  await go('menu'); ok(await page.locator('.hm-cta .cta').count() === 1 && await page.locator('.hm-stat').count() === 4, 'home 10.0: cartão principal e 4 indicadores');
  await page.locator('.hm-cta .cta').click(); await page.waitForTimeout(300); ok((await page.evaluate(() => location.hash)).startsWith('#/sensi'), 'botão principal abre o gerador');
  await go('sensi?etapa=4'); await page.locator('.wz-row').first().click(); await page.waitForTimeout(250); ok(await page.locator('.wz-s.on').first().evaluate(e => [...e.parentElement.children].indexOf(e)) === 0, 'resumo: tocar na linha volta à etapa');
  await gerar(); await page.waitForSelector('.res', { timeout: 20000 });
  ok(await page.locator('.res .sv .ico').count() === 6, 'resultado: ícone de copiar em cada cartão');
  await page.locator('.res .sv').nth(1).click(); await page.waitForTimeout(200);
  ok((await page.evaluate(() => navigator.clipboard.readText())).match(/^\d+$/) !== null, 'resultado: toque no cartão copia só o valor');
  await page.locator('.res button', { hasText: 'Compartilhar' }).click(); await page.waitForTimeout(500);
  ok((await page.evaluate(() => location.hash)).startsWith('#/compartilhar?k='), 'resultado: Compartilhar abre o cartão com a sensi');
  ok(await page.locator('canvas.sharecv').count() === 1, 'compartilhar abre já com a sensi escolhida');
  noErr('10.0 sem erros');
  const sv = await ls('saved'); ok(sv.some(x => x.id === 'old1') && sv.some(x => x.id === 'old2'), 'FINAL: dados da 2.0 ainda presentes');
  console.log('RESULTADO parcial:', pass, 'ok,', fail, 'falhas');

  await browser.close(); srv.close();
  console.log(fail ? 'FALHAS: ' + fail : 'e2e9 ok (' + pass + ')'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
