const CACHE_NAME = "seasonax-pwa-v123";

const APP_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-512.png",
  "./sp500_a.js?v=123",
  "./sp500_b.js?v=123",
  "./eu600.js?v=123",
  "./ftse_intl.js?v=123",
  "./ui_chart.js?v=123",
  "./ui_screener.js?v=123",
  "./core.js?v=123",
  "./chart_calc.js?v=123",
  "./chart_svg.js?v=123",
  "./chart_ui.js?v=123",
  "./screener_db.js?v=123",
  "./screener_math.js?v=123",
  "./screener.js?v=123",
  "./screener_tbl.js?v=123",
  "./screener_io.js?v=123",
  "./portfolio.js?v=123",
  "./app.js?v=123"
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
  if(url.origin !== self.location.origin) return;

  // Lasa browserul sa descarce nativ fisierele mari *_db*.js fara a le clona in SW
  if(url.pathname.includes("_db")) return;

  const isDynamicData =
    url.pathname.endsWith("profiles.js") ||
    url.pathname.endsWith("portfolio_data.js") ||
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
