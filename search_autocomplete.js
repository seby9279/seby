(function initInstantPrefixSearch(){
  const POPULAR_SEARCH_ITEMS = [
    { s: "EUR/USD", n: "Euro / US Dollar", sec: "FX" },
    { s: "GBP/USD", n: "British Pound / US Dollar", sec: "FX" },
    { s: "USD/JPY", n: "US Dollar / Japanese Yen", sec: "FX" },
    { s: "AUD/USD", n: "Australian Dollar / US Dollar", sec: "FX" },
    { s: "USD/CHF", n: "US Dollar / Swiss Franc", sec: "FX" },
    { s: "USD/CAD", n: "US Dollar / Canadian Dollar", sec: "FX" },
    { s: "NZD/USD", n: "New Zealand Dollar / US Dollar", sec: "FX" },
    { s: "EUR/AUD", n: "Euro / Australian Dollar", sec: "FX" },
    { s: "GBP/JPY", n: "British Pound / Japanese Yen", sec: "FX" },
    { s: "EUR/GBP", n: "Euro / British Pound", sec: "FX" },
    { s: "XAU/USD", n: "Gold", sec: "Commodity" },
    { s: "XAG/USD", n: "Silver", sec: "Commodity" },
    { s: "PL=F", n: "Platinum", sec: "Commodity" },
    { s: "HG=F", n: "Copper", sec: "Commodity" },
    { s: "CL=F", n: "WTI Crude Oil", sec: "Commodity" },
    { s: "PA=F", n: "Palladium", sec: "Commodity" },
    { s: "NG=F", n: "Natural Gas", sec: "Commodity" },
    { s: "ZC=F", n: "Corn", sec: "Commodity" },
    { s: "ZS=F", n: "Soybeans", sec: "Commodity" },
    { s: "ZW=F", n: "Wheat", sec: "Commodity" },
    { s: "BTC/USD", n: "Bitcoin (BTC)", sec: "Crypto" },
    { s: "ETH/USD", n: "Ethereum (ETH)", sec: "Crypto" },
    { s: "XRP/USD", n: "XRP (XRP)", sec: "Crypto" },
    { s: "BNB/USD", n: "BNB (BNB)", sec: "Crypto" },
    { s: "SOL/USD", n: "Solana (SOL)", sec: "Crypto" },
    { s: "DOGE/USD", n: "Dogecoin (DOGE)", sec: "Crypto" },
    { s: "ADA/USD", n: "Cardano (ADA)", sec: "Crypto" },
    { s: "TRX/USD", n: "TRON (TRX)", sec: "Crypto" },
    { s: "AVAX/USD", n: "Avalanche (AVAX)", sec: "Crypto" },
    { s: "LINK/USD", n: "Chainlink (LINK)", sec: "Crypto" },
    { s: "^GSPC", n: "S&P 500 Index", sec: "Index" },
    { s: "^DJI", n: "Dow Jones Industrial Average", sec: "Index" },
    { s: "^IXIC", n: "NASDAQ 100", sec: "Index" },
    { s: "^GDAXI", n: "DAX Index", sec: "Index" },
    { s: "^STOXX50E", n: "EuroStoxx 50", sec: "Index" },
    { s: "^FCHI", n: "CAC 40", sec: "Index" },
    { s: "^N225", n: "Nikkei 225", sec: "Index" },
    { s: "^VIX", n: "CBOE Volatility Index (VIX)", sec: "Index" },
    { s: "DX-Y.NYB", n: "U.S. Dollar Index (DXY)", sec: "Index" }
  ];

  let activeIdx = -1;
  let currentMatches = [];

  function getFavoriteSymSet(){
    const set = new Set();
    try{
      const favs = (typeof getScreenerFavorites === "function")
        ? getScreenerFavorites()
        : JSON.parse(localStorage.getItem("seasonax_scr_favorites_v1") || "[]");
      if(Array.isArray(favs)){
        favs.forEach(f => { if(f && f.sym) set.add(String(f.sym).trim()); });
      }
    }catch(e){}
    return set;
  }

  function getUniverse(){
    let favItems = [];
    try{
      const favs = (typeof getScreenerFavorites === "function")
        ? getScreenerFavorites()
        : JSON.parse(localStorage.getItem("seasonax_scr_favorites_v1") || "[]");
      if(Array.isArray(favs)){
        favItems = favs.filter(f => f && f.sym).map(f => ({
          s: String(f.sym).trim(),
          n: f.name || f.sym,
          sec: f.sec || "Favorite"
        }));
      }
    }catch(e){}

    const raw = [
      ...favItems,
      ...POPULAR_SEARCH_ITEMS,
      ...(typeof SP500_ALL !== "undefined" ? SP500_ALL : []),
      ...(typeof STOXX_EU600_ALL !== "undefined" ? STOXX_EU600_ALL : []),
      ...(typeof FTSE_INTL_LEADERS !== "undefined" ? FTSE_INTL_LEADERS : [])
    ];
    const map = new Map();
    for(let i = 0; i < raw.length; i++){
      const it = raw[i];
      if(it && it.s && !map.has(it.s)){
        map.set(it.s, { s: it.s, n: it.n || it.s, sec: it.sec || "" });
      }
    }
    return Array.from(map.values());
  }

  function findMatches(rawQuery, limit = 20){
    const q = (rawQuery || "").trim().toLowerCase();
    if(!q) return [];
    const all = getUniverse();
    const favSet = getFavoriteSymSet();
    const symStarts = [], nameStarts = [], wordStarts = [];

    for(let i = 0; i < all.length; i++){
      const it = all[i];
      const sLow = it.s.toLowerCase();
      const nLow = it.n.toLowerCase();
      const enriched = Object.assign({}, it, { isFav: favSet.has(it.s) });
      if(sLow.startsWith(q)) symStarts.push(enriched);
      else if(nLow.startsWith(q)) nameStarts.push(enriched);
      else if(nLow.includes(" " + q) || nLow.includes("(" + q)) wordStarts.push(enriched);
    }

    const byFavThenLen = (a, b) => (b.isFav - a.isFav) || (a.s.length - b.s.length) || a.s.localeCompare(b.s);
    const byFavThenName = (a, b) => (b.isFav - a.isFav) || a.n.localeCompare(b.n);
    symStarts.sort(byFavThenLen);
    nameStarts.sort(byFavThenName);
    wordStarts.sort(byFavThenName);
    return [...symStarts, ...nameStarts, ...wordStarts].slice(0, limit);
  }

  function setupDom(){
    const inp = document.getElementById("customSym");
    if(!inp || inp.dataset.instantReady) return;
    inp.dataset.instantReady = "1";
    inp.setAttribute("autocomplete", "off");
    inp.removeAttribute("list");

    const box = inp.closest(".srch");
    if(!box) return;
    box.style.position = "relative";

    const style = document.createElement("style");
    style.textContent = `
      .srch-dd{display:none;position:absolute;left:0;top:calc(100% + 4px);width:360px;max-width:92vw;max-height:320px;overflow-y:auto;background:#fff;border:1px solid #cbd5e1;border-radius:6px;box-shadow:0 12px 28px rgba(15,23,42,.22);z-index:250}
      .srch-dd.open{display:block}
      .srch-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-bottom:1px solid #f1f5f9;cursor:pointer;font-size:12px}
      .srch-item:last-child{border-bottom:none}
      .srch-item:hover,.srch-item.act{background:#e6f7f9}
      .srch-sym{font-weight:800;color:#009bb0;min-width:78px}
      .srch-name{flex:1;color:#1e293b;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .srch-sec{font-size:10px;color:#64748b;background:#f8fafc;border:1px solid #e2e8f0;padding:1px 5px;border-radius:3px;white-space:nowrap}
      @media(max-width:768px){.srch-dd{width:100%;max-width:100%}}
    `;
    document.head.appendChild(style);

    const dd = document.createElement("div");
    dd.className = "srch-dd";
    dd.id = "srchDropdown";
    box.appendChild(dd);

    function closeDd(){
      dd.classList.remove("open");
      dd.innerHTML = "";
      activeIdx = -1;
      currentMatches = [];
    }

    function pickSym(sym){
      inp.value = "";
      closeDd();
      if(typeof closeMobileMenu === "function") closeMobileMenu();
      const params = (typeof getScreenerSyncParams === "function") ? getScreenerSyncParams() : { yrs: 40, cyc: "all" };
      if(typeof openChartInNewTab === "function"){
        openChartInNewTab(sym, undefined, undefined, "long", params.yrs, params.cyc);
      }
    }

    function renderDd(val){
      const q = (val || "").trim();
      if(!q){ closeDd(); return; }
      currentMatches = findMatches(q, 20);
      activeIdx = currentMatches.length > 0 ? 0 : -1;
      if(!currentMatches.length){
        dd.innerHTML = '<div style="padding:8px 11px;color:#64748b;font-size:11.5px">Nicio companie nu începe cu „<b>' + q.replace(/</g, "&lt;") + '</b>”</div>';
        dd.classList.add("open");
        return;
      }
      dd.innerHTML = currentMatches.map((m, idx) =>
        '<div class="srch-item' + (idx === 0 ? " act" : "") + '" data-sym="' + m.s.replace(/"/g, "&quot;") + '">' +
          '<span class="srch-sym">' + (m.isFav ? '<span style="color:#f59e0b">★</span> ' : '') + m.s + '</span>' +
          '<span class="srch-name">' + m.n.replace(/</g, "&lt;") + '</span>' +
          (m.sec ? '<span class="srch-sec">' + m.sec + '</span>' : '') +
        '</div>'
      ).join("");
      dd.classList.add("open");
    }

    dd.addEventListener("mousedown", e => {
      const row = e.target.closest(".srch-item");
      if(row){ e.preventDefault(); pickSym(row.dataset.sym); }
    });

    inp.addEventListener("input", () => renderDd(inp.value));
    inp.addEventListener("focus", () => renderDd(inp.value));
    inp.addEventListener("keydown", e => {
      const isOpen = dd.classList.contains("open") && currentMatches.length > 0;
      if(e.key === "ArrowDown" && isOpen){
        e.preventDefault();
        activeIdx = (activeIdx + 1) % currentMatches.length;
      } else if(e.key === "ArrowUp" && isOpen){
        e.preventDefault();
        activeIdx = (activeIdx - 1 + currentMatches.length) % currentMatches.length;
      } else if(e.key === "Escape"){
        closeDd();
        return;
      } else if(e.key === "Enter"){
        e.preventDefault();
        if(isOpen && activeIdx >= 0 && currentMatches[activeIdx]){
          pickSym(currentMatches[activeIdx].s);
        } else if(inp.value.trim()){
          const m = findMatches(inp.value, 1);
          pickSym(m.length ? m[0].s : inp.value.trim().toUpperCase());
        }
        return;
      } else {
        return;
      }
      dd.querySelectorAll(".srch-item").forEach((el, i) => {
        el.classList.toggle("act", i === activeIdx);
        if(i === activeIdx) el.scrollIntoView({ block: "nearest" });
      });
    });

    document.addEventListener("click", e => {
      if(!box.contains(e.target)) closeDd();
    });

    window.populateGlobalSearchDatalist = function(){
      getUniverse();
    };
  }

  setupDom();
  window.addEventListener("DOMContentLoaded", setupDom);
})();
