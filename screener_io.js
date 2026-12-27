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

function toYahooTicker(sym){
  if(YAHOO_ALIAS_MAP[sym]) return YAHOO_ALIAS_MAP[sym];
  if(sym.endsWith("/USD")) return sym.replace("/USD", "-USD");
  if(sym.indexOf("/") !== -1) return sym.split("/").join("") + "=X";
  const intlSuffixes = [".DE",".PA",".SW",".L",".AS",".MI",".MC",".ST",".CO",".OL",".HE",".BR",".VI",".LS",".IR",".WA",".PR",".BD",".AT",".TO",".AX",".HK",".T",".KS",".TW",".NS",".SA",".MX",".JK",".SI",".BK",".JO",".NYB"];
  if(sym.indexOf(".") !== -1 && !intlSuffixes.some(suf => sym.endsWith(suf))) return sym.replace(".", "-");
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

function fmtPct(v){return (v>=0?"+":"")+v.toFixed(2)+"%";}

function matchesElectionCycle(yr, cycle){
  if(!cycle || cycle==="all") return true;
  if(cycle==="elec") return yr % 4 === 0;
  if(cycle==="post") return yr % 4 === 1;
  if(cycle==="mid")  return yr % 4 === 2;
  if(cycle==="pre")  return yr % 4 === 3;
  return true;
}

function hasAnyCache(sym){
  const item = st.cache[sym];
  return !!(item && item.byYr && Object.keys(item.byYr).length);
}

function isCacheFresh(sym){
  return hasAnyCache(sym);
}

function packToSlim(pack){
  const slimY={};
  Object.keys(pack.byYr).forEach(y=>{slimY[y]=pack.byYr[y].map(pt=>pt.doy+":"+pt.c).join("|");});
  return {y:slimY,m:pack.meta||{},ts:pack.ts||0};
}

function slimToPack(slim){
  if(slim.byYr) return slim;
  const byYr={};
  Object.keys(slim.y).forEach(yr=>{
    byYr[yr]=slim.y[yr].split("|").map(tok=>{
      const p=tok.split(":"),doy=parseInt(p[0],10);
      return {doy,dt:doyToStr(doy)+" "+yr,c:parseFloat(p[1])};
    });
  });
  return {byYr,meta:slim.m||{},ts:slim.ts||0};
}

let st={
  sym:"AAPL",exch:"NYSE/NASDAQ",
  sDoy:0,eDoy:364,noSelection:true,chartOffset:0,dir:"long",drag:false,anc:0,
  byYear:{},availYrs:[],selectedYrs:new Set(),
  drStart:{y:2017,m:0,d:1},drEnd:{y:2026,m:11,d:24},
  rows:[],cache:{},scrResults:[],scrScanning:false,scrStopFlag:false,scrPage:1,
  scrSortCol:"combHit",scrSortAsc:false,
  apiCallTimestamps:[],
  dbReady:null,
  viewStartDoy:0,
  activeYearsSpan:99,
  activeChartCycle:"all",
  chartExamYears:99
};

let linkedFileHandle = null;

function openSeasonaxDB(){
  return new Promise((resolve, reject)=>{
    const req = indexedDB.open("SeasonaxDB_v1", 1);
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

function getScreenerSyncParams(){
  let saved = {};
  try{ saved = JSON.parse(localStorage.getItem("seasonax_scr_sticky_filters_v1") || "{}") || {}; }catch(e){}
  const yrs = parseInt(document.getElementById("scrYears")?.value || saved.years || st.chartExamYears || "40", 10);
  const cyc = document.getElementById("scrCycle")?.value || saved.cycle || st.activeChartCycle || "all";
  return { yrs, cyc };
}

function switchView(v){
  const cv = document.getElementById("chartView");
  const sv = document.getElementById("screenerView");
  const pv = document.getElementById("portfolioView");
  if(cv) cv.style.display = v === "chart" ? "block" : "none";
  if(sv) sv.style.display = v === "screener" ? "block" : "none";
  if(pv) pv.style.display = v === "portfolio" ? "block" : "none";

  const tc = document.getElementById("tabChart");
  const ts = document.getElementById("tabScreener");
  const tp = document.getElementById("tabPortfolio");
  if(tc) tc.className = "nav-tab" + (v === "chart" ? " active" : "");
  if(ts) ts.className = "nav-tab" + (v === "screener" ? " active" : "");
  if(tp) tp.className = "nav-tab" + (v === "portfolio" ? " active" : "");

  try{ localStorage.setItem("seasonax_last_view_v1", v); }catch(e){}
  if(typeof updatePortfolioTabBadge === "function") updatePortfolioTabBadge();

  if(v === "portfolio"){
    try{ window.history.replaceState({}, "", window.location.pathname + "?view=portfolio"); }catch(e){}
    if(typeof renderPortfolioView === "function") renderPortfolioView();
    if(typeof pullPortfolioFromGithub === "function") pullPortfolioFromGithub(true);
    return;
  }

  if(v === "screener"){
    try{ window.history.replaceState({}, "", window.location.pathname + "?view=screener"); }catch(e){}
    if((!st.scrResults || !st.scrResults.length) && typeof runScreener === "function"){
      runScreener(false);
    }
    return;
  }

  if(v === "chart"){
    try{
      if(!new URLSearchParams(window.location.search).get("sym")){
        window.history.replaceState({}, "", window.location.pathname + "?view=chart");
      }
    }catch(e){}
    if(!st.availYrs || !st.availYrs.length){
      const { yrs, cyc } = getScreenerSyncParams();
      const firstSym = st.cache["SPY"] ? "SPY" : (Object.keys(st.cache)[0] || "AAPL");
      loadLive(firstSym, undefined, undefined, "long", yrs, cyc);
    }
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
    if(yr < 1970) continue;
    const doy = dateToDoy(yr,mo,dy), label = String(dy).padStart(2,"0")+" "+mNames[mo-1]+" "+yr;
    if(!byYr[yr]) byYr[yr] = [];
    const rounded = close < 10 ? Math.round(close * 10000) / 10000 : Math.round(close * 100) / 100;
    byYr[yr].push({doy, dt:label, c:rounded});
  }
  if(Object.keys(byYr).length < 2) return null;
  return {byYr, meta:{exchange:"Global", currency:"USD"}, ts:Date.now()};
}

async function fetchWithTimeout(url, ms=5500){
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
  const p1 = Math.floor(new Date("1970-01-01T00:00:00Z").getTime() / 1000);
  const p2 = Math.floor(Date.now() / 1000);
  const host = ["query1", "finance", "yahoo", "com"].join(".");
  const yahooUrl = "https://" + host + "/v8/finance/chart/" + encodeURIComponent(ySym) + "?period1=" + p1 + "&period2=" + p2 + "&interval=1d";
  const pCors = "https://" + ["corsproxy", "io"].join(".") + "/?";
  const pAll  = "https://" + ["api", "allorigins", "win"].join(".") + "/raw?url=";

  try{
    return await Promise.any([
      fetchWithTimeout(pCors + encodeURIComponent(yahooUrl), 5500).then(t=>{ const p=parseYahooJson(t); if(!p) throw 0; return p; }),
      fetchWithTimeout(pAll  + encodeURIComponent(yahooUrl), 5500).then(t=>{ const p=parseYahooJson(t); if(!p) throw 0; return p; })
    ]);
  }catch(e){
    return null;
  }
}

async function fetchSymbolSeries(sym, forceRefresh=false){
  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
  if(!forceRefresh && hasAnyCache(sym)) return st.cache[sym];

  if(typeof window.ensureIntlDbLoaded === "function"){
    await window.ensureIntlDbLoaded();
    if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
    if(!forceRefresh && hasAnyCache(sym)) return st.cache[sym];
  }

  const pack = await fetchFromFreeWeb(sym);
  if(!pack){
    if(hasAnyCache(sym)) return st.cache[sym];
    throw new Error("Simbolul " + sym + " nu a putut fi încărcat.");
  }

  st.cache[sym] = pack;
  await saveSymbolToDB(sym, pack);
  await writeLinkedDBFile();
  return pack;
}

async function loadLive(sym, customSDoy, customEDoy, customDir, customYrsCount, customCycle){
  const badge = document.getElementById("statusBadge");
  st.sym = sym;
  st.scrYrOffset = 0;
  st.viewStartDoy = 0;

  if(customSDoy !== undefined && customEDoy !== undefined){
    st.sDoy = customSDoy;
    st.eDoy = customEDoy;
    st.noSelection = false;
  } else {
    st.sDoy = 0;
    st.eDoy = 364;
    st.noSelection = true;
  }

  if(customDir !== undefined){
    st.dir = customDir;
    if(typeof updB === "function") updB();
  } else if(customSDoy === undefined){
    st.dir = "long";
    if(typeof updB === "function") updB();
  }

  const syncDef = getScreenerSyncParams();
  const activeCycle = customCycle !== undefined ? customCycle : syncDef.cyc;
  const activeYrsCnt = customYrsCount !== undefined ? customYrsCount : syncDef.yrs;

  st.chartExamYears = activeYrsCnt;
  st.activeChartCycle = activeCycle;
  const chartExamSel = document.getElementById("chartExamYears");
  if(chartExamSel) chartExamSel.value = String(activeYrsCnt);

  if(badge){
    badge.style.background = "#fef3c7";
    badge.style.color = "#92400e";
    badge.textContent = "⚡ Se încarcă " + sym + "...";
  }

  try{
    const pack = await fetchSymbolSeries(sym);
    const validYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y].length >= 140).sort((a, b) => a - b);
    st.exch = (pack.meta.exchange || "Global") + " • " + (pack.meta.currency || "USD");
    st.byYear = pack.byYr;
    st.availYrs = validYrs;

    let sliceYrs = activeYrsCnt >= 99 ? [...validYrs] : validYrs.slice(-activeYrsCnt);
    st.activeYearsSpan = sliceYrs.length;

    if(activeCycle && activeCycle !== "all"){
      sliceYrs = sliceYrs.filter(y => matchesElectionCycle(y, activeCycle));
    }

    st.selectedYrs = new Set(sliceYrs);
    st.drStart = { y: sliceYrs[0] || validYrs[0], m: 0, d: 1 };
    st.drEnd   = { y: sliceYrs[sliceYrs.length - 1] || validYrs[validYrs.length - 1], m: 11, d: 31 };

    const bYEl = document.getElementById("bY");
    if(bYEl) bYEl.textContent = sliceYrs.length + " years" + (activeCycle && activeCycle !== "all" ? " (" + activeCycle + ")" : "") + " ▾";
    const avEl = document.getElementById("availCntLbl");
    if(avEl) avEl.textContent = validYrs.length + " (" + validYrs[0] + "–" + validYrs[validYrs.length - 1] + ")";

    if(typeof initCalControls === "function") initCalControls();
    if(typeof renderYearCheckboxes === "function") renderYearCheckboxes();

    if(badge){
      badge.style.background = "#dcfce7";
      badge.style.color = "#166534";
      badge.textContent = "● DB Online: " + sym + " (" + sliceYrs.length + " ani selectați)";
    }
    if(typeof calc === "function") calc();
  }catch(err){
    if(badge){
      badge.style.background = "#fef3c7";
      badge.style.color = "#92400e";
      badge.textContent = "⚠️ " + err.message;
    }
  }
}

var PRIORITY_SYMS = ["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","BRK.B","LLY","AVGO","JPM","V","UNH","XOM","MA","COST","HD","PG","JNJ","WMT","NFLX","BAC","CRM","ORCL","CVX","AMD","KO","PEP","MRK","TMO","ADBE","ACN","MCD","DIS","ABT","CSCO","WFC","INTC","QCOM","IBM","CAT","GE","VZ","AMGN","TXN","PM","NEE","UNP","RTX","SPGI","HON","LOW","INTU","COP","BKNG","AXP","SYK","BLK","T","ELV","PFE","DE","LMT","BA","GS","MDT","ADI","C","TJX","VRTX","GILD","MMC","CB","SBUX","ADP","AMT","CI","BMY","REGN","MO","SO","ZTS","BSX","DUK","BDX","SLB","CME","EOG","ITW","CL","NOC","MU","PYPL","AON","SNPS","CDNS","SHW","ICE","CSX","MCK"];

function getIntlList(){
  return (typeof FTSE_INTL_LEADERS !== "undefined" && Array.isArray(FTSE_INTL_LEADERS))
    ? FTSE_INTL_LEADERS.filter(x => x && typeof x === "object" && x.s)
    : [];
}

function getEu600List(){
  return (typeof STOXX_EU600_ALL !== "undefined" && Array.isArray(STOXX_EU600_ALL))
    ? STOXX_EU600_ALL.filter(x => x && typeof x === "object" && x.s)
    : [];
}

function getSp500CleanList(){
  const base = (typeof SP500_ALL !== "undefined" && Array.isArray(SP500_ALL))
    ? SP500_ALL.filter(x => x && typeof x === "object" && x.s)
    : [];
  const intlAll = getIntlList();
  const seen = new Set();
  const merged = [];
  base.forEach(x => {
    if(!seen.has(x.s)){
      seen.add(x.s);
      merged.push(x);
    }
  });
  intlAll.forEach(x => {
    const isUs = (x.sec && x.sec.startsWith("US")) || (x.s.indexOf(".") === -1 && x.s.indexOf("/") === -1);
    if(isUs && !seen.has(x.s) && merged.length < 505){
      seen.add(x.s);
      merged.push(x);
    }
  });
  return merged;
}

function parseRawDbEntry(sym, entry){
  if(!entry || !entry.y) return null;
  const byYr = {};
  const yrKeys = Object.keys(entry.y);
  for(let k = 0; k < yrKeys.length; k++){
    const yrStr = yrKeys[k];
    const yr = Number(yrStr);
    const rawStr = String(entry.y[yrStr]);
    if(!rawStr) continue;
    const tokens = rawStr.split("|");
    const pts = [];
    for(let j = 0; j < tokens.length; j++){
      const sep = tokens[j].indexOf(":");
      if(sep === -1) continue;
      const d = Number(tokens[j].slice(0, sep));
      const c = Number(tokens[j].slice(sep + 1));
      if(c > 0 && !isNaN(d)) pts.push({ doy: d, dt: doyToStr(d) + " " + yr, c });
    }
    if(pts.length) byYr[yr] = pts;
  }
  const meta = Object.assign({ exchange: "Global", currency: "USD" }, entry.m || {});
  return {
    byYr,
    m: meta,
    meta,
    mc: Number(entry.mc) || 0,
    exch: meta.exchange || "Global",
    ts: entry.ts || Date.now()
  };
}

function syncGlobalDbPools(){
  if(typeof window.SP500_PRELOADED_DB === "undefined") window.SP500_PRELOADED_DB = {};
  if(typeof EU600_PRELOADED_DB !== "undefined") Object.assign(window.SP500_PRELOADED_DB, EU600_PRELOADED_DB);
  if(typeof INTL_PRELOADED_DB !== "undefined") Object.assign(window.SP500_PRELOADED_DB, INTL_PRELOADED_DB);
}

function hydrateSymbolOnDemand(sym){
  if(typeof st === "undefined" || !st.cache) return false;
  if(st.cache[sym] && st.cache[sym].byYr && Object.keys(st.cache[sym].byYr).length > 0){
    if(!st.cache[sym].m) st.cache[sym].m = { exchange: st.cache[sym].exch || "Global", currency: "USD" };
    return true;
  }

  const sources = [
    typeof SP500_PRELOADED_DB !== "undefined" ? SP500_PRELOADED_DB : null,
    typeof EU600_PRELOADED_DB !== "undefined" ? EU600_PRELOADED_DB : null,
    typeof INTL_PRELOADED_DB !== "undefined" ? INTL_PRELOADED_DB : null
  ];
  for(let i = 0; i < sources.length; i++){
    const db = sources[i];
    if(db && db[sym]){
      const parsed = parseRawDbEntry(sym, db[sym]);
      if(parsed){
        st.cache[sym] = parsed;
        return true;
      }
    }
  }
  return false;
}

function hydratePreloadedDatabases(){
  if(typeof st === "undefined" || !st.cache) return;
  syncGlobalDbPools();
  hydrateSymbolOnDemand("EUR/USD");
  hydrateSymbolOnDemand("SPY");
}

function populateGlobalSearchDatalist(){
  const dl = document.getElementById("globalSymList");
  if(!dl || dl.dataset.ready === "1") return;
  const seen = new Set();
  const opts = [];
  [...getSp500CleanList(), ...getEu600List(), ...getIntlList()].forEach(it => {
    if(it && it.s && !seen.has(it.s)){
      seen.add(it.s);
      opts.push(`<option value="${it.s}">${it.n || it.s} (${it.sec || ""})</option>`);
    }
  });
  dl.innerHTML = opts.join("");
  dl.dataset.ready = "1";
}
async function resolveAndLoadSearch(rawInput){
  const q = (rawInput || "").trim();
  if(!q) return;
  const up = q.toUpperCase();
  const allItems = [...getSp500CleanList(), ...getEu600List(), ...getIntlList()];

  let targetSym = up;
  const exact = allItems.find(x => x.s.toUpperCase() === up);
  if(exact){
    targetSym = exact.s;
  } else {
    const byName = allItems.find(x => x.n && x.n.toLowerCase().includes(q.toLowerCase()));
    if(byName) targetSym = byName.s;
  }

  const inp = document.getElementById("customSym");
  if(inp) inp.value = "";

  if(!hydrateSymbolOnDemand(targetSym) && typeof window.ensureIntlDbLoaded === "function"){
    await window.ensureIntlDbLoaded();
    hydrateSymbolOnDemand(targetSym);
  }
  switchView("chart");
  const { yrs, cyc } = getScreenerSyncParams();
  loadLive(targetSym, undefined, undefined, "long", yrs, cyc);
}

function getSymbolMarketCap(sym){
  if(st.cache && st.cache[sym] && st.cache[sym].mc > 0) return st.cache[sym].mc;
  if(typeof SP500_PRELOADED_DB !== "undefined" && SP500_PRELOADED_DB[sym] && SP500_PRELOADED_DB[sym].mc > 0) return Number(SP500_PRELOADED_DB[sym].mc);
  if(typeof EU600_PRELOADED_DB !== "undefined" && EU600_PRELOADED_DB[sym] && EU600_PRELOADED_DB[sym].mc > 0) return Number(EU600_PRELOADED_DB[sym].mc);
  if(typeof INTL_PRELOADED_DB !== "undefined" && INTL_PRELOADED_DB[sym] && INTL_PRELOADED_DB[sym].mc > 0) return Number(INTL_PRELOADED_DB[sym].mc);
  return 0;
}

function getLatestCloseFromPack(pack){
  if(!pack || !pack.byYr) return 0;
  if(typeof getLatestPriceForByYr === "function") return getLatestPriceForByYr(pack.byYr);
  const yrs = Object.keys(pack.byYr).map(Number).sort((a, b) => b - a);
  for(let i = 0; i < yrs.length; i++){
    const arr = pack.byYr[yrs[i]];
    if(arr && arr.length > 0) return arr[arr.length - 1].c || 0;
  }
  return 0;
}

function getUsdToEurRate(){
  hydrateSymbolOnDemand("EUR/USD");
  if(typeof getChartUsdToEurRate === "function") return getChartUsdToEurRate();
  const eurPack = st.cache && st.cache["EUR/USD"];
  const eurUsd = getLatestCloseFromPack(eurPack);
  if(eurUsd > 0.5 && eurUsd < 2.5) return 1 / eurUsd;
  return 0.92;
}

function getScreenerUniverse(){
  hydratePreloadedDatabases();
  const mkt = document.getElementById("scrMarket")?.value || "sp_eu";
  const allSp = getSp500CleanList();
  const intlAll = getIntlList();
  const euAll = getEu600List();

  let resultList = [];
  if(mkt === "cached"){
    const keys = Object.keys(st.cache || {}).filter(k => isCacheFresh(k));
    resultList = keys.map(s => {
      const f = allSp.find(x => x.s === s) || euAll.find(x => x.s === s) || intlAll.find(x => x.s === s);
      return f || { s, n: s, sec: "Cached" };
    });
  } else if(mkt === "eu600"){
    resultList = [...euAll];
  } else if(mkt === "sp_eu"){
    const merged = [];
    const seen = new Set();
    [...allSp, ...euAll].forEach(it => {
      if(it && it.s && !seen.has(it.s)){
        merged.push(it);
        seen.add(it.s);
      }
    });
    resultList = merged;
  } else if(mkt === "ftse_intl"){
    const seen = new Set();
    [...intlAll, ...euAll].forEach(x => {
      if(x && x.s && !seen.has(x.s) && (!x.sec || !x.sec.startsWith("US Large Cap"))){
        resultList.push(x);
        seen.add(x.s);
      }
    });
  } else if(mkt === "ftse_all"){
    const merged = [];
    const seen = new Set();
    [...allSp, ...intlAll, ...euAll].forEach(it => {
      if(it && it.s && !seen.has(it.s)){
        merged.push(it);
        seen.add(it.s);
      }
    });
    resultList = merged;
  } else {
    let list = [...allSp];
    if(mkt === "top50") list = list.filter(x => PRIORITY_SYMS.slice(0,50).includes(x.s));
    else if(mkt === "tech") list = list.filter(x => x.sec === "Information Technology" || x.sec === "tech");
    else if(mkt === "fin")  list = list.filter(x => x.sec === "Financials" || x.sec === "fin");
    else if(mkt === "hc")   list = list.filter(x => x.sec === "Health Care" || x.sec === "hc");
    else if(mkt === "cons") list = list.filter(x => (x.sec && x.sec.includes("Consumer")) || x.sec === "cons");
    else if(mkt === "ind")  list = list.filter(x => x.sec === "Industrials" || x.sec === "Energy" || x.sec === "ind");

    resultList = [...list];
    if(mkt === "all"){
      const usExtra = intlAll.filter(x => x.sec && x.sec.startsWith("US Large Cap"));
      const seen = new Set(resultList.map(x => x.s));
      usExtra.forEach(x => {
        if(!seen.has(x.s)){
          resultList.push(x);
          seen.add(x.s);
        }
      });
    }
  }

  return resultList.filter(x => x && x.s).sort((a, b) => {
    const mcA = getSymbolMarketCap(a.s);
    const mcB = getSymbolMarketCap(b.s);
    if(mcA !== mcB) return mcB - mcA;
    const pA = PRIORITY_SYMS.indexOf(a.s);
    const pB = PRIORITY_SYMS.indexOf(b.s);
    if(pA !== -1 && pB !== -1) return pA - pB;
    if(pA !== -1) return -1;
    if(pB !== -1) return 1;
    return 0;
  });
}

function toggleScreenerScan(){
  const btn = document.getElementById("btnRunScr");
  if(st.scrScanning){
    st.scrStopFlag = true;
    st.scrScanning = false;
    if(btn){ btn.textContent = "Scan Market"; btn.style.background = "#009bb0"; }
    const badge = document.getElementById("statusBadge");
    if(badge){ badge.style.background = "#fef3c7"; badge.style.color = "#92400e"; badge.textContent = "⏹ Scanare oprită."; }
  } else {
    runScreener(true);
  }
}

function getFastDayTables(pack){
  if(pack._fastDays) return pack._fastDays;
  const tables = {};
  const yrs = Object.keys(pack.byYr);
  for(let k = 0; k < yrs.length; k++){
    const yr = Number(yrs[k]);
    const arr = pack.byYr[yr];
    if(!arr || !arr.length) continue;
    const nextC = new Float64Array(365);
    const nextIdx = new Int16Array(365);
    let ptr = 0;
    for(let d = 0; d < 365; d++){
      while(ptr < arr.length && arr[ptr].doy < d) ptr++;
      if(ptr < arr.length){
        nextC[d] = arr[ptr].c;
        nextIdx[d] = ptr;
      } else {
        nextC[d] = arr[arr.length - 1].c;
        nextIdx[d] = arr.length - 1;
      }
    }
    tables[yr] = { arr, nextC, nextIdx, firstDoy: arr[0].doy, lastDoy: arr[arr.length - 1].doy };
  }
  pack._fastDays = tables;
  return tables;
}

function extractExactTrades(pack, yrsList, sDoy, eDoy, dir, yrOffset){
  const sign = dir === "long" ? 1 : -1;
  const off = yrOffset || 0;
  const trades = [];
  const fast = getFastDayTables(pack);

  for(let k = 0; k < yrsList.length; k++){
    const yr = yrsList[k] + off;
    const tCur = fast[yr];
    if(!tCur) continue;

    if(eDoy >= sDoy){
      if(sDoy > tCur.lastDoy) continue;
      const sIdx = tCur.nextIdx[sDoy];
      const sP = tCur.arr[sIdx].c;
      const eIdx = tCur.nextIdx[eDoy];
      if(eIdx <= sIdx) continue;
      const eP = tCur.arr[eIdx].c;
      const rawPct = ((eP - sP) / sP) * 100 * sign;
      let mxR = 0, mxD = 0;
      const arr = tCur.arr;
      for(let j = sIdx; j <= eIdx; j++){
        const mv = ((arr[j].c - sP) / sP) * 100 * sign;
        if(mv > mxR) mxR = mv;
        if(mv < mxD) mxD = mv;
      }
      trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
    } else {
      const tNext = fast[yr + 1];
      if(!tNext) continue;
      const eIdxNext = tNext.nextIdx[eDoy];
      const eP = tNext.arr[eIdxNext].c;

      if(sDoy > tCur.lastDoy){
        if(sDoy < 350) continue;
        const sP = tNext.arr[0].c;
        const rawPct = ((eP - sP) / sP) * 100 * sign;
        let mxR = 0, mxD = 0;
        const arr2 = tNext.arr;
        for(let j = 0; j <= eIdxNext; j++){
          const mv = ((arr2[j].c - sP) / sP) * 100 * sign;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
      } else {
        const sIdx = tCur.nextIdx[sDoy];
        const sP = tCur.arr[sIdx].c;
        const rawPct = ((eP - sP) / sP) * 100 * sign;
        let mxR = 0, mxD = 0;
        const arr1 = tCur.arr;
        for(let j = sIdx; j < arr1.length; j++){
          const mv = ((arr1[j].c - sP) / sP) * 100 * sign;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        const arr2 = tNext.arr;
        for(let j = 0; j <= eIdxNext; j++){
          const mv = ((arr2[j].c - sP) / sP) * 100 * sign;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
      }
    }
  }

  return trades;
}

function compute4YAlphaSliceScr(sliceTrades, recMode, volMode){
  const m = sliceTrades.length;
  if(m === 0) return { quantRet: 0, volFactor: 1.0 };

  const decayRate = m <= 8 ? 0.35 : 0.08;
  const absMoves = sliceTrades.map(t => Math.abs(t.pct)).filter(v => v > 0.01);
  const meanMove = absMoves.length ? absMoves.reduce((a, b) => a + b, 0) / absMoves.length : 1;

  let wSum = 0, wRealSum = 0, wVolSum = 0;
  for(let i = 0; i < m; i++){
    const age = m - 1 - i;
    const wRec = (recMode !== "off") ? Math.exp(-decayRate * age) : 1.0;
    const ratio = meanMove > 0 ? Math.abs(sliceTrades[i].pct) / meanMove : 1;
    const clampedRatio = Math.max(0.55, Math.min(1.65, ratio));
    const decayWeight = Math.exp(-0.18 * age);
    const vf = (volMode === "on") ? (1.0 + (clampedRatio - 1.0) * decayWeight) : 1.0;

    wSum += wRec;
    wRealSum += sliceTrades[i].pct * wRec;
    wVolSum += vf * wRec;
  }

  const weightedRealAvg = wSum > 0 ? (wRealSum / wSum) : 0;
  const volFactor = wSum > 0 ? (wVolSum / wSum) : 1.0;
  return { quantRet: weightedRealAvg * volFactor, volFactor };
}

function calcAlphaMetricsFromTrades(allTrades, recMode, volMode){
  const totalYrs = allTrades.length;
  if(!totalYrs) return { quantRet: 0, volFactor: 1, rOdds: 0, cyWins: 0, cyCnt: 0, sxHitRate: 0, qHitRate: 0, qHitHits: 0, combHits: 0, hitTotal: 0 };

  const { quantRet, volFactor } = compute4YAlphaSliceScr(allTrades, recMode, volMode);

  const decayRate = totalYrs <= 8 ? 0.35 : 0.08;
  let wSumTotal = 0, wPos = 0, winCnt = 0;
  for(let idx = 0; idx < totalYrs; idx++){
    const wRec = (recMode !== "off") ? Math.exp(-decayRate * (totalYrs - 1 - idx)) : 1.0;
    wSumTotal += wRec;
    if(allTrades[idx].pct > 0){ wPos += wRec; winCnt++; }
  }

  const rawProb = wSumTotal > 0 ? (wPos / wSumTotal) * 100 : 0;
  const rOdds = ((rawProb * totalYrs + 50 * 2) / (totalYrs + 2));

  let hitCountSx = 0, hitCount4y = 0, hitCountComb = 0, evalCount = 0;
  for(let idx = 1; idx < totalYrs; idx++){
    const priorTrades = allTrades.slice(0, idx);
    const cur = allTrades[idx];

    const pastSxAvgPct = priorTrades.reduce((a, b) => a + b.pct, 0) / priorTrades.length;
    const pastSxTargetLevel = pastSxAvgPct * 0.75;
    const hitSx = pastSxTargetLevel >= 0 ? (cur.rise >= pastSxTargetLevel || cur.pct >= pastSxTargetLevel) : (cur.pct >= pastSxTargetLevel);

    const { quantRet: pastQAvgPct } = compute4YAlphaSliceScr(priorTrades, recMode, volMode);
    const pastTargetLevel = pastQAvgPct * 0.75;
    const hit4y = pastTargetLevel >= 0 ? (cur.rise >= pastTargetLevel || cur.pct >= pastTargetLevel) : (cur.pct >= pastTargetLevel);

    const pastCombAvgPct = (pastSxAvgPct + pastQAvgPct) / 2;
    const pastCombTargetLevel = pastCombAvgPct * 0.75;
    const hitComb = pastCombTargetLevel >= 0 ? (cur.rise >= pastCombTargetLevel || cur.pct >= pastCombTargetLevel) : (cur.pct >= pastCombTargetLevel);

    evalCount++;
    if(hitSx) hitCountSx++;
    if(hit4y) hitCount4y++;
    if(hitComb) hitCountComb++;
  }

  const sxHitRate = evalCount > 0 ? (hitCountSx / evalCount) * 100 : 0;
  const qHitRate = evalCount > 0 ? (hitCount4y / evalCount) * 100 : 0;
  return {
    quantRet,
    volFactor,
    rOdds,
    cyWins: winCnt,
    cyCnt: totalYrs,
    sxHitRate,
    qHitRate,
    qHitHits: hitCount4y,
    combHits: hitCountComb,
    hitTotal: evalCount
  };
}

function evaluateSymbol(item, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir, refDateStr){
  if(!pack || !pack.byYr) return null;
  const validYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y].length >= 140).sort((a,b)=>a-b);
  let sliceYrs = validYrs.slice(-yrsCount);
  if(cycle && cycle !== "all") sliceYrs = sliceYrs.filter(y => matchesElectionCycle(y, cycle));
  if(sliceYrs.length < 2) return null;

  const fast = getFastDayTables(pack);
  const sign = dir === "long" ? 1 : -1;

  let best = null;
  for(let shift = -3; shift <= 3; shift++){
    const sDoy = (baseSDoy + shift + 365) % 365;
    const yrOffset = 0;

    for(let dur = minD; dur <= maxD; dur++){
      const eDoy = (sDoy + dur) % 365;
      let sum = 0, wins = 0, cnt = 0;

      for(let k = 0; k < sliceYrs.length; k++){
        const yr = sliceYrs[k] + yrOffset;
        const tCur = fast[yr];
        if(!tCur) continue;
        let sP = 0, eP = 0;

        if(eDoy >= sDoy){
          if(sDoy > tCur.lastDoy) continue;
          if(tCur.nextIdx[eDoy] <= tCur.nextIdx[sDoy]) continue;
          sP = tCur.nextC[sDoy];
          eP = tCur.nextC[eDoy];
        } else {
          const tNext = fast[yr + 1];
          if(!tNext) continue;
          eP = tNext.nextC[eDoy];
          if(sDoy > tCur.lastDoy){
            if(sDoy < 350) continue;
            sP = tNext.arr[0].c;
          } else {
            sP = tCur.nextC[sDoy];
          }
        }

        const pct = ((eP - sP) / sP) * 100 * sign;
        sum += pct;
        if(pct > 0) wins++;
        cnt++;
      }

      if(cnt < 2) continue;
      const avgRet = sum / cnt;
      const winPct = (wins / cnt) * 100;
      const score = avgRet * Math.pow(winPct / 100, 1.5);
      if(!best || score > best.score){
        best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, yrOffset };
      }
    }
  }
  if(!best) return null;

  const bestTrades = extractExactTrades(pack, sliceYrs, best.sDoy, best.eDoy, dir, best.yrOffset);
  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";
  const alpha = calcAlphaMetricsFromTrades(bestTrades, recMode, volMode);

  let worstDropPct = 0;
  let sumDropPct = 0;
  for(let i = 0; i < bestTrades.length; i++){
    const dAbs = Math.abs(Math.min(0, bestTrades[i].drop || 0));
    if(dAbs > worstDropPct) worstDropPct = dAbs;
    sumDropPct += dAbs;
  }
  const avgDropPct = bestTrades.length > 0 ? (sumDropPct / bestTrades.length) : 0;

  const wLen = ((best.eDoy - best.sDoy + 365) % 365) + 1;
  const annRet = (Math.pow(Math.max(0.01, 1 + best.avgRet / 100), 365 / Math.max(1, wLen)) - 1) * 100;
  const avgTarget = (best.avgRet + alpha.quantRet) / 2;

  const lastPriceUsd = getLatestCloseFromPack(pack);
  hydrateSymbolOnDemand("EUR/USD");
  const tp = (typeof computeUnifiedTargetPrices === "function")
    ? computeUnifiedTargetPrices(lastPriceUsd, avgTarget, dir)
    : (() => {
        const rate = getUsdToEurRate();
        const mult = dir === "long" ? (1 + avgTarget / 100) : (1 - avgTarget / 100);
        const targetUsd = lastPriceUsd > 0 ? Math.max(0, lastPriceUsd * mult) : 0;
        return { curUsd: lastPriceUsd, curEur: lastPriceUsd * rate, targetUsd, targetEur: targetUsd * rate };
      })();

  const marketCapB = getSymbolMarketCap(item.s);

  return {
    sym: item.s,
    name: item.n || item.s,
    sec: item.sec || "",
    marketCapB,
    sDoy: best.sDoy,
    eDoy: best.eDoy,
    sStr: doyToStr(best.sDoy),
    eStr: doyToStr(best.eDoy),
    days: best.dur,
    months: best.dur / 30.4375,
    avgRet: best.avgRet,
    annRet,
    winPct: best.winPct,
    wins: best.wins,
    cnt: best.cnt,
    dir,
    yrsCount,
    cycle,
    yrOffset: best.yrOffset || 0,
    refDate: refDateStr || "",
    quantRet: alpha.quantRet,
    avgTarget,
    worstDropPct,
    avgDropPct,
    targetPriceUsd: tp.targetUsd,
    targetPriceEur: tp.targetEur,
    lastPriceUsd: tp.curUsd,
    lastPriceEur: tp.curEur,
    volFactor: alpha.volFactor,
    rOdds: alpha.rOdds,
    sxHitRate: alpha.sxHitRate,
    qHitRate: alpha.qHitRate,
    qHitHits: alpha.qHitHits,
    combHits: alpha.combHits,
    qHitTotal: alpha.hitTotal,
    cyWins: alpha.cyWins,
    cyCnt: alpha.cyCnt
  };
}

function yieldFrame(){
  return new Promise(resolve => setTimeout(resolve, 0));
}

async function runScreener(fetchMissing){
  if(!fetchMissing && st.scrScanning){
    st.scrStopFlag = true;
    st.scrScanning = false;
  }
  if(st.scrScanning) return;

  const sdEl = document.getElementById("scrStartDate");
  const daysEl = document.getElementById("scrDays");
  const yrsEl = document.getElementById("scrYears");
  const cycEl = document.getElementById("scrCycle");
  if(!sdEl || !daysEl || !yrsEl || !cycEl) return;

  syncGlobalDbPools();
  const mkt = document.getElementById("scrMarket")?.value || "sp_eu";
  if((mkt === "sp_eu" || mkt === "sp500" || mkt === "ftse_all" || mkt === "ftse_intl" || mkt === "all") && typeof window.ensureIntlDbLoaded === "function"){
    await window.ensureIntlDbLoaded();
    syncGlobalDbPools();
  }

  hydrateSymbolOnDemand("EUR/USD");

  st.scrScanning = true;
  st.scrStopFlag = false;
  st.scrPage = 1;

  const btn = document.getElementById("btnRunScr");
  const progBar = document.getElementById("scrProgBar");
  const progFill = document.getElementById("scrProgFill");
  const badge = document.getElementById("statusBadge");
  const countLbl = document.getElementById("scrCountLbl");

  const sdVal = sdEl.value || "2026-12-26";
  const parts = sdVal.split("-").map(Number);
  const baseSDoy = dateToDoy(parts[0]||2026, parts[1]||12, parts[2]||26);
  const [minD, maxD] = (daysEl.value || "1-45").split("-").map(Number);
  const yrsCount = parseInt(yrsEl.value || "30", 10);
  const cycle = cycEl.value || "mid";
  const dir = document.querySelector("input[name='scrDir']:checked")?.value || "long";
  const minMc = parseFloat(document.getElementById("scrMinMarketCap")?.value || "0");

  const universe = getScreenerUniverse();
  const totalUniv = universe.length;

  if(btn){ btn.textContent = "⏹ Stop Scan"; btn.style.background = "#e0483e"; }
  if(progBar) progBar.style.display = "block";
  if(progFill) progFill.style.width = "5%";
  if(countLbl) countLbl.textContent = `⏳ Scanez ${totalUniv} companii...`;
  if(badge){
    badge.style.background = "#e0f2fe"; badge.style.color = "#0369a1";
    badge.textContent = `⏳ Scanare rapidă (${totalUniv} companii)...`;
  }

  await yieldFrame();

  const results = [];
  const CHUNK_SIZE = 30;
  let lastPaintTime = performance.now();

  for(let i = 0; i < totalUniv; i += CHUNK_SIZE){
    if(st.scrStopFlag) break;

    const end = Math.min(i + CHUNK_SIZE, totalUniv);
    for(let j = i; j < end; j++){
      const item = universe[j];
      if(minMc > 0 && getSymbolMarketCap(item.s) < minMc) continue;

      hydrateSymbolOnDemand(item.s);
      let pack = st.cache[item.s];
      if((!pack || !pack.byYr) && fetchMissing){
        try{
          pack = await fetchSymbolSeries(item.s);
        }catch(e){}
      }
      if(!pack || !pack.byYr) continue;

      const ev = evaluateSymbol(item, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir, sdVal);
      if(ev) results.push(ev);
    }

    const now = performance.now();
    if(now - lastPaintTime > 120 || end >= totalUniv){
      lastPaintTime = now;
      st.scrResults = results;
      const pct = Math.min(100, Math.round((end / Math.max(1, totalUniv)) * 100));
      if(progFill) progFill.style.width = pct + "%";
      if(countLbl) countLbl.textContent = `⏳ ${end}/${totalUniv} (${results.length} găsite)...`;
      renderScreenerTable();
      await yieldFrame();
    }
  }

  st.scrResults = results;
  st.scrScanning = false;
  st.scrStopFlag = false;

  if(btn){ btn.textContent = "Scan Market"; btn.style.background = "#009bb0"; }
  if(progFill) progFill.style.width = "100%";
  setTimeout(() => { if(progBar) progBar.style.display = "none"; }, 500);

  renderScreenerTable();

  if(badge){
    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = `✅ Gata! ${results.length} oportunități din ${totalUniv} companii.`;
  }
}
