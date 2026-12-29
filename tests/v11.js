/* 11.0 no Chrome: JHÔNATA AI, chamada (ponte de voz simulada), erros, áreas novas e PDF. Uso: node tests/v11.js */
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff': 'font/woff' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '  ok  ' : '  FALHA', m); };
const RECUSA = 'Eu só consigo ajudar com dúvidas sobre o Jhônata Sensi.';
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  async function abrir(perm, largura) {
    const ctx = await browser.newContext({ viewport: { width: largura || 360, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', acceptDownloads: true });
    const page = await ctx.newPage(), errs = [], pedidos = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.route('**/jhonata-sensi-ia.**', r => { const b = r.request().postDataJSON(); pedidos.push(b); const q = b.mensagens[b.mensagens.length - 1].texto;
      r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ texto: /capital/i.test(q) ? RECUSA : 'Resposta sobre: ' + q }) }); });
    await page.addInitScript((perm) => {
      localStorage.setItem('jhs.access.cfg', JSON.stringify({ endpoint: '', off: true })); localStorage.setItem('jhs.release11.seen', 'true');
      if (!perm) return;
      window.__log = []; const fila = ['como gero uma sensi', 'como salvo um backup', 'qual a capital da França'];
      const ev = (t, d, ms) => setTimeout(() => window.__vozEvento && window.__vozEvento(t, d), ms);
      let falando = false, t;
      window.JSNativo = { permissao() { ev('permissao', { status: perm }, 20); }, ouvir() { __log.push(falando ? 'MIC-DURANTE-FALA' : 'ouvir'); const x = fila.shift(); if (x) ev('resultado', { texto: x }, 250); },
        falar(txt, id) { falando = true; __log.push('falar'); t = setTimeout(() => { falando = false; window.__vozEvento('falou', { id }); }, 400); }, pararFala() { falando = false; clearTimeout(t); },
        pararEscuta() {}, vivaVoz(v) { __log.push('viva:' + v); }, encerrar() { __log.push('encerrar'); }, salvarArquivo() {} };
    }, perm || null);
    await page.goto(base); await page.waitForSelector('#splash', { state: 'detached', timeout: 20000 });
    return { ctx, page, errs, pedidos, go: async (h) => { await page.evaluate(h => location.hash = '#/' + h, h); await page.waitForTimeout(350); } };
  }
  const enviar = async (a, t) => { await a.page.fill('.chatf input', t); await a.page.click('.ai-send'); await a.page.waitForTimeout(500); };
  const ultima = (a) => a.page.locator('.bub.bot').last().innerText();

  let a = await abrir();
  await a.page.screenshot({ path: '/tmp/s-home.png' });
  ok(await a.page.locator('.h11-ai').count() === 1, 'home tem o JHÔNATA AI');
  await a.go('sensi');
  await a.page.evaluate(() => { const E = JS.engine, st = E.defaultState(); E.saveState(st); JS.util.saveSensi({ geral: 170, redDot: 180, scope2x: 160, scope4x: 140, awm: 100, look: 60 }, 'Teste ã', 'X1', null); });
  await a.go('assistente'); await enviar(a, 'minha mira está passando da cabeça');
  ok(/passando da cabeça/.test(await ultima(a)), 'pergunta sobre o app/jogo respondida');
  ok(await a.page.locator('.ai-prop .adj').count() >= 1, 'proposta de ajuste exibida');
  ok(/para/.test(a.pedidos[0].proposta) && /Sensibilidade atual/.test(a.pedidos[0].contexto), 'contexto e ajuste enviados ao servidor');
  await a.page.locator('.ai-fb .chip', { hasText: 'piorou' }).click(); await a.page.waitForTimeout(400);
  ok(await a.page.evaluate(() => JS.store.get('ia.mem', [])[0].res) === 'piorou', 'resultado do teste memorizado');
  await a.page.screenshot({ path: '/tmp/s-chat.png' });
  await enviar(a, 'qual a capital da França'); ok((await ultima(a)).includes(RECUSA), 'fora do assunto: recusa exibida');
  await a.page.reload(); await a.page.waitForSelector('#splash', { state: 'detached' }); await a.page.waitForTimeout(400);
  ok(await a.page.locator('.bub.me').count() === 2, 'histórico persiste ao recarregar');
  await a.ctx.setOffline(true); await enviar(a, 'está difícil puxar capa');
  ok(/Sem internet/.test(await ultima(a)), 'sem internet: aviso e resposta local');
  await a.ctx.setOffline(false);
  for (const r of ['biblioteca', 'aparelhos-meus', 'painel', 'conquistas', 'novidades', 'menu']) {
    await a.go(r); const larg = await a.page.evaluate(() => document.documentElement.scrollWidth);
    ok((await a.page.locator('.page').innerText()).length > 40 && larg <= 360, r + ' renderiza sem rolagem lateral');
    await a.page.screenshot({ path: '/tmp/s-' + r + '.png' });
  }
  await a.go('aparelhos-meus'); await a.page.click('text=Cadastrar aparelho'); await a.page.click('text=Preencher com este celular'); await a.page.click('.sheet >> text=Salvar');
  ok(await a.page.evaluate(() => JS.store.get('meus.disp', []).length) === 1, 'aparelho cadastrado');
  await a.go('biblioteca');
  const [dl] = await Promise.all([a.page.waitForEvent('download'), a.page.locator('button', { hasText: 'PDF' }).first().click()]);
  await dl.saveAs('/tmp/t.pdf'); ok(fs.readFileSync('/tmp/t.pdf').slice(0, 8).toString() === '%PDF-1.4', 'PDF gerado');
  ok(await a.page.evaluate(() => { const b = JS.engine.backupBuild(null, JS.store.dump(), {}); return !!b.data['ia.conversas'] && !!b.data['meus.disp'] && JS.engine.backupValidate(JSON.stringify(b)).ok; }), 'backup inclui dados novos');
  ok(a.errs.length === 0, 'sem erros de JS ' + a.errs.join('|')); await a.ctx.close();

  a = await abrir('ok'); await a.go('chamada'); await a.page.waitForTimeout(1200); await a.page.screenshot({ path: '/tmp/s-call.png' }); await a.page.waitForTimeout(3500);
  const leg = await a.page.locator('.call-leg').innerText(), log = await a.page.evaluate(() => __log);
  ok(/Oi! Aqui é o JHÔNATA AI/.test(leg), 'call: saudação');
  ok(/como gero uma sensi/.test(leg) && /como salvo um backup/.test(leg) && leg.includes(RECUSA), 'call: três perguntas em ciclo, uma fora do assunto');
  ok(!log.includes('MIC-DURANTE-FALA'), 'call: microfone desligado enquanto fala');
  await a.page.click('.call-b.desl'); await a.page.waitForTimeout(300);
  ok((await a.page.evaluate(() => __log)).includes('encerrar') && /assistente/.test(a.page.url()), 'call: desligar para mic e voz');
  ok(a.errs.length === 0, 'call sem erros ' + a.errs.join('|')); await a.ctx.close();

  a = await abrir('negado'); await a.go('chamada'); await a.page.waitForTimeout(500);
  ok(/Microfone negado/.test(await a.page.locator('.call').innerText()), 'microfone negado: aviso');
  await a.page.click('text=Ir para o chat'); await a.page.waitForTimeout(400); await enviar(a, 'como instalo o app');
  ok(/como instalo/.test(await ultima(a)), 'microfone negado: chat continua');
  await a.ctx.close();
  a = await abrir(null, 320); await a.go('assistente'); ok(await a.page.evaluate(() => document.documentElement.scrollWidth) <= 320, 'chat em 320 px'); await a.ctx.close();
  console.log(`v11: ${pass} ok, ${fail} falhas`); await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
