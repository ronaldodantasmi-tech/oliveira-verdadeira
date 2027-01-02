/* Oliveira Verdadeira — modo offline.
   Guarda o app (Bíblia, hinos, devocional e estudos já vêm dentro do
   index.html) no aparelho, para abrir sem internet depois da primeira
   visita com rede. Este arquivo também é importado pelo
   OneSignalSDKWorker.js, para o cache funcionar junto com o push sem
   um worker substituir o outro. */
var CACHE_NAME = "oliveira-v151";
var PRECACHE = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
  "/banner-joao-jonas.jpg",
  "/banner-juventude.jpg",
  "/banner-devocional.jpg",
  "/banner-visitar.jpg",
  "/banner-radio.jpg",
  "/banner-filmes.jpg",
  "/icone-radio.png",
  "/icone-biblia.png",
  "/icone-filmes.png",
  "/icone-palavra.png",
  "/icone-doar.png",
  "/icone-estudos.png",
  "/icone-hinos.png",
  "/icone-planos.png",
  "/icone-quiz.png",
  "/icone-jovens.png",
  "/icone-kids.png",
  "/kids-personagem.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      /* Um por um, com erro isolado: se faltar espaço (quota) ou um
         arquivo falhar, a instalação não quebra — o que couber fica
         guardado e o restante entra no uso. */
      return Promise.all(PRECACHE.map(function (url) {
        return cache.add(url).catch(function () { /* segue sem este item */ });
      }));
    }).then(function () { return self.skipWaiting(); })
      .catch(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        if (name !== CACHE_NAME && name.indexOf("oliveira-") === 0) {
          return caches.delete(name);
        }
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
      .catch(function () { return self.clients.claim(); })
  );
});

function isAppShell(url) {
  return url.pathname === "/" || url.pathname === "/index.html";
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  /* Só o nosso domínio: APIs (enquete, comentários, ranking, versículo
     externo, OneSignal) passam direto, sem cache e sem travar offline. */
  if (url.origin !== self.location.origin) return;
  if (/onesignal/i.test(url.pathname)) return;

  /* Navegação e página principal: rede primeiro (atualização chega
     quando há internet), cache como reserva sem rede. */
  if (req.mode === "navigate" || isAppShell(url)) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put("/index.html", copy).catch(function () {});
            cache.put("/", res.clone()).catch(function () {});
          }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return caches.match("/index.html", { ignoreSearch: true })
          .then(function (hit) { return hit || caches.match("/", { ignoreSearch: true }); })
          .then(function (hit) {
            return hit || new Response(
              "<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\">" +
              "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
              "<title>Oliveira Verdadeira</title>" +
              "<body style=\"font-family:system-ui;padding:2rem;line-height:1.6\">" +
              "<h1>Sem internet agora</h1><p>Abre o app uma vez com internet " +
              "para ele ficar guardado no aparelho. Depois a Bíblia abre " +
              "mesmo sem rede.</p></body></html>",
              { headers: { "Content-Type": "text/html; charset=utf-8" } }
            );
          });
      })
    );
    return;
  }

  /* Demais arquivos do app (banners, ícones, manifest): cache primeiro,
     atualizando por trás quando houver rede. */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy).catch(function () {});
          }).catch(function () {});
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
