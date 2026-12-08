// Service worker: deixa o app abrir sem internet e se atualizar sozinho.
// Ao mudar arquivos do app, aumente a VERSAO para forçar a atualização nos celulares.
const VERSAO = 'contas-v1.16.0';
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'firebase-config.js', 'manifest.webmanifest',
  'vendor/firebase.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  // cache: 'reload' ignora o cache HTTP do GitHub Pages (10 min), garantindo os arquivos novos.
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Dados do Firebase (Firestore/Auth) nunca passam pelo cache: o próprio SDK cuida disso.
  if (/googleapis\.com$/.test(url.hostname) && !url.hostname.startsWith('fonts.')) return;
  const estatico = url.origin === location.origin || url.hostname.startsWith('fonts.');
  if (!estatico) return;
  // Arquivos do app: rede primeiro (pega atualizações), cache se estiver sem internet.
  // Bibliotecas e fontes externas: cache primeiro.
  if (url.origin === location.origin) {
    // cache: 'no-cache' confere com o servidor a cada abertura (barato, usa ETag) e evita versão velha.
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(VERSAO).then(k => k.put(req, c)); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const c = res.clone(); caches.open(VERSAO).then(k => k.put(req, c)); return res; })));
  }
});

// Notificações (lembretes de vencimento enviados pelo GitHub Actions: scripts/lembretes.mjs).
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Contas do Mês', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || 'contas', data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    for (const c of l) if ('focus' in c) return c.focus();
    return self.clients.openWindow((e.notification.data && e.notification.data.url) || './');
  }));
});
