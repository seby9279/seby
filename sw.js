const CACHE_NAME = "seasonax-pwa-v120";

const APP_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-512.png",
  "./sp500_a.js?v=120",
  "./sp500_b.js?v=120",
  "./eu600.js?v=120",
  "./ftse_intl.js?v=120",
  "./ui_chart.js?v=120",
  "./ui_screener.js?v=120",
  "./core.js?v=120",
  "./chart_calc.js?v=120",
  "./chart_svg.js?v=120",
  "./chart_ui.js?v=120",
  "./screener_db.js?v=120",
  "./screener_math.js?v=120",
  "./screener.js?v=120",
  "./screener_tbl.js?v=120",
  "./screener_io.js?v=120",
  "./portfolio.js?v=120",
  "./app.js?v=120"
];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL_ASSETS)).catch(() => {})
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if(req.method !== "GET") return;

  const url = new URL(req.url);

  // Nu intercepta apelurile externe (GitHub API, Yahoo Finance, Telegram)
  if(url.origin !== self.location.origin) return;

  // Datele dinamice (profiles.js, portfolio_data.js, *_db*.js, db/*.json) -> Network First cu fallback la cache
  const isDynamicData =
    url.pathname.endsWith("profiles.js") ||
    url.pathname.endsWith("portfolio_data.js") ||
    url.pathname.includes("_db") ||
    url.pathname.includes("/db/");

  if(isDynamicData){
    event.respondWith(
      fetch(req)
        .then(res => {
          if(res && res.ok){
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Fișierele aplicației -> Cache First cu actualizare în fundal
  event.respondWith(
    caches.match(req).then(cached => {
      const fetchPromise = fetch(req)
        .then(res => {
          if(res && res.ok){
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
