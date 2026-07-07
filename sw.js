// Service worker simples: cacheia o "shell" do app (HTML/CSS/JS inline)
// para ele abrir mesmo sem sinal no campo. Os DADOS (jogadores, súmula,
// placar) continuam vindo do Supabase — sem internet, você só consegue
// ver a última tela carregada, não sincronizar novos gols.

const CACHE_NAME = 'clasico-shell-v1';
const SHELL_FILES = [
  './index.html',
  './manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Nunca cacheia chamadas ao Supabase — essas sempre vão direto pra rede.
  if (event.request.url.includes('supabase.co')) return;

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
