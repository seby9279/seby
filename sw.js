const CACHE_NAME = "seasonax-4y-v122";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-512.png",
  "./sp500_a.js",
  "./sp500_b.js",
  "./eu600.js",
  "./ftse_intl.js",
  "./profiles.js",
  "./portfolio_data.js",
  "./ui_chart.js",
  "./ui_screener.js",
  "./core.js",
  "./chart_calc.js",
  "./chart_draw.js",
  "./chart_ui.js",
  "./screener.js",
  "./screener_tbl.js",
  "./screener_io.js",
  "./portfolio.js",
  "./app.js"
];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return Promise.allSettled(
        ASSETS.map(url =>
          fetch(url, { cache: "no-store" })
            .then(res => {
              if(res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    })
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if(event.request.method !== "GET") return;
  const reqUrl = event.request.url || "";

  if(!reqUrl.startsWith(self.location.origin)) return;

  if(
    reqUrl.includes("mega_db.js") ||
    reqUrl.includes("sp500_db.js") ||
    reqUrl.includes("eu600_db.js") ||
    reqUrl.includes("intl_db.js") ||
    reqUrl.includes("/db/")
  ){
    return;
  }

  event.respondWith(
    fetch(event.request, { cache: "no-store" })
      .then(res => {
        if(res && res.ok){
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
