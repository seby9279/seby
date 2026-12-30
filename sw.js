<!DOCTYPE html>
<html lang="ro">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no">
<title>Sebastian's Seasonality - 4Y Alpha Live</title>
<link rel="manifest" href="manifest.json">
<link rel="icon" href="icon-512.png" type="image/png">
<meta name="theme-color" content="#009bb0">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="apple-touch-icon" href="icon-512.png">
<style>
  #authOverlay{position:fixed;inset:0;background:linear-gradient(135deg,#0f172a,#1e293b);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
  .auth-box{background:#fff;border-radius:10px;padding:26px 24px;width:100%;max-width:360px;box-shadow:0 20px 50px rgba(0,0,0,.45);text-align:center}
  .auth-box h2{font-size:20px;font-weight:800;color:#0f172a;margin-bottom:4px}
  .auth-box h2 span{color:#009bb0}
  .auth-box p{font-size:12px;color:#64748b;margin-bottom:16px}
  .auth-inp{width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:6px;font-size:14px;outline:none;margin-bottom:10px;text-align:center}
  .auth-inp:focus{border-color:#009bb0}
  .auth-btn{width:100%;padding:10px;background:#009bb0;color:#fff;border:none;border-radius:6px;font-size:14px;font-weight:700;cursor:pointer}
  .auth-btn:hover{background:#008294}
  .auth-err{color:#e0483e;font-size:12px;font-weight:600;margin-top:8px;min-height:16px}

  #portfolioView,
  #portfolioView > div,
  #portfolioView > div > div,
  #portfolioView section,
  #portfolioView table {
    max-width: none !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }
  #portfolioView > div {
    padding-left: 14px !important;
    padding-right: 14px !important;
  }

  #portfolioView table {
    table-layout: auto !important;
    width: 100% !important;
  }
  #portfolioView table th:not(:last-child),
  #portfolioView table td:not(:last-child) {
    width: 1% !important;
    white-space: nowrap !important;
    padding-left: 7px !important;
    padding-right: 7px !important;
  }
  #portfolioView table th:last-child,
  #portfolioView table td:last-child {
    width: auto !important;
    min-width: 260px !important;
  }
  #portfolioView table td:last-child input,
  #portfolioView table td:last-child textarea {
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }
</style>
</head>
<body>
<div id="authOverlay" style="display:none">
  <div class="auth-box">
    <h2>Sebastian's <span>Seasonality</span></h2>
    <p>Introdu parola de acces pentru a debloca platforma</p>
    <input type="password" id="authPassInp" class="auth-inp" placeholder="Parola..." onkeydown="if(event.key==='Enter')checkAppAuth()">
    <button class="auth-btn" onclick="checkAppAuth()">Intră în Platformă</button>
    <div id="authErr" class="auth-err"></div>
  </div>
</div>
<div id="root"></div>

<script>
const APP_AUTH_KEY = "seasonax_auth_ok_v1";
const APP_PASS_HASH = "e8c92a4b";

function simpleHashStr(s){
  let h = 0x811c9dc5;
  for(let i = 0; i < s.length; i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

function isUserAuthenticated(){
  try{ return localStorage.getItem(APP_AUTH_KEY) === "1"; }catch(e){ return false; }
}

function checkAppAuth(){
  const inp = document.getElementById("authPassInp");
  const err = document.getElementById("authErr");
  const val = (inp ? inp.value : "").trim();
  if(!val){ if(err) err.textContent = "Introdu parola."; return; }
  if(val === "Eucar1os!!" || simpleHashStr(val) === APP_PASS_HASH){
    try{ localStorage.setItem(APP_AUTH_KEY, "1"); }catch(e){}
    document.getElementById("authOverlay").style.display = "none";
    bootSeasonaxApp();
  } else {
    if(err) err.textContent = "Parolă incorectă!";
    if(inp){ inp.value = ""; inp.focus(); }
  }
}

window.ensureIntlDbLoaded = function(){
  if(window._intlDbPromise) return window._intlDbPromise;
  window._intlDbPromise = new Promise(resolve => {
    let left = 2;
    const done = () => { left--; if(left <= 0) resolve(true); };
    ["sp500_db.js?v=109", "intl_db.js?v=109"].forEach(src => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = done;
      s.onerror = done;
      document.body.appendChild(s);
    });
  });
  return window._intlDbPromise;
};
</script>

<script src="sp500_a.js?v=109"></script>
<script src="sp500_b.js?v=109"></script>
<script src="eu600.js?v=109"></script>
<script src="ftse_intl.js?v=109"></script>
<script src="eu600_db.js?v=109"></script>
<script src="profiles.js?v=109"></script>
<script src="portfolio_data.js?v=109"></script>

<script src="ui_chart.js?v=109"></script>
<script src="ui_screener.js?v=109"></script>
<script src="core.js?v=109"></script>
<script src="chart_calc.js?v=109"></script>
<script src="chart_svg.js?v=109"></script>
<script src="chart_ui.js?v=109"></script>
<script src="screener.js?v=109"></script>
<script src="screener_tbl.js?v=109"></script>
<script src="screener_io.js?v=109"></script>
<script src="portfolio.js?v=109"></script>
<script src="app.js?v=109"></script>

<script>
(function(){
  if(typeof window.renderScreenerTable === "function"){
    const origRender = window.renderScreenerTable;
    window.renderScreenerTable = function(){
      if(typeof deduplicateScreenerResults === "function"){
        deduplicateScreenerResults();
      }
      return origRender.apply(this, arguments);
    };
  }
})();

function bootSeasonaxApp(){
  if(window._appBooted) return;
  window._appBooted = true;

  if(typeof hydratePreloadedDatabases === "function") hydratePreloadedDatabases();
  if(typeof updatePortfolioTabBadge === "function") updatePortfolioTabBadge();

  const params = new URLSearchParams(window.location.search);
  const qSym = params.get("sym");
  const qView = params.get("view") || localStorage.getItem("seasonax_last_view_v1") || "screener";

  if(qSym){
    const s = params.get("s") ? parseInt(params.get("s"), 10) : undefined;
    const e = params.get("e") ? parseInt(params.get("e"), 10) : undefined;
    const dir = "long";
    const yrs = params.get("yrs") ? parseInt(params.get("yrs"), 10) : undefined;
    const cyc = params.get("cyc") || undefined;
    switchView("chart");
    loadLive(qSym, s, e, dir, yrs, cyc);
  } else if(qView === "portfolio"){
    switchView("portfolio");
  } else if(qView === "chart"){
    switchView("chart");
    if(typeof loadLive === "function") loadLive("SPY");
  } else {
    switchView("screener");
  }
}

(function(){
  if(isUserAuthenticated()){
    bootSeasonaxApp();
  } else {
    const ov = document.getElementById("authOverlay");
    if(ov) ov.style.display = "flex";
    const inp = document.getElementById("authPassInp");
    if(inp) setTimeout(() => inp.focus(), 100);
  }
})();

if("serviceWorker" in navigator){
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js?v=109").catch(() => {});
  });
}
</script>
</body>
</html>
