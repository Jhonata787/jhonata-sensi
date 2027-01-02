/* Jhônata Sensi — service worker (funcionamento offline)
   A lista de arquivos e a versão do cache são geradas por tools/atualizar-cache.py */

// <ATUALIZAR-CACHE:INICIO> (gerado por tools/atualizar-cache.py - nao edite a mao)
const VERSAO = 'v70243514df';
const ARQUIVOS = [
  './',
  './android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
  './backend/conhecimento.js',
  './backend/worker.js',
  './css/app.min.css',
  './fonts/bigshoulders-bold.woff',
  './fonts/instrumentsans-bold.woff',
  './fonts/instrumentsans-regular.woff',
  './fonts/jetbrainsmono-bold.woff',
  './fonts/jetbrainsmono-regular.woff',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './images/logo.png',
  './index.html',
  './index.src.html',
  './js/app.min.js',
  './manifest.json',
  './novidades.json',
  './offline.html'
];
// <ATUALIZAR-CACHE:FIM>

const CACHE = 'jhsensi-' + VERSAO;

self.addEventListener('install', (event) => {
  // A versão nova assume sozinha: o app recarrega uma vez e já abre atualizado.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(
      nomes.filter((n) => n.startsWith('jhsensi-') && n !== CACHE).map((n) => caches.delete(n))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  if (event.data === 'GET_VERSION' && event.source) {
    event.source.postMessage({ type: 'VERSION', versao: VERSAO });
  }
});

// Alguns hospedeiros respondem com redirecionamento; navegação não aceita resposta "redirected" vinda do cache.
async function limpa(resp) {
  if (!resp || !resp.redirected) return resp;
  const corpo = await resp.blob();
  return new Response(corpo, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Teste de conexao: sempre vai a rede (nunca responde do cache), senao o tempo medido seria falso.
  if (url.pathname.endsWith('/ping.txt')) {
    event.respondWith(fetch(req, { cache: 'no-store' }).catch(() => new Response('', { status: 503 })));
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(req, { ignoreSearch: true });
    if (guardado) return req.mode === 'navigate' ? limpa(guardado) : guardado;
    try {
      const resp = await fetch(req);
      if (resp && resp.ok && resp.type === 'basic') cache.put(req, resp.clone());
      return resp;
    } catch (erro) {
      if (req.mode === 'navigate') {
        const off = await cache.match('./offline.html');
        if (off) return limpa(off);
      }
      return new Response('Sem conexão.', { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
