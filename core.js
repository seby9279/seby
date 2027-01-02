const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const mNames=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const mFull=["January","February","March","April","May","June","July","August","September","October","November","December"];
const mDays=[31,28,31,30,31,30,31,31,30,31,30,31];

const YAHOO_ALIAS_MAP = {
  "EUR/USD": "EURUSD=X",
  "GBP/USD": "GBPUSD=X",
  "USD/JPY": "USDJPY=X",
  "AUD/USD": "AUDUSD=X",
  "USD/CHF": "USDCHF=X",
  "USD/CAD": "USDCAD=X",
  "NZD/USD": "NZDUSD=X",
  "EUR/AUD": "EURAUD=X",
  "GBP/JPY": "GBPJPY=X",
  "EUR/GBP": "EURGBP=X",
  "XAU/USD": "GC=F",
  "XAG/USD": "SI=F",
  "BTC/USD": "BTC-USD",
  "ETH/USD": "ETH-USD",
  "XRP/USD": "XRP-USD",
  "BNB/USD": "BNB-USD",
  "SOL/USD": "SOL-USD",
  "DOGE/USD": "DOGE-USD",
  "ADA/USD": "ADA-USD",
  "TRX/USD": "TRX-USD",
  "AVAX/USD": "AVAX-USD",
  "LINK/USD": "LINK-USD"
};

const POPULAR_DB_PROXY_MAP = {
  "^GSPC": "SPY",
  "^DJI": "DIA",
  "^IXIC": "QQQ",
  "^GDAXI": "EXS1.DE",
  "^STOXX50E": "FEZ",
  "^FCHI": "CAC.PA",
  "^N225": "EWJ",
  "^VIX": "VXX",
  "DX-Y.NYB": "UUP",
  "XAU/USD": "GLD",
  "XAG/USD": "SLV",
  "PL=F": "PPLT",
  "HG=F": "CPER",
  "CL=F": "USO",
  "PA=F": "PALL",
  "NG=F": "UNG",
  "ZC=F": "CORN",
  "ZS=F": "SOYB",
  "ZW=F": "WEAT"
};

const DEEP_HISTORY_SYMS = new Set(["^GSPC", "XAU/USD"]);

function toYahooTicker(sym){
  if(YAHOO_ALIAS_MAP[sym]) return YAHOO_ALIAS_MAP[sym];
  if(sym.endsWith("/USD")) return sym.replace("/USD", "-USD");
  if(sym.includes("/")) return sym.replace("/", "") + "=X";
  const intlSuffixes = [".DE",".PA",".SW",".L",".AS",".MI",".MC",".ST",".CO",".OL",".HE",".BR",".VI",".LS",".IR",".WA",".PR",".BD",".AT",".TO",".AX",".HK",".T",".KS",".TW",".NS",".SA",".MX",".JK",".SI",".BK",".JO",".NYB"];
  if(sym.includes(".") && !intlSuffixes.some(suf => sym.endsWith(suf))) return sym.replace(".", "-");
  return sym;
}

function doyToStr(doy){
  let d=((doy%365)+365)%365,m=0;
  while(m<11&&d>=mDays[m]){d-=mDays[m];m++}
  return String(d+1).padStart(2,"0")+" "+mNames[m];
}

function dateToDoy(yr,mo,dy){
  let sum=0;
  for(let i=0;i<mo-1;i++)sum+=mDays[i];
  return Math.min(364,sum+dy-1);
}

function getTodayDoy(){
  const now = new Date();
  return dateToDoy(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function fmtPct(v){return (v>=0?"+":"")+v.toFixed(2)+"%";}

function matchesElectionCycle(yr, cycle){
  if(!cycle || cycle==="all") return true;
  if(cycle==="elec") return yr % 4 === 0;
  if(cycle==="post") return yr % 4 === 1;
  if(cycle==="mid")  return yr % 4 === 2;
  if(cycle==="pre")  return yr % 4 === 3;
  return true;
}

function normalizeCacheEntryToByYr(item){
  if(!item) return null;
  if(item.byYr && Object.keys(item.byYr).length > 0) return item;
  if(item.rawPacked && typeof item.rawPacked === "object"){
    const converted = slimToPack({ y: item.rawPacked, m: item.meta || {}, ts: item.ts || 0 });
    item.byYr = converted.byYr;
    return item;
  }
  if(item.byYear && typeof item.byYear === "object" && Object.keys(item.byYear).length > 0){
    const byYr = {};
    for(const [yrStr, pts] of Object.entries(item.byYear)){
      if(!Array.isArray(pts) || pts.length === 0) continue;
      byYr[yrStr] = pts.map(p => {
        const doy = p.doy !== undefined ? p.doy : (p.d !== undefined ? p.d : 0);
        return { doy, dt: p.dt || (doyToStr(doy) + " " + yrStr), c: p.c };
      });
    }
    item.byYr = byYr;
    return item;
  }
  return null;
}

function hasAnyCache(sym){
  const item = normalizeCacheEntryToByYr(st.cache[sym]);
  return !!(item && item.byYr && Object.keys(item.byYr).length > 0);
}

function isCacheFresh(sym){
  return hasAnyCache(sym);
}

function packToSlim(pack){
  if(pack && pack.rawPacked && !pack.byYr){
    return {y:pack.rawPacked,m:pack.meta||{},ts:pack.ts||0};
  }
  const slimY={};
  if(pack && pack.byYr){
    Object.keys(pack.byYr).forEach(y=>{slimY[y]=pack.byYr[y].map(pt=>(pt.doy!==undefined?pt.doy:pt.d)+":"+pt.c).join("|");});
  }
  return {y:slimY,m:pack.meta||{},ts:pack.ts||0};
}

function slimToPack(slim){
  if(slim.byYr) return slim;
  const byYr={};
  if(slim && slim.y){
    Object.keys(slim.y).forEach(yr=>{
      byYr[yr]=slim.y[yr].split("|").map(tok=>{
        const p=tok.split(":"),doy=parseInt(p[0],10);
        return {doy,dt:doyToStr(doy)+" "+yr,c:parseFloat(p[1])};
      });
    });
  }
  return {byYr,meta:slim.m||{},ts:slim.ts||0};
}

let st={
  sym:"AAPL",exch:"NYSE/NASDAQ",
  sDoy:120,eDoy:229,chartOffset:0,dir:"long",drag:false,anc:0,
  byYear:{},availYrs:[],selectedYrs:new Set(),
  drStart:{y:2017,m:0,d:1},drEnd:{y:2026,m:11,d:24},
  rows:[],cache:{},scrResults:[],scrScanning:false,scrStopFlag:false,scrPage:1,
  scrSortCol:"qHitRate",scrSortAsc:false,
  apiCallTimestamps:[],
  dbReady:null,
  viewStartDoy:0,
  activeYearsSpan:99,
  activeChartCycle:"all"
};

let linkedFileHandle = null;

function openSeasonaxDB(){
  return new Promise((resolve, reject)=>{
    const req = indexedDB.open("SeasonaxDB_v2", 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if(!db.objectStoreNames.contains("symbols")) db.createObjectStore("symbols");
    };
    req.onsuccess = e => resolve(e.target.result);
    req.onerror = e => reject(e.target.error);
  });
}

async function saveSymbolToDB(sym, pack){
  try{
    const db = await openSeasonaxDB();
    const tx = db.transaction("symbols", "readwrite");
    tx.objectStore("symbols").put(packToSlim(pack), sym);
  }catch(e){}
}

async function saveAllToDB(){
  try{
    const db = await openSeasonaxDB();
    const tx = db.transaction("symbols", "readwrite");
    const store = tx.objectStore("symbols");
    Object.keys(st.cache).forEach(sym => store.put(packToSlim(st.cache[sym]), sym));
  }catch(e){}
}

async function storeFileHandleInDB(handle){
  try{
    const db = await openSeasonaxDB();
    const tx = db.transaction("symbols", "readwrite");
    tx.objectStore("symbols").put(handle, "__FILE_HANDLE__");
  }catch(e){}
}

async function writeLinkedDBFile(){
  if(!linkedFileHandle) return;
  try{
    let perm = await linkedFileHandle.queryPermission({ mode: "readwrite" });
    if(perm !== "granted"){
      perm = await linkedFileHandle.requestPermission({ mode: "readwrite" });
      if(perm !== "granted") return;
    }
    const slimAll = {};
    Object.keys(st.cache).forEach(sym => { slimAll[sym] = packToSlim(st.cache[sym]); });
    const writable = await linkedFileHandle.createWritable();
    await writable.write("var SP500_PRELOADED_DB = " + JSON.stringify(slimAll) + ";");
    await writable.close();
  }catch(e){}
}

async function linkDiskDBFile(){
  try{
    if(!window.showOpenFilePicker){
      alert("Browserul nu suportă scrierea directă pe disc. Folosește Chrome sau Edge pe desktop.");
      return;
    }
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: "Seasonax DB JS", accept: { "application/javascript": [".js"] } }]
    });
    linkedFileHandle = handle;
    await storeFileHandleInDB(handle);
    await writeLinkedDBFile();
    const btn = document.getElementById("btnAutoFile");
    if(btn){ btn.textContent = "✅ Auto-Save: " + handle.name; btn.style.background = "#dcfce7"; }
    alert("Conectat! Toate companiile se salvează automat direct în " + handle.name);
  }catch(e){}
}

st.dbReady = Promise.resolve();

(async ()=>{
  try{
    indexedDB.deleteDatabase("SeasonaxDB_v1");
    const db = await openSeasonaxDB();
    const tx = db.transaction("symbols", "readonly");
    const store = tx.objectStore("symbols");
    const req = store.openCursor();
    req.onsuccess = e => {
      const cursor = e.target.result;
      if(cursor){
        if(cursor.key === "__FILE_HANDLE__"){
          linkedFileHandle = cursor.value;
          const btn = document.getElementById("btnAutoFile");
          if(btn){ btn.textContent = "✅ Auto-Save: " + linkedFileHandle.name; btn.style.background = "#dcfce7"; }
        } else if(!st.cache[cursor.key]){
          st.cache[cursor.key] = slimToPack(cursor.value);
        }
        cursor.continue();
      }
    };
  }catch(e){}
})();

function saveCacheLocal(){
  saveAllToDB();
  writeLinkedDBFile();
}

function switchView(v){
  const chartEl = document.getElementById("chartView");
  const scrEl   = document.getElementById("screenerView");
  const portEl  = document.getElementById("portfolioView");

  if(chartEl) chartEl.style.display = v === "chart" ? "block" : "none";
  if(scrEl)   scrEl.style.display   = v === "screener" ? "block" : "none";
  if(portEl)  portEl.style.display  = v === "portfolio" ? "block" : "none";

  const tabChart = document.getElementById("tabChart");
  const tabScr   = document.getElementById("tabScreener");
  const tabPort  = document.getElementById("tabPortfolio");

  if(tabChart) tabChart.className = "nav-tab" + (v === "chart" ? " active" : "");
  if(tabScr)   tabScr.className   = "nav-tab" + (v === "screener" ? " active" : "");
  if(tabPort)  tabPort.className  = "nav-tab" + (v === "portfolio" ? " active" : "");

  try{ localStorage.setItem("seasonax_last_view_v1", v); }catch(e){}

  if(v === "portfolio"){
    try{ window.history.replaceState({ view: "portfolio" }, "", window.location.pathname + "?view=portfolio"); }catch(e){}
    if(typeof renderPortfolioView === "function") renderPortfolioView();
    if(typeof updatePortfolioTabBadge === "function") updatePortfolioTabBadge();
  }

  if(v === "screener"){
    try{ window.history.replaceState({ view: "screener" }, "", window.location.pathname + "?view=screener"); }catch(e){}
    if(st.scrResults && st.scrResults.length > 0){
      if(typeof renderScreenerTable === "function") renderScreenerTable();
    } else {
      let restored = false;
      try{
        const saved = JSON.parse(localStorage.getItem("seasonax_last_scr_results_v1") || "null");
        if(Array.isArray(saved) && saved.length > 0){
          st.scrResults = saved;
          if(typeof renderScreenerTable === "function") renderScreenerTable();
          restored = true;
        }
      }catch(e){}
      if(!restored && typeof runScreener === "function"){
        runScreener(false);
      }
    }
  }

  const urlSym = new URLSearchParams(window.location.search).get("sym");
  if(v === "chart" && !urlSym && (!st.availYrs || !st.availYrs.length)){
    const scrCyc = document.getElementById("scrCycle")?.value || "all";
    const scrYrs = parseInt(document.getElementById("scrYears")?.value || "99", 10);
    const scrDir = document.querySelector("input[name='scrDir']:checked")?.value || "long";
    const firstSym = st.cache["SPY"] ? "SPY" : (Object.keys(st.cache)[0] || "AAPL");
    loadLive(firstSym, undefined, undefined, scrDir, scrYrs, scrCyc);
  }
}

function getSelectedDataSource(){
  const el = document.getElementById("scrDataSrc");
  return el ? el.value : "auto";
}

function parseYahooJson(rawTxt){
  const json = JSON.parse(rawTxt);
  const res = json?.chart?.result?.[0];
  const closeArr = res?.indicators?.adjclose?.[0]?.adjclose || res?.indicators?.quote?.[0]?.close;
  if(!res || !res.timestamp || !closeArr) return null;
  const tsArr = res.timestamp;
  const byYr = {};
  for(let i=0; i<tsArr.length; i++){
    const close = closeArr[i];
    if(close == null || isNaN(close)) continue;
    const d = new Date(tsArr[i] * 1000);
    const yr = d.getUTCFullYear(), mo = d.getUTCMonth() + 1, dy = d.getUTCDate();
    if(yr < 1870) continue;
    const doy = dateToDoy(yr,mo,dy), label = String(dy).padStart(2,"0")+" "+mNames[mo-1]+" "+yr;
    if(!byYr[yr]) byYr[yr] = [];
    const rounded = close < 10 ? Math.round(close * 10000) / 10000 : Math.round(close * 100) / 100;
    byYr[yr].push({doy, dt:label, c:rounded});
  }
  if(Object.keys(byYr).length < 2) return null;
  return {byYr, meta:{exchange:"Global", currency:"USD"}, ts:Date.now()};
}

async function fetchWithTimeout(url, ms=6500){
  const ctrl = new AbortController();
  const id = setTimeout(()=>ctrl.abort(), ms);
  try{
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(id);
    if(!res.ok) throw new Error("HTTP " + res.status);
    return await res.text();
  }catch(e){
    clearTimeout(id);
    throw e;
  }
}

async function fetchFromFreeWeb(sym){
  const ySym = toYahooTicker(sym);
  const p1 = Math.floor(new Date("1985-01-01T00:00:00Z").getTime() / 1000);
  const p2 = Math.floor(Date.now() / 1000);
  const host1 = ["query1", "finance", "yahoo", "com"].join(".");
  const host2 = ["query2", "finance", "yahoo", "com"].join(".");
  const yahooUrl1 = "https://" + host1 + "/v8/finance/chart/" + encodeURIComponent(ySym) + "?period1=" + p1 + "&period2=" + p2 + "&interval=1d";
  const yahooUrl2 = "https://" + host2 + "/v8/finance/chart/" + encodeURIComponent(ySym) + "?period1=" + p1 + "&period2=" + p2 + "&interval=1d";

  const pAll  = "https://" + ["api", "allorigins", "win"].join(".") + "/raw?url=";
  const pCode = "https://" + ["api", "codetabs", "com"].join(".") + "/v1/proxy?quest=";
  const pCors = "https://" + ["corsproxy", "io"].join(".") + "/?";

  try{
    return await Promise.any([
      fetchWithTimeout(pAll  + encodeURIComponent(yahooUrl1), 6500).then(t=>{ const p=parseYahooJson(t); if(!p) throw 0; return p; }),
      fetchWithTimeout(pCode + encodeURIComponent(yahooUrl2), 6500).then(t=>{ const p=parseYahooJson(t); if(!p) throw 0; return p; }),
      fetchWithTimeout(pCors + encodeURIComponent(yahooUrl1), 6500).then(t=>{ const p=parseYahooJson(t); if(!p) throw 0; return p; })
    ]);
  }catch(e){
    return null;
  }
}

window._deepDbPromise = null;
function ensureDeepHistoryDbLoaded(){
  if(typeof DEEP_HISTORY_DB !== "undefined") return Promise.resolve(true);
  if(window._deepDbPromise) return window._deepDbPromise;
  window._deepDbPromise = new Promise(resolve => {
    const s = document.createElement("script");
    s.src = "deep_history_db.js?d=" + new Date().toISOString().slice(0, 10);
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
  return window._deepDbPromise;
}

function tryHydrateDirectFromGlobals(sym){
  const dbs = [
    (typeof DEEP_HISTORY_DB !== "undefined" && DEEP_HISTORY_SYMS.has(sym)) ? DEEP_HISTORY_DB : null,
    (typeof SP500_PRELOADED_DB !== "undefined") ? SP500_PRELOADED_DB : null,
    (typeof EU600_PRELOADED_DB !== "undefined") ? EU600_PRELOADED_DB : null,
    (typeof INTL_PRELOADED_DB  !== "undefined") ? INTL_PRELOADED_DB  : null
  ];
  for(const db of dbs){
    if(db && db[sym] && db[sym].y){
      st.cache[sym] = slimToPack(db[sym]);
      return true;
    }
  }
  return false;
}

async function fetchSymbolSeries(sym, forceRefresh=false){
  if(DEEP_HISTORY_SYMS.has(sym)){
    await ensureDeepHistoryDbLoaded();
    if(typeof DEEP_HISTORY_DB !== "undefined" && DEEP_HISTORY_DB[sym] && DEEP_HISTORY_DB[sym].y){
      st.cache[sym] = slimToPack(DEEP_HISTORY_DB[sym]);
      return normalizeCacheEntryToByYr(st.cache[sym]);
    }
  }

  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
  tryHydrateDirectFromGlobals(sym);
  if(!forceRefresh && hasAnyCache(sym)) return normalizeCacheEntryToByYr(st.cache[sym]);

  if(typeof ensureSp500DbLoaded === "function") await ensureSp500DbLoaded();
  if(typeof ensureEu600DbFast === "function") await ensureEu600DbFast();
  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
  tryHydrateDirectFromGlobals(sym);
  if(!forceRefresh && hasAnyCache(sym)) return normalizeCacheEntryToByYr(st.cache[sym]);

  if(typeof ensureIntlDbFast === "function"){
    await ensureIntlDbFast();
  } else if(typeof window.ensureIntlDbLoaded === "function"){
    await window.ensureIntlDbLoaded();
  }
  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
  tryHydrateDirectFromGlobals(sym);
  if(!forceRefresh && hasAnyCache(sym)) return normalizeCacheEntryToByYr(st.cache[sym]);

  const proxySym = POPULAR_DB_PROXY_MAP[sym];
  if(proxySym){
    if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(proxySym);
    tryHydrateDirectFromGlobals(proxySym);
    if(hasAnyCache(proxySym)){
      const proxyPack = normalizeCacheEntryToByYr(st.cache[proxySym]);
      st.cache[sym] = proxyPack;
      return proxyPack;
    }
  }

  const pack = await fetchFromFreeWeb(sym);
  if(pack){
    st.cache[sym] = pack;
    await saveSymbolToDB(sym, pack);
    await writeLinkedDBFile();
    return pack;
  }

  if(hasAnyCache(sym)) return normalizeCacheEntryToByYr(st.cache[sym]);
  throw new Error("Simbolul " + sym + " nu a putut fi încărcat.");
}

async function loadLive(sym, customSDoy, customEDoy, customDir, customYrsCount, customCycle){
  const badge = document.getElementById("statusBadge");
  st.sym = sym;

  st.viewStartDoy = 0;
  st.chartOffset = 0;

  const hasCustomWindow = (customSDoy !== undefined && customEDoy !== undefined);
  if(hasCustomWindow){
    st.sDoy = customSDoy;
    st.eDoy = customEDoy;
    st.noSelection = false;
  } else {
    st.noSelection = true;
    const todayDoy = getTodayDoy();
    st.sDoy = todayDoy;
    st.eDoy = (todayDoy + 30) % 365;
  }

  if(customDir !== undefined){ st.dir = customDir; updB(); }

  const activeCycle = customCycle !== undefined ? customCycle : (document.getElementById("scrCycle")?.value || "all");
  const defaultYrsForSym = DEEP_HISTORY_SYMS.has(sym) ? 99 : parseInt(document.getElementById("scrYears")?.value || "99", 10);
  const activeYrsCnt = customYrsCount !== undefined ? customYrsCount : defaultYrsForSym;

  st.chartExamYears = activeYrsCnt;
  const examSel = document.getElementById("chartExamYears");
  if(examSel){
    const targetVal = String(activeYrsCnt);
    if(!Array.from(examSel.options).some(o => o.value === targetVal) && activeYrsCnt < 90){
      const opt = document.createElement("option");
      opt.value = targetVal;
      opt.textContent = activeYrsCnt + " years";
      examSel.insertBefore(opt, examSel.firstChild);
    }
    examSel.value = targetVal;
  }

  badge.style.background = "#fef3c7";
  badge.style.color = "#92400e";
  badge.textContent = "⚡ Se încarcă " + sym + "...";

  try{
    const pack = await fetchSymbolSeries(sym);
    if(st.sym !== sym) return;

    const validYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y] && pack.byYr[y].length > 0).sort((a, b) => a - b);
    st.exch = (pack.meta.exchange || "Global") + " • " + (pack.meta.currency || "USD");
    st.byYear = pack.byYr;
    st.availYrs = validYrs;
    st.activeYearsSpan = activeYrsCnt;
    st.activeChartCycle = activeCycle;

    let sliceYrs = [...validYrs];
    if(activeYrsCnt && activeYrsCnt < 90 && validYrs.length > 0){
      const maxYr = validYrs[validYrs.length - 1];
      const minYr = maxYr - activeYrsCnt + 1;
      sliceYrs = validYrs.filter(y => y >= minYr);
    }
    if(activeCycle && activeCycle !== "all"){
      sliceYrs = sliceYrs.filter(y => matchesElectionCycle(y, activeCycle));
    }

    st.selectedYrs = new Set(sliceYrs);
    st.drStart = { y: sliceYrs[0] || validYrs[0], m: 0, d: 1 };
    st.drEnd   = { y: sliceYrs[sliceYrs.length - 1] || validYrs[validYrs.length - 1], m: 11, d: 31 };

    document.getElementById("bY").textContent = sliceYrs.length + " years" + (activeCycle && activeCycle !== "all" ? " (" + activeCycle + ")" : "") + " ▾";
    document.getElementById("availCntLbl").textContent = validYrs.length + " (" + validYrs[0] + "–" + validYrs[validYrs.length - 1] + ")";

    initCalControls();
    renderYearCheckboxes();

    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = "● DB Online: " + sym + " (" + sliceYrs.length + " ani selectați)";
    if(typeof calc === "function") calc();
  }catch(err){
    if(st.sym !== sym) return;
    badge.style.background = "#fef3c7";
    badge.style.color = "#92400e";
    badge.textContent = "⚠️ " + err.message;
  }
}
