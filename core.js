const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const mNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const mFull = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const mDays = [31,28,31,30,31,30,31,31,30,31,30,31];

const YAHOO_ALIAS_MAP = {
  "EUR/USD": "EURUSD=X", "GBP/USD": "GBPUSD=X", "USD/JPY": "USDJPY=X", "AUD/USD": "AUDUSD=X",
  "USD/CHF": "USDCHF=X", "USD/CAD": "USDCAD=X", "NZD/USD": "NZDUSD=X", "EUR/AUD": "EURAUD=X",
  "GBP/JPY": "GBPJPY=X", "EUR/GBP": "EURGBP=X", "XAU/USD": "GC=F", "XAG/USD": "SI=F",
  "BTC/USD": "BTC-USD", "ETH/USD": "ETH-USD", "XRP/USD": "XRP-USD", "BNB/USD": "BNB-USD",
  "SOL/USD": "SOL-USD", "DOGE/USD": "DOGE-USD", "ADA/USD": "ADA-USD", "TRX/USD": "TRX-USD",
  "AVAX/USD": "AVAX-USD", "LINK/USD": "LINK-USD"
};

function toYahooTicker(sym){
  if(YAHOO_ALIAS_MAP[sym]) return YAHOO_ALIAS_MAP[sym];
  if(sym.endsWith("/USD")) return sym.replace("/USD", "-USD");
  if(sym.includes("/")) return sym.replace("/", "") + "=X";
  const intlSuffixes = [".DE",".PA",".SW",".L",".AS",".MI",".MC",".ST",".CO",".OL",".HE",".BR",".VI",".LS",".IR",".WA",".PR",".BD",".AT",".TO",".AX",".HK",".T",".KS",".TW",".NS",".SA",".MX",".JK",".SI",".BK",".JO",".NYB",".SR"];
  if(sym.includes(".") && !intlSuffixes.some(suf => sym.endsWith(suf))) return sym.replace(".", "-");
  return sym;
}

function isEuroNativeSymbol(sym){
  return /\.(DE|PA|AS|MI|MC|HE|BR|VI|LS|IR)$/i.test(String(sym || "").trim());
}

function doyToStr(doy){
  let d = ((doy % 365) + 365) % 365, m = 0;
  while(m < 11 && d >= mDays[m]){ d -= mDays[m]; m++; }
  return String(d + 1).padStart(2, "0") + " " + mNames[m];
}

function dateToDoy(yr, mo, dy){
  let sum = 0;
  for(let i = 0; i < mo - 1; i++) sum += mDays[i];
  return Math.min(364, sum + dy - 1);
}

function getTodayDoy(){
  const now = new Date();
  return dateToDoy(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function fmtPct(v){
  const num = Number(v) || 0;
  return (num >= 0 ? "+" : "") + num.toFixed(2) + "%";
}

function matchesElectionCycle(yr, cycle){
  if(!cycle || cycle === "all") return true;
  const mod = ((Number(yr) % 4) + 4) % 4;
  if(cycle === "elec") return mod === 0;
  if(cycle === "post") return mod === 1;
  if(cycle === "mid")  return mod === 2;
  if(cycle === "pre")  return mod === 3;
  return true;
}

function hasAnyCache(sym){
  const item = st.cache[sym];
  return !!(item && item.byYr && Object.keys(item.byYr).length);
}

function isCacheFresh(sym){ return hasAnyCache(sym); }

function packToSlim(pack){
  const slimY = {};
  Object.keys(pack.byYr).forEach(y => {
    slimY[y] = pack.byYr[y].map(pt => pt.doy + ":" + pt.c).join("|");
  });
  return { y: slimY, m: pack.meta || {}, mc: pack.mc || 0, ts: pack.ts || 0 };
}

function slimToPack(slim){
  if(slim.byYr) return slim;
  const byYr = {};
  Object.keys(slim.y).forEach(yr => {
    byYr[yr] = slim.y[yr].split("|").map(tok => {
      const p = tok.split(":"), doy = parseInt(p[0], 10);
      return { doy, dt: doyToStr(doy) + " " + yr, c: parseFloat(p[1]) };
    });
  });
  return { byYr, meta: slim.m || {}, mc: slim.mc || 0, ts: slim.ts || 0 };
}

const _urlInitSym = (function(){
  try{ return new URLSearchParams(window.location.search).get("sym") || ""; }catch(e){ return ""; }
})();

let st = {
  sym: _urlInitSym || "SPY",
  exch: "NYSE/NASDAQ",
  sDoy: 120,
  eDoy: 229,
  chartOffset: 0,
  dir: "long",
  drag: false,
  anc: 0,
  byYear: {},
  availYrs: [],
  selectedYrs: new Set(),
  drStart: { y: 2017, m: 0, d: 1 },
  drEnd: { y: 2026, m: 11, d: 24 },
  rows: [],
  cache: {},
  scrResults: [],
  scrScanning: false,
  scrStopFlag: false,
  scrPage: 1,
  scrSortCol: "avgTarget",
  scrSortAsc: false,
  apiCallTimestamps: [],
  dbReady: null,
  viewStartDoy: 0,
  activeYearsSpan: 99,
  activeChartCycle: "all"
};

let linkedFileHandle = null;

function openSeasonaxDB(){
  return new Promise((resolve, reject) => {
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

(async () => {
  try{
    const db = await openSeasonaxDB();
    const tx = db.transaction("symbols", "readonly");
    const req = tx.objectStore("symbols").get("__FILE_HANDLE__");
    req.onsuccess = e => {
      if(e.target.result){
        linkedFileHandle = e.target.result;
        const btn = document.getElementById("btnAutoFile");
        if(btn){ btn.textContent = "✅ Auto-Save: " + linkedFileHandle.name; btn.style.background = "#dcfce7"; }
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
    if(typeof renderPortfolioView === "function") renderPortfolioView();
    if(typeof updatePortfolioTabBadge === "function") updatePortfolioTabBadge();
  }

  if(v === "screener"){
    if(st.scrResults && st.scrResults.length > 0){
      if(typeof renderScreenerTable === "function") renderScreenerTable();
    } else {
      let restored = false;
      try{
        const saved = JSON.parse(sessionStorage.getItem("seasonax_last_scr_results_v5") || "null");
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

  if(v === "chart" && (!st.availYrs || !st.availYrs.length)){
    const urlSym = new URLSearchParams(window.location.search).get("sym");
    if(urlSym || st._loadingTargetSym) return;
    const scrCyc = document.getElementById("scrCycle")?.value || "all";
    const scrYrs = parseInt(document.getElementById("scrYears")?.value || "40", 10);
    const firstSym = st.cache["SPY"] ? "SPY" : (Object.keys(st.cache)[0] || "SPY");
    loadLive(firstSym, undefined, undefined, "long", scrYrs, scrCyc);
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
  for(let i = 0; i < tsArr.length; i++){
    const close = closeArr[i];
    if(close == null || isNaN(close) || close <= 0) continue;
    const d = new Date(tsArr[i] * 1000);
    const yr = d.getUTCFullYear(), mo = d.getUTCMonth() + 1, dy = d.getUTCDate();
    if(yr < 1970) continue;
    const doy = dateToDoy(yr, mo, dy);
    const label = String(dy).padStart(2, "0") + " " + mNames[mo - 1] + " " + yr;
    if(!byYr[yr]) byYr[yr] = [];
    const rounded = close < 10 ? Math.round(close * 10000) / 10000 : Math.round(close * 100) / 100;
    byYr[yr].push({ doy, dt: label, c: rounded });
  }
  if(Object.keys(byYr).length < 2) return null;
  return { byYr, meta: { exchange: "Global", currency: "USD" }, ts: Date.now() };
}

async function fetchWithTimeout(url, ms = 6500){
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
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
  const h1 = ["query1", "finance", "yahoo", "com"].join(".");
  const h2 = ["query2", "finance", "yahoo", "com"].join(".");
  const yUrl1 = "https://" + h1 + "/v8/finance/chart/" + encodeURIComponent(ySym) + "?period1=" + p1 + "&period2=" + p2 + "&interval=1d";
  const yUrl2 = "https://" + h2 + "/v8/finance/chart/" + encodeURIComponent(ySym) + "?period1=" + p1 + "&period2=" + p2 + "&interval=1d";

  const endpoints = [
    "https://" + ["corsproxy", "io"].join(".") + "/?" + encodeURIComponent(yUrl1),
    "https://" + ["api", "allorigins", "win"].join(".") + "/raw?url=" + encodeURIComponent(yUrl1),
    "https://" + ["api", "codetabs", "com"].join(".") + "/v1/proxy?quest=" + encodeURIComponent(yUrl2),
    "https://" + ["thingproxy", "freeboard", "io"].join(".") + "/fetch/" + yUrl2
  ];

  try{
    return await Promise.any(
      endpoints.map(u =>
        fetchWithTimeout(u, 6500).then(t => {
          const p = parseYahooJson(t);
          if(!p) throw new Error("empty");
          return p;
        })
      )
    );
  }catch(e){
    return null;
  }
}

async function fetchSymbolSeries(sym, forceRefresh = false){
  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
  if(!forceRefresh && hasAnyCache(sym)) return st.cache[sym];

  if(!forceRefresh && typeof window.fetchSingleSymbolJson === "function"){
    const gotJson = await window.fetchSingleSymbolJson(sym);
    if(gotJson && hasAnyCache(sym)) return st.cache[sym];
  }

  if(typeof ensureDbForSymbolIfNeeded === "function"){
    await ensureDbForSymbolIfNeeded(sym);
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
  const urlSym = new URLSearchParams(window.location.search).get("sym");
  if(urlSym && sym !== urlSym && !st._userPickedSym){
    return;
  }

  const reqId = (st._loadReqSeq = (st._loadReqSeq || 0) + 1);
  st._loadingTargetSym = sym;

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

  if(customDir !== undefined){
    st.dir = customDir;
    if(typeof updB === "function") updB();
  }

  const activeCycle = customCycle !== undefined ? customCycle : (document.getElementById("scrCycle")?.value || "all");
  const activeYrsCnt = customYrsCount !== undefined ? customYrsCount : (parseInt(document.getElementById("scrYears")?.value || "40", 10));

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

  if(badge){
    badge.style.background = "#fef3c7";
    badge.style.color = "#92400e";
    badge.textContent = "⚡ Se încarcă " + sym + "...";
  }

  try{
    const pack = await fetchSymbolSeries(sym);
    if(reqId !== st._loadReqSeq) return;
    st._loadingTargetSym = null;

    const validYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y] && pack.byYr[y].length > 0).sort((a, b) => a - b);
    const nativeCurr = isEuroNativeSymbol(sym) ? "EUR" : (pack.meta?.currency || "USD");
    st.exch = (pack.meta?.exchange || "Global") + " • " + nativeCurr;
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

    const bY = document.getElementById("bY");
    if(bY) bY.textContent = sliceYrs.length + " years" + (activeCycle && activeCycle !== "all" ? " (" + activeCycle + ")" : "") + " ▾";
    const availLbl = document.getElementById("availCntLbl");
    if(availLbl && validYrs.length) availLbl.textContent = validYrs.length + " (" + validYrs[0] + "–" + validYrs[validYrs.length - 1] + ")";

    if(typeof initCalControls === "function") initCalControls();
    if(typeof renderYearCheckboxes === "function") renderYearCheckboxes();

    if(badge){
      badge.style.background = "#dcfce7";
      badge.style.color = "#166534";
      badge.textContent = "● DB Online: " + sym + " (" + sliceYrs.length + " ani selectați)";
    }
    if(typeof calc === "function") calc();
  }catch(err){
    if(reqId !== st._loadReqSeq) return;
    st._loadingTargetSym = null;
    if(badge){
      badge.style.background = "#fef3c7";
      badge.style.color = "#92400e";
      badge.textContent = "⚠️ " + err.message;
    }
  }
}
