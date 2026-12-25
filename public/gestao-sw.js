const offlinePage = `<!doctype html>
<html lang="pt-BR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#102e25">
<title>Castro Gestão | Sem conexão</title>
<style>
  body { margin: 0; padding: 24px; font: 1rem/1.5 system-ui, sans-serif; color: #fff; background: #102e25; }
  main { max-width: 420px; margin: 12vh auto; }
  h1 { line-height: 1.15; }
  a { display: inline-block; padding: .65rem 1rem; color: #102e25; background: #c2ef85; border-radius: .5rem; font-weight: 700; }
</style>
<main>
  <p>Castro Gestão</p>
  <h1>Sem conexão</h1>
  <p>Reconecte-se para abrir o painel. Se houver um formulário aberto em outra aba, mantenha a aba aberta até conseguir salvar.</p>
  <a href="/gerenciar">Tentar novamente</a>
</main>
<script>window.addEventListener("online", () => location.reload(), { once: true });</script>
</html>`;

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  event.waitUntil(self.registration.showNotification("Castro Gestão", {
    body: "Há pendências para conferir no painel.",
    tag: "castro-pendencias",
    icon: "/gestao-192.png",
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/gerenciar"));
});

// Retorna uma página pública embutida. Dados e páginas autenticadas nunca são gravados em cache.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.mode !== "navigate" ||
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !/^\/gerenciar(\/|$)/.test(url.pathname)
  ) {
    return;
  }

  event.respondWith(fetch(request).catch(() => new Response(offlinePage, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  })));
});
