const CACHE_KEY = "seasonax_4y_cache_v3";
const TTL_MS = 24 * 60 * 60 * 1000;
const mNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

let st = {
  sym: "NVDA", byYear: {}, availYrs: [], selectedYrs: new Set(), sDoy: 243, eDoy: 334,
  dir: "long", exch: "NASDAQ • USD", rows: [], cache: {}, scrResults: [],
  scrSortCol: "qHitRate", scrSortAsc: false, scrPage: 1, scrPageSize: 100,
  scrScanning: false, scrStopFlag: false, scrYrOffset: 0, noSelection: false,
  activeChartCycle: "all", chartExamYears: 40, viewStartDoy: 0
};

function loadCacheFromStorage(){
  try{
    const raw = localStorage.getItem(CACHE_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(parsed && typeof parsed === "object") st.cache = parsed;
    }
  }catch(e){ st.cache = {}; }
}

function saveCacheToStorage(){
  try{
    const keys = Object.keys(st.cache);
    if(keys.length > 60){
      keys.sort((a,b) => (st.cache[a].ts||0) - (st.cache[b].ts||0));
      for(let i = 0; i < keys.length - 60; i++) delete st.cache[keys[i]];
    }
    const slim = {};
    Object.keys(st.cache).forEach(k => {
      if(st.cache[k] && st.cache[k]._fromLocalStorage){
        slim[k] = st.cache[k];
      }
    });
    localStorage.setItem(CACHE_KEY, JSON.stringify(slim));
  }catch(e){}
}

function isCacheFresh(sym){
  const c = st.cache[sym];
  return !!(c && c.byYr && Object.keys(c.byYr).length > 0 && c.ts && (Date.now() - c.ts < TTL_MS));
}

function hasAnyCache(sym){
  const c = st.cache[sym];
  return !!(c && c.byYr && Object.keys(c.byYr).length > 0);
}

loadCacheFromStorage();

function dateToDoy(y,m,d){
  const md = [31,28,31,30,31,30,31,31,30,31,30,31];
  if(m===2 && d===29) d = 28;
  let doy = 0;
  for(let i=0;i<m-1;i++) doy += md[i];
  return doy + (d - 1);
}

function doyToStr(doy){
  let d = ((doy % 365) + 365) % 365, m = 0;
  const md = [31,28,31,30,31,30,31,31,30,31,30,31];
  while(m < 11 && d >= md[m]){ d -= md[m]; m++; }
  return String(d+1).padStart(2,"0") + " " + mNames[m];
}

function fmtPct(v){ return (v >= 0 ? "+" : "") + v.toFixed(2) + "%"; }

function matchesElectionCycle(yr, cyc){
  if(cyc === "all") return true;
  const mod = yr % 4;
  if(cyc === "elec") return mod === 0;
  if(cyc === "post") return mod === 1;
  if(cyc === "mid")  return mod === 2;
  if(cyc === "pre")  return mod === 3;
  return true;
}

const YF_MAP = {
  "EUR/USD":"EURUSD=X", "GBP/USD":"GBPUSD=X", "USD/JPY":"USDJPY=X", "AUD/USD":"AUDUSD=X",
  "USD/CHF":"USDCHF=X", "USD/CAD":"USDCAD=X", "NZD/USD":"NZDUSD=X", "EUR/AUD":"EURAUD=X",
  "GBP/JPY":"GBPJPY=X", "EUR/GBP":"EURGBP=X", "XAU/USD":"GC=F", "XAG/USD":"SI=F",
  "BTC/USD":"BTC-USD", "ETH/USD":"ETH-USD", "XRP/USD":"XRP-USD", "BNB/USD":"BNB-USD",
  "SOL/USD":"SOL-USD", "DOGE/USD":"DOGE-USD", "ADA/USD":"ADA-USD", "TRX/USD":"TRX-USD",
  "AVAX/USD":"AVAX-USD", "LINK/USD":"LINK-USD"
};

function toYahooSymbol(sym){
  if(YF_MAP[sym]) return YF_MAP[sym];
  if(sym.endsWith("/USD")) return sym.replace("/USD","-USD");
  if(sym.includes("/")) return sym.replace("/","") + "=X";
  const intlSuffixes = [".DE",".PA",".SW",".L",".AS",".MI",".MC",".ST",".CO",".OL",".HE",".BR",".VI",".LS",".IR",".WA",".PR",".BD",".AT",".TO",".AX",".HK",".T",".KS",".TW",".NS",".SA",".MX",".JK",".SI",".BK",".JO",".NYB"];
  if(sym.includes(".") && !intlSuffixes.some(sfx => sym.endsWith(sfx))){
    return sym.replace(".","-");
  }
  return sym;
}

function getPreferredDataSource(){
  return document.getElementById("scrDataSource")?.value || "github";
}

async function fetchYahooDirect(sym){
  if(typeof hydrateSymbolOnDemand === "function"){
    hydrateSymbolOnDemand(sym);
  }
  if(hasAnyCache(sym)){
    return st.cache[sym];
  }

  const yfSym = toYahooSymbol(sym);
  const yfHost1 = ["https://query1", "finance", "yahoo", "com"].join(".") + "/v8/finance/chart/";
  const yfHost2 = ["https://query2", "finance", "yahoo", "com"].join(".") + "/v8/finance/chart/";
  const url = yfHost1 + encodeURIComponent(yfSym) + "?interval=1d&range=max";
  const url2 = yfHost2 + encodeURIComponent(yfSym) + "?interval=1d&range=max";
  const proxy1 = ["https://api", "allorigins", "win"].join(".") + "/raw?url=";
  const proxies = [
    u => proxy1 + encodeURIComponent(u)
  ];

  for(let p = 0; p < proxies.length; p++){
    const targetUrl = p % 2 === 0 ? url : url2;
    try{
      const ctrl = new AbortController();
      const tId = setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch(proxies[p](targetUrl), { signal: ctrl.signal });
      clearTimeout(tId);
      if(!res.ok) continue;
      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if(!result || !result.timestamp || !result.indicators?.quote?.[0]?.close) continue;

      const tsArr = result.timestamp;
      const closes = result.indicators.quote[0].close;
      const byYr = {};

      for(let i = 0; i < tsArr.length; i++){
        const c = closes[i];
        if(c == null || isNaN(c) || c <= 0) continue;
        const dt = new Date(tsArr[i] * 1000);
        const yr = dt.getUTCFullYear();
        const m = dt.getUTCMonth() + 1;
        const d = dt.getUTCDate();
        const doy = dateToDoy(yr, m, d);
        if(!byYr[yr]) byYr[yr] = [];
        byYr[yr].push({ doy, dt: `${String(d).padStart(2,"0")} ${mNames[m-1]} ${yr}`, c: Number(c) });
      }

      const yrs = Object.keys(byYr).map(Number).sort((a,b)=>a-b);
      if(yrs.length >= 2){
        const meta = result.meta || {};
        const exchName = (meta.exchangeName || "Global") + " • " + (meta.currency || "USD");
        const pack = { byYr, exch: exchName, ts: Date.now(), _fromLocalStorage: true };
        st.cache[sym] = pack;
        saveCacheToStorage();
        return pack;
      }
    }catch(e){}
  }
  return hasAnyCache(sym) ? st.cache[sym] : null;
}

function applyDataToChart(sym, pack, customSDoy, customEDoy, customDir, customYrsCount, customCycle){
  st.sym = sym;
  st.byYear = pack.byYr;
  st.exch = pack.exch || "Global • USD";
  st.availYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y] && pack.byYr[y].length > 0).sort((a,b)=>a-b);

  const curYr = new Date().getFullYear();
  let yrsToSelect = [...st.availYrs];
  const yCount = (customYrsCount !== undefined && customYrsCount !== null) ? Number(customYrsCount) : (st.chartExamYears || 40);
  if(yCount > 0 && yCount < 90){
    const minYr = curYr - yCount;
    const filtered = yrsToSelect.filter(y => y >= minYr);
    if(filtered.length >= 2) yrsToSelect = filtered;
  }

  const cyc = customCycle || st.activeChartCycle || "all";
  if(cyc && cyc !== "all"){
    const cycFiltered = yrsToSelect.filter(y => matchesElectionCycle(y, cyc));
    if(cycFiltered.length >= 2){
      yrsToSelect = cycFiltered;
      st.activeChartCycle = cyc;
    } else {
      st.activeChartCycle = "all";
    }
  } else {
    st.activeChartCycle = "all";
  }

  st.selectedYrs = new Set(yrsToSelect);
  st.viewStartDoy = 0;
  st._initJan1Sym = sym;

  if(customSDoy !== undefined && customEDoy !== undefined){
    st.sDoy = customSDoy;
    st.eDoy = customEDoy;
    st.noSelection = false;
  } else {
    st.noSelection = true;
  }
  if(customDir) st.dir = customDir;

  const badge = document.getElementById("statusBadge");
  if(badge){
    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = "✅ DB Online: " + sym + " (" + st.availYrs.length + " ani)";
  }

  if(typeof renderYearCheckboxes === "function") renderYearCheckboxes();
  if(typeof updB === "function") updB();
  const bY = document.getElementById("bY");
  if(bY) bY.textContent = st.selectedYrs.size + " years" + (st.activeChartCycle !== "all" ? " (" + st.activeChartCycle + ")" : "") + " ▾";
  if(typeof calc === "function") calc();
}

async function loadLive(sym, customSDoy, customEDoy, customDir, customYrsCount, customCycle){
  if(!sym) return;
  sym = sym.trim().toUpperCase();
  const badge = document.getElementById("statusBadge");
  if(badge){
    badge.style.background = "#e0f2fe";
    badge.style.color = "#0369a1";
    badge.textContent = "⏳ Se încarcă " + sym + "...";
  }

  if(typeof hydrateSymbolOnDemand === "function"){
    hydrateSymbolOnDemand(sym);
  }

  if(!hasAnyCache(sym) && typeof ensureDbForSymbolIfNeeded === "function"){
    await ensureDbForSymbolIfNeeded(sym);
  }

  if(hasAnyCache(sym)){
    applyDataToChart(sym, st.cache[sym], customSDoy, customEDoy, customDir, customYrsCount, customCycle);
    return;
  }

  const pack = await fetchYahooDirect(sym);
  if(pack){
    applyDataToChart(sym, pack, customSDoy, customEDoy, customDir, customYrsCount, customCycle);
  } else if(badge){
    badge.style.background = "#fee2e2";
    badge.style.color = "#991b1b";
    badge.textContent = "⚠️ Nu s-au găsit date pentru " + sym;
  }
}
