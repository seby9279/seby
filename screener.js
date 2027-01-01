/* ============================================================================
   SCREENER ENGINE & EVALUATION (WITH INSTANT INDEXEDDB DAILY CACHE)
============================================================================ */
window._scrHydratedFlags = { sp: false, eu: false, intl: false };
window._scrOnDemandIndex = null;
window._spDbLoadPromise = null;

const DB_IDB_NAME = "seasonax_preloaded_dbs_v1";
const DB_IDB_STORE = "dbs";

function openPreloadedIdb(){
  return new Promise((resolve) => {
    try{
      const req = indexedDB.open(DB_IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if(!db.objectStoreNames.contains(DB_IDB_STORE)){
          db.createObjectStore(DB_IDB_STORE);
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = () => resolve(null);
    }catch(e){ resolve(null); }
  });
}

async function readDbFromIdb(key){
  const db = await openPreloadedIdb();
  if(!db) return null;
  return new Promise((resolve) => {
    try{
      const tx = db.transaction(DB_IDB_STORE, "readonly");
      const store = tx.objectStore(DB_IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    }catch(e){ resolve(null); }
  });
}

async function writeDbToIdb(key, dataObj){
  const db = await openPreloadedIdb();
  if(!db) return;
  return new Promise((resolve) => {
    try{
      const tx = db.transaction(DB_IDB_STORE, "readwrite");
      const store = tx.objectStore(DB_IDB_STORE);
      store.put({ day: new Date().toISOString().slice(0, 10), data: dataObj }, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    }catch(e){ resolve(); }
  });
}

function loadScriptTagOnce(src){
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
}

async function ensureSp500DbLoaded(){
  if(typeof SP500_PRELOADED_DB !== "undefined") return;
  if(window._spDbLoadPromise) return window._spDbLoadPromise;

  window._spDbLoadPromise = (async () => {
    const today = new Date().toISOString().slice(0, 10);
    const cached = await readDbFromIdb("sp500");
    if(cached && cached.day === today && cached.data && Object.keys(cached.data).length > 100){
      window.SP500_PRELOADED_DB = cached.data;
      return;
    }
    await loadScriptTagOnce("sp500_db.js?d=" + today);
    if(typeof SP500_PRELOADED_DB !== "undefined" && Object.keys(SP500_PRELOADED_DB).length > 100){
      writeDbToIdb("sp500", SP500_PRELOADED_DB);
    }
  })();

  return window._spDbLoadPromise;
}

window._euFastPromise = null;
async function ensureEu600DbFast(){
  if(typeof EU600_PRELOADED_DB !== "undefined") return;
  if(window._euFastPromise) return window._euFastPromise;

  window._euFastPromise = (async () => {
    const today = new Date().toISOString().slice(0, 10);
    const cached = await readDbFromIdb("eu600");
    if(cached && cached.day === today && cached.data && Object.keys(cached.data).length > 100){
      window.EU600_PRELOADED_DB = cached.data;
      return;
    }
    if(typeof window.ensureEuDbLoaded === "function"){
      await window.ensureEuDbLoaded();
    } else {
      await loadScriptTagOnce("eu600_db.js?d=" + today);
    }
    if(typeof EU600_PRELOADED_DB !== "undefined" && Object.keys(EU600_PRELOADED_DB).length > 100){
      writeDbToIdb("eu600", EU600_PRELOADED_DB);
    }
  })();

  return window._euFastPromise;
}

window._intlFastPromise = null;
async function ensureIntlDbFast(){
  if(typeof INTL_PRELOADED_DB !== "undefined") return;
  if(window._intlFastPromise) return window._intlFastPromise;

  window._intlFastPromise = (async () => {
    const today = new Date().toISOString().slice(0, 10);
    const cached = await readDbFromIdb("intl");
    if(cached && cached.day === today && cached.data && Object.keys(cached.data).length > 100){
      window.INTL_PRELOADED_DB = cached.data;
      return;
    }
    if(typeof window.ensureIntlDbLoaded === "function"){
      await window.ensureIntlDbLoaded();
    } else {
      await loadScriptTagOnce("intl_db.js?d=" + today);
    }
    if(typeof INTL_PRELOADED_DB !== "undefined" && Object.keys(INTL_PRELOADED_DB).length > 100){
      writeDbToIdb("intl", INTL_PRELOADED_DB);
    }
  })();

  return window._intlFastPromise;
}

function formatDoyLabel(doy){
  if(typeof fromDoy === "function"){
    const { m, d } = fromDoy(doy);
    const mn = (typeof MONTHS !== "undefined" && MONTHS[m]) ? MONTHS[m] : String(m + 1).padStart(2, "0");
    return `${String(d).padStart(2, "0")} ${mn}`;
  }
  return String(doy);
}

function hydratePreloadedDatabases(){
  const now = Date.now();
  const sources = [
    { key: "sp",   obj: (typeof SP500_PRELOADED_DB !== "undefined") ? SP500_PRELOADED_DB : null },
    { key: "eu",   obj: (typeof EU600_PRELOADED_DB !== "undefined") ? EU600_PRELOADED_DB : null },
    { key: "intl", obj: (typeof INTL_PRELOADED_DB  !== "undefined") ? INTL_PRELOADED_DB  : null }
  ];

  let hydratedCount = 0;
  for(const src of sources){
    if(window._scrHydratedFlags[src.key] || !src.obj || typeof src.obj !== "object") continue;
    const keys = Object.keys(src.obj);
    if(keys.length === 0) continue;

    for(const sym of keys){
      const raw = src.obj[sym];
      if(!raw || !raw.y) continue;
      if(st.cache[sym] && st.cache[sym].byYear && Object.keys(st.cache[sym].byYear).length > 0 && st.cache[sym].source !== "db") continue;
      st.cache[sym] = {
        rawPacked: raw.y,
        byYear: null,
        meta: raw.m || { exchange: "GitHub DB", currency: "USD" },
        mc: raw.mc || 0,
        ts: raw.ts || now,
        source: "db"
      };
      hydratedCount++;
    }
    window._scrHydratedFlags[src.key] = true;
  }

  if(hydratedCount > 0){
    setTimeout(() => {
      if(typeof populateGlobalSearchDatalist === "function") populateGlobalSearchDatalist();
    }, 50);
  }
}

function hydrateSymbolOnDemand(sym){
  if(!sym) return false;
  if(st.cache[sym] && st.cache[sym].byYear && Object.keys(st.cache[sym].byYear).length > 0) return true;
  if(st.cache[sym] && st.cache[sym].rawPacked){
    st.cache[sym].byYear = unpackDbYears(st.cache[sym].rawPacked);
    return Object.keys(st.cache[sym].byYear).length > 0;
  }

  if(!window._scrOnDemandIndex){
    window._scrOnDemandIndex = new Map();
    const sources = [
      (typeof SP500_PRELOADED_DB !== "undefined") ? SP500_PRELOADED_DB : null,
      (typeof EU600_PRELOADED_DB !== "undefined") ? EU600_PRELOADED_DB : null,
      (typeof INTL_PRELOADED_DB  !== "undefined") ? INTL_PRELOADED_DB  : null
    ];
    for(const src of sources){
      if(!src || typeof src !== "object") continue;
      for(const k of Object.keys(src)){
        if(!window._scrOnDemandIndex.has(k)) window._scrOnDemandIndex.set(k, src[k]);
      }
    }
  }

  const raw = window._scrOnDemandIndex.get(sym);
  if(raw && raw.y){
    st.cache[sym] = {
      rawPacked: raw.y,
      byYear: unpackDbYears(raw.y),
      meta: raw.m || { exchange: "GitHub DB", currency: "USD" },
      mc: raw.mc || 0,
      ts: raw.ts || Date.now(),
      source: "db"
    };
    return Object.keys(st.cache[sym].byYear).length > 0;
  }
  return false;
}

function unpackDbYears(packed){
  const out = {};
  if(!packed || typeof packed !== "object") return out;
  for(const [yrStr, str] of Object.entries(packed)){
    const yr = parseInt(yrStr, 10);
    if(isNaN(yr) || typeof str !== "string" || !str) continue;
    const pts = [];
    const tokens = str.split("|");
    for(let i = 0; i < tokens.length; i++){
      const sep = tokens[i].indexOf(":");
      if(sep <= 0) continue;
      const d = parseInt(tokens[i].slice(0, sep), 10);
      const c = parseFloat(tokens[i].slice(sep + 1));
      if(!isNaN(d) && !isNaN(c) && c > 0) pts.push({ d, c });
    }
    if(pts.length >= 2) out[yr] = pts;
  }
  return out;
}

async function ensureDbMarketCaps(universe){
  const missing = universe.filter(item => {
    const cached = st.cache[item.s];
    const mc = (cached && cached.mc) ? cached.mc : (item.mc || 0);
    return mc <= 0 && !item.s.includes("/");
  });
  if(missing.length === 0) return;

  const mapByYahoo = new Map();
  const yahooList = [];
  for(const item of missing){
    const ySym = toYahooSym(item.s);
    mapByYahoo.set(ySym, item);
    yahooList.push(ySym);
  }

  for(let i = 0; i < yahooList.length; i += 80){
    const batch = yahooList.slice(i, i + 80);
    const url = "https://yahoo.com" + encodeURIComponent(batch.join(","));
    try{
      const data = await fetchJsonWithFallback(url);
      const results = data?.quoteResponse?.result || [];
      for(const q of results){
        const item = mapByYahoo.get(q.symbol);
        if(item && q.marketCap > 0){
          const mcB = Math.round((q.marketCap / 1e9) * 100) / 100;
          item.mc = mcB;
          if(st.cache[item.s]) st.cache[item.s].mc = mcB;
        }
      }
    }catch(e){}
  }
}

window._ghDbUpdateCheckPromise = null;
window._ghDbUpdateStatusText = "";
window._ghDbUpdateTriggeredThisSession = false;

function formatGhRunTime(isoStr){
  if(!isoStr) return "";
  try{
    const d = new Date(isoStr);
    if(isNaN(d.getTime())) return "";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${dd}.${mm}.${yyyy} ${hh}:${min}`;
  }catch(e){ return ""; }
}

function getLatestDbTimestampFormatted(){
  let maxTs = 0;
  for(const sym of Object.keys(st.cache)){
    const c = st.cache[sym];
    if(c && c.source === "db" && c.ts > maxTs) maxTs = c.ts;
  }
  if(maxTs > 0) return formatGhRunTime(new Date(maxTs).toISOString());
  return "";
}

async function checkAndEnsureDbWorkflowUpdate(){
  if(window._ghDbUpdateCheckPromise) return window._ghDbUpdateCheckPromise;

  window._ghDbUpdateCheckPromise = (async () => {
    let repo = "seby9279/seby";
    let token = "";
    try{
      const saved = JSON.parse(localStorage.getItem("seasonax_gh_sync_v1") || "{}");
      if(saved.repo && saved.repo.includes("/")) repo = saved.repo.trim();
      if(saved.token) token = saved.token.trim();
    }catch(e){}

    const headers = { "Accept": "application/vnd.github+json" };
    if(token) headers["Authorization"] = `Bearer ${token}`;

    try{
      const runsUrl = "https://github.com" + repo + "/actions/runs?per_page=15";
      const res = await fetch(runsUrl, { headers, cache: "no-store" });
      if(!res.ok){
        const fallbackTs = getLatestDbTimestampFormatted();
        window._ghDbUpdateStatusText = fallbackTs ? `🕒 DB: ${fallbackTs}` : "";
        return window._ghDbUpdateStatusText;
      }
      const data = await res.json();
      const runs = data.workflow_runs || [];

      const dbRuns = runs.filter(r => {
        const nm = (r.name || "").toLowerCase();
        const pth = (r.path || "").toLowerCase();
        return !nm.includes("pages") && !pth.includes("pages");
      });

      if(dbRuns.length === 0){
        const fallbackTs = getLatestDbTimestampFormatted();
        window._ghDbUpdateStatusText = fallbackTs ? `🕒 DB: ${fallbackTs}` : "";
        return window._ghDbUpdateStatusText;
      }

      const latest = dbRuns[0];
      const latestCompleted = dbRuns.find(r => r.status === "completed");
      const lastSuccess = dbRuns.find(r => r.status === "completed" && r.conclusion === "success");

      const refRun = lastSuccess || latestCompleted || latest;
      const runDate = new Date(refRun.updated_at || refRun.created_at || Date.now());
      const timeStr = formatGhRunTime(runDate.toISOString());
      const ageHours = (Date.now() - runDate.getTime()) / (1000 * 3600);

      if(latest.status === "in_progress" || latest.status === "queued"){
        window._ghDbUpdateStatusText = `🔄 DB Update în curs...${timeStr ? ` (ultimul: ${timeStr})` : ""}`;
        return window._ghDbUpdateStatusText;
      }

      const needsTrigger = (ageHours > 26) || (latest.status === "completed" && latest.conclusion !== "success");

      if(needsTrigger && token && !window._ghDbUpdateTriggeredThisSession){
        const wfId = latest.workflow_id;
        const branch = latest.head_branch || "main";
        if(wfId){
          try{
            const dispUrl = "https://github.com" + repo + "/actions/workflows/" + wfId + "/dispatches";
            const dispRes = await fetch(dispUrl, {
              method: "POST",
              headers: { ...headers, "Content-Type": "application/json" },
              body: JSON.stringify({ ref: branch })
            });
            if(dispRes.ok || dispRes.status === 204){
              window._ghDbUpdateTriggeredThisSession = true;
              window._ghDbUpdateStatusText = `🚀 DB Update pornit acum${timeStr ? ` (anterior: ${timeStr})` : ""}`;
              return window._ghDbUpdateStatusText;
            }
          }catch(e){}
        }
      }

      if(latest.status === "completed" && latest.conclusion !== "success"){
        window._ghDbUpdateStatusText = `⚠️ Ultimul update eșuat${timeStr ? ` (OK: ${timeStr})` : ""}${!token ? " • Token Auto-Run" : ""}`;
      } else {
        window._ghDbUpdateStatusText = timeStr ? `🕒 DB Update: ${timeStr} ✅` : "🕒 DB Up-to-date ✅";
      }
      return window._ghDbUpdateStatusText;
    }catch(e){
      const fallbackTs = getLatestDbTimestampFormatted();
      window._ghDbUpdateStatusText = fallbackTs ? `🕒 DB: ${fallbackTs}` : "";
      return window._ghDbUpdateStatusText;
    }
  })();

  return window._ghDbUpdateCheckPromise;
}

function getScreenerUniverse(market){
  const spList = [
    ...((typeof SP500_A !== "undefined") ? SP500_A : []),
    ...((typeof SP500_B !== "undefined") ? SP500_B : []),
    ...((typeof SP500_ALL !== "undefined") ? SP500_ALL : [])
  ];
  const euList = (typeof STOXX_EU600_ALL !== "undefined") ? STOXX_EU600_ALL : [];
  const intlList = (typeof FTSE_INTL_LEADERS !== "undefined") ? FTSE_INTL_LEADERS : [];

  const dedup = (arr) => {
    const map = new Map();
    for(const item of arr){
      if(!item || !item.s) continue;
      if(!map.has(item.s)) map.set(item.s, { ...item });
    }
    return Array.from(map.values());
  };

  if(market === "sp500") return dedup(spList);
  if(market === "eu600") return dedup(euList);
  if(market === "intl")  return dedup(intlList);
  if(market === "all_intl") return dedup([...spList, ...euList, ...intlList]);
  return dedup([...spList, ...euList]);
}

function computeHistoricalAlphaWindowMetrics(byYear, startDoy, endDoy, examYears, cycleMode){
  const allYrs = Object.keys(byYear).map(Number).filter(n => !isNaN(n)).sort((a,b) => a - b);
  if(allYrs.length < 3) return null;

  const latestYr = allYrs[allYrs.length - 1];
  const latestPts = byYear[latestYr] || [];
  const latestDoy = latestPts.length ? latestPts[latestPts.length - 1].d : 364;
  const maxCompletedYr = (latestDoy >= 355) ? latestYr : (latestYr - 1);

  const cycleMatch = (yr) => {
    if(!cycleMode || cycleMode === "all") return true;
    const mod = ((yr % 4) + 4) % 4;
    if(cycleMode === "elec" || cycleMode === "election") return mod === 0;
    if(cycleMode === "post" || cycleMode === "postelection") return mod === 1;
    if(cycleMode === "mid" || cycleMode === "midterm") return mod === 2;
    if(cycleMode === "pre" || cycleMode === "preelection") return mod === 3;
    return true;
  };

  const validYrs = allYrs.filter(y => y <= maxCompletedYr && cycleMatch(y));
  const usedYrs = validYrs.slice(-examYears);
  if(usedYrs.length < 2) return null;

  const crossesYear = endDoy < startDoy;
  const winLen = crossesYear ? (365 - startDoy + endDoy) : (endDoy - startDoy);
  if(winLen < 3 || winLen > 320) return null;

  const stepDays = Math.max(1, Math.round(winLen / 16));
  const numSteps = Math.max(2, Math.floor(winLen / stepDays));

  const yearlyPaths = [];
  const winRets = [];
  let sxWins = 0;

  for(const y of usedYrs){
    const ptsY = byYear[y];
    if(!ptsY || ptsY.length < 15) continue;

    let entryClose = null;
    for(let i = 0; i < ptsY.length; i++){
      if(ptsY[i].d >= startDoy){ entryClose = ptsY[i].c; break; }
    }
    if(!entryClose || entryClose <= 0) continue;

    let exitClose = null;
    if(!crossesYear){
      for(let i = ptsY.length - 1; i >= 0; i--){
        if(ptsY[i].d <= endDoy && ptsY[i].d >= startDoy){ exitClose = ptsY[i].c; break; }
      }
    } else {
      const ptsNext = byYear[y + 1];
      if(!ptsNext || ptsNext.length < 5) continue;
      for(let i = ptsNext.length - 1; i >= 0; i--){
        if(ptsNext[i].d <= endDoy){ exitClose = ptsNext[i].c; break; }
      }
    }
    if(!exitClose || exitClose <= 0) continue;

    const rPct = ((exitClose - entryClose) / entryClose) * 100;
    winRets.push(rPct);
    if(rPct > 0) sxWins++;

    const path = [0];
    for(let s = 1; s <= numSteps; s++){
      const targetOffset = Math.min(winLen, s * stepDays);
      const rawDoy = startDoy + targetOffset;
      let cAtStep = null;
      if(rawDoy < 365){
        for(let i = ptsY.length - 1; i >= 0; i--){
          if(ptsY[i].d <= rawDoy){ cAtStep = ptsY[i].c; break; }
        }
      } else {
        const nextDoy = rawDoy - 365;
        const ptsNext = byYear[y + 1];
        if(ptsNext){
          for(let i = ptsNext.length - 1; i >= 0; i--){
            if(ptsNext[i].d <= nextDoy){ cAtStep = ptsNext[i].c; break; }
          }
        }
      }
      if(cAtStep && cAtStep > 0){
        path.push(((cAtStep - entryClose) / entryClose) * 100);
      } else {
        path.push(path[path.length - 1]);
      }
    }
    yearlyPaths.push(path);
  }

  const N = winRets.length;
  if(N < 2) return null;

  const avgRet = winRets.reduce((a, b) => a + b, 0) / N;
  const winRate = (sxWins / N) * 100;
  const annRet = (Math.pow(1 + Math.max(-0.95, avgRet / 100), 365 / Math.max(1, winLen)) - 1) * 100;

  let mfeSum = 0;
  let maeSum = 0;
  const maxStep = yearlyPaths[0].length - 1;
  const normProjCurve = [];

  for(let s = 0; s <= maxStep; s++){
    let sumStep = 0;
    for(let j = 0; j < yearlyPaths.length; j++){
      sumStep += yearlyPaths[j][s];
    }
    normProjCurve.push(sumStep / yearlyPaths.length);
  }

  for(let j = 0; j < yearlyPaths.length; j++){
    let pMax = 0;
    let pMin = 0;
    for(let s = 1; s < yearlyPaths[j].length; s++){
      const v = yearlyPaths[j][s];
      if(v > pMax) pMax = v;
      if(v < pMin) pMin = v;
    }
    mfeSum += pMax;
    maeSum += pMin;
  }

  const avgMfe = mfeSum / yearlyPaths.length;
  const avgMae = maeSum / yearlyPaths.length;

  let simHits = 0;
  let simMfeAfterHitSum = 0;
  let simMaeBeforeHitSum = 0;
  const targetLevel = Math.max(0.5, avgRet);

  for(let j = 0; j < yearlyPaths.length; j++){
    const p = yearlyPaths[j];
    let hitIdx = -1;
    let minBefore = 0;
    for(let s = 1; s < p.length; s++){
      if(p[s] < minBefore) minBefore = p[s];
      if(p[s] >= targetLevel){
        hitIdx = s;
        break;
      }
    }
    if(hitIdx !== -1){
      simHits++;
      simMaeBeforeHitSum += minBefore;
      let maxAfter = p[hitIdx];
      for(let s = hitIdx; s < p.length; s++){
        if(p[s] > maxAfter) maxAfter = p[s];
      }
      simMfeAfterHitSum += maxAfter;
    } else {
      simMaeBeforeHitSum += Math.min(...p);
    }
  }

  const realOddsPct = (simHits / yearlyPaths.length) * 100;
  const avgMaeBeforeHit = simMaeBeforeHitSum / yearlyPaths.length;
  const avgMfeAfterHit = simHits > 0 ? (simMfeAfterHitSum / simHits) : avgMfe;

  let hitCycles = 0;
  let totalCycles = 0;
  if(cycleMode && cycleMode !== "all"){
    totalCycles = N;
    hitCycles = sxWins;
  } else {
    const numBlocks = Math.min(6, Math.floor(N / 2));
    if(numBlocks >= 2){
      const blockSize = Math.floor(N / numBlocks);
      for(let b = 0; b < numBlocks; b++){
        totalCycles++;
        let subSum = 0;
        const bStart = b * blockSize;
        const bEnd = (b === numBlocks - 1) ? N : (bStart + blockSize);
        for(let k = bStart; k < bEnd; k++) subSum += winRets[k];
        if(subSum > 0) hitCycles++;
      }
    } else {
      totalCycles = N;
      hitCycles = sxWins;
    }
  }

  const recentSlice = winRets.slice(-Math.min(5, N));
  const recentAvg = recentSlice.reduce((a, b) => a + b, 0) / recentSlice.length;
  const volFactor = avgRet > 0 ? Math.max(0.5, Math.min(2.0, recentAvg / avgRet)) : 1.0;

  return {
    N,
    sxWins,
    winRate,
    avgRet,
    annRet,
    avgMfe,
    avgMae,
    realOddsPct,
    simHits,
    simTotal: yearlyPaths.length,
    avgMaeBeforeHit,
    avgMfeAfterHit,
    hitCycles,
    totalCycles,
    volFactor,
    normProjCurve
  };
}

function getLastClosePriceForSym(byYear){
  if(!byYear) return 0;
  const yrs = Object.keys(byYear).map(Number).filter(n => !isNaN(n)).sort((a,b) => b - a);
  for(const y of yrs){
    const pts = byYear[y];
    if(pts && pts.length > 0) return pts[pts.length - 1].c;
  }
  return 0;
}

function getFxRateEurUsd(){
  const fxCache = st.cache["EUR/USD"];
  if(fxCache){
    if(!fxCache.byYear && fxCache.rawPacked){
      fxCache.byYear = unpackDbYears(fxCache.rawPacked);
    }
    const p = getLastClosePriceForSym(fxCache.byYear);
    if(p > 0.5 && p < 2.5) return p;
  }
  return 1.08;
}

function evaluateSymbol(item, byYear, cfg){
  if(!byYear) return null;
  const allYrs = Object.keys(byYear).map(Number).filter(n => !isNaN(n)).sort((a,b) => a - b);
  if(allYrs.length < 3) return null;

  if(cfg.histFilter === "complete" && allYrs.length < Math.min(10, cfg.examYears === 99 ? 10 : cfg.examYears)){
    return null;
  }

  let bestCandidate = null;
  let bestScore = -Infinity;

  const flexOffsets = [0];
  for(let f = 1; f <= cfg.startFlex; f++){
    flexOffsets.push(-f, f);
  }

  const durSteps = [];
  for(let d = cfg.minDur; d <= cfg.maxDur; d += (cfg.maxDur - cfg.minDur > 60 ? 5 : 3)){
    durSteps.push(d);
  }
  if(durSteps[durSteps.length - 1] !== cfg.maxDur) durSteps.push(cfg.maxDur);

  const lastPrice = getLastClosePriceForSym(byYear);
  const mcVal = (st.cache[item.s]?.mc) || item.mc || 0;
  const fx = getFxRateEurUsd();

  for(const offset of flexOffsets){
    const sDoy = (((cfg.baseStartDoy + offset) % 365) + 365) % 365;
    for(const dur of durSteps){
      const eDoy = (sDoy + dur) % 365;
      const m = computeHistoricalAlphaWindowMetrics(byYear, sDoy, eDoy, cfg.examYears, cfg.cycleMode);
      if(!m) continue;

      if(m.winRate < cfg.minWin) continue;
      if(m.avgRet <= 0) continue;

      const combTarget = m.avgRet * (cfg.autoVol ? m.volFactor : 1.0);
      if(combTarget < cfg.minTarget) continue;

      const worstDrop = Math.abs(Math.min(m.avgMae, m.avgMaeBeforeHit));
      if(worstDrop > cfg.maxDrop) continue;

      if(m.realOddsPct < cfg.minRealOdds) continue;
      if(m.hitCycles < Math.min(cfg.minCycles, m.totalCycles)) continue;

      const score = (combTarget * 1.4) + (m.winRate * 0.25) + (m.realOddsPct * 0.25) - (worstDrop * 0.8);
      if(score > bestScore){
        bestScore = score;
        const targetPriceUsd = lastPrice > 0 ? lastPrice * (1 + combTarget / 100) : 0;
        const targetPriceEur = targetPriceUsd > 0 ? targetPriceUsd / fx : 0;
        const avgPriceUsd = lastPrice > 0 ? lastPrice * (1 + m.avgRet / 100) : 0;
        const avgPriceEur = avgPriceUsd > 0 ? avgPriceUsd / fx : 0;
        const misses = m.N - m.sxWins;
        bestCandidate = {
          s: item.s,
          sym: item.s,
          n: item.n || item.s,
          name: item.n || item.s,
          sec: item.sec || "Other",
          sector: item.sec || "Other",
          mc: mcVal,
          startDoy: sDoy,
          endDoy: eDoy,
          days: dur,
          durDays: dur,
          start: formatDoyLabel(sDoy),
          end: formatDoyLabel(eDoy),
          startStr: formatDoyLabel(sDoy),
          endStr: formatDoyLabel(eDoy),
          avgRet: m.avgRet,
          annRet: m.annRet,
          winRate: m.winRate,
          sxWins: m.sxWins,
          wins: m.sxWins,
          misses: misses,
          N: m.N,
          total: m.N,
          target: combTarget,
          target4Y: combTarget,
          combTarget: combTarget,
          volF: m.volFactor,
          volFactor: m.volFactor,
          realOdds: m.realOddsPct,
          realOddsPct: m.realOddsPct,
          simHits: m.simHits,
          simTotal: m.simTotal,
          combHit: m.simHits,
          combTotal: m.simTotal,
          avgMfe: m.avgMfe,
          avgMae: m.avgMae,
          avgDrop: Math.abs(m.avgMaeBeforeHit),
          maxDrop: worstDrop,
          avgMaeBeforeHit: m.avgMaeBeforeHit,
          avgMfeAfterHit: m.avgMfeAfterHit,
          hitCycles: m.hitCycles,
          totalCycles: m.totalCycles,
          cycHit: m.hitCycles,
          cycTotal: m.totalCycles,
          lastPrice: lastPrice,
          targetPrice: targetPriceUsd,
          targetPriceUsd: targetPriceUsd,
          targetPriceEur: targetPriceEur,
          avgPriceUsd: avgPriceUsd,
          avgPriceEur: avgPriceEur,
          normProjCurve: m.normProjCurve,
          score
        };
      }
    }
  }

  return bestCandidate;
}

function getScreenerConfigFromUI(){
  const market = document.getElementById("scrMarket")?.value || "sp500_eu600";
  const dateStr = document.getElementById("scrStartDate")?.value || new Date().toISOString().slice(0, 10);
  const startFlex = parseInt(document.getElementById("scrStartFlex")?.value || "3", 10);
  const examYears = parseInt(document.getElementById("scrYears")?.value || "40", 10);
  const histFilter = document.getElementById("scrHistFilter")?.value || "complete";
  const timeRange = document.getElementById("scrTimeRange")?.value || "5-30";
  const cycleMode = document.getElementById("scrCycle")?.value || "all";
  const minWinRaw = document.getElementById("scrMinWin")?.value || "0";
  const minWin = parseFloat(minWinRaw);

  const maxMissesRaw = document.getElementById("scrMaxMisses")?.value || "all";
  const maxMisses = maxMissesRaw === "all" ? 999 : parseInt(maxMissesRaw, 10);
  const minTarget = parseFloat(document.getElementById("scrMinTarget")?.value || "1");
  const maxDrop = parseFloat(document.getElementById("scrMaxDrop")?.value || "7");
  const maxResultsRaw = document.getElementById("scrMaxResults")?.value || "all";
  const maxResults = maxResultsRaw === "all" ? 9999 : parseInt(maxResultsRaw, 10);
  const minMcapRaw = document.getElementById("scrMinMcap")?.value || "0";
  const minMcap = minMcapRaw === "all" ? 0 : parseFloat(minMcapRaw);
  const maxTargetDivRaw = document.getElementById("scrMaxTargetDiv")?.value || "0";
  const maxTargetDiv = parseFloat(maxTargetDivRaw);
  const dataSource = document.getElementById("scrDataSource")?.value || "db";
  const recencyMode = document.getElementById("scrRecency")?.value || "auto";
  const autoVol = (document.getElementById("scrAutoVol")?.value || "on") === "on";
  const minRealOdds = parseFloat(document.getElementById("scrMinRealOdds")?.value || "80");
  const minCycles = parseInt(document.getElementById("scrMinCycles")?.value || "2", 10);

  const parts = dateStr.split("-").map(Number);
  const calcDoy = (typeof toDoy === "function") ? toDoy : ((m, d) => [0,31,59,90,120,151,181,212,243,273,304,334][m] + (d - 1));
  const baseStartDoy = (parts.length === 3) ? calcDoy(parts[1] - 1, parts[2]) : calcDoy(new Date().getMonth(), new Date().getDate());

  const [minDur, maxDur] = timeRange.split("-").map(Number);

  return {
    market,
    dateStr,
    baseStartDoy,
    startFlex: isNaN(startFlex) ? 3 : startFlex,
    examYears: isNaN(examYears) ? 40 : examYears,
    histFilter,
    minDur: isNaN(minDur) ? 5 : minDur,
    maxDur: isNaN(maxDur) ? 30 : maxDur,
    cycleMode,
    minWin: isNaN(minWin) ? 0 : minWin,
    maxMisses,
    minTarget: isNaN(minTarget) ? 1 : minTarget,
    maxDrop: isNaN(maxDrop) ? 7 : maxDrop,
    maxResults,
    minMcap: isNaN(minMcap) ? 0 : minMcap,
    maxTargetDiv: isNaN(maxTargetDiv) ? 0 : maxTargetDiv,
    dataSource,
    recencyMode,
    autoVol,
    minRealOdds: isNaN(minRealOdds) ? 80 : minRealOdds,
    minCycles: isNaN(minCycles) ? 2 : minCycles
  };
}

function stopScreener(){
  st.scrStopFlag = true;
}

function toggleScreenerScan(){
  if(st.scrRunning){
    stopScreener();
  } else {
    runScreener(false);
  }
}

async function runScreener(isAuto = false){
  if(st.scrRunning){
    st.scrStopFlag = true;
    await new Promise(r => setTimeout(r, 80));
  }

  st.scrRunning = true;
  st.scrStopFlag = false;
  st.scrPage = 1;

  const btnScan = document.getElementById("btnScrScan");
  const btnRun = document.getElementById("btnRunScr");
  const btnStop = document.getElementById("btnStopScr");
  const countLbl = document.getElementById("scrCountLbl");
  const badge = document.getElementById("statusBadge");

  if(btnScan){
    btnScan.textContent = "⏹ Stop Scan";
    btnScan.style.background = "#dc2626";
  }
  if(btnRun) btnRun.style.display = "none";
  if(btnStop) btnStop.style.display = "inline-flex";

  if(typeof saveScreenerStickyFilters === "function") saveScreenerStickyFilters();

  const cfg = getScreenerConfigFromUI();

  const loadTasks = [ensureSp500DbLoaded(), ensureEu600DbFast()];
  if(cfg.market === "intl" || cfg.market === "all_intl"){
    loadTasks.push(ensureIntlDbFast());
  }
  await Promise.all(loadTasks);
  hydratePreloadedDatabases();

  let universe = getScreenerUniverse(cfg.market);

  if(cfg.minMcap > 0){
    universe = universe.filter(item => {
      const mc = (st.cache[item.s]?.mc) || item.mc || 0;
      return mc === 0 || mc >= cfg.minMcap;
    });
  }

  const totalUniv = universe.length;
  if(countLbl) countLbl.textContent = `⏳ Scanez 0 / ${totalUniv} companii...`;

  const results = [];
  let scannedCount = 0;
  const CHUNK_SIZE = 50;

  const yieldFrame = () => new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));

  for(let start = 0; start < totalUniv; start += CHUNK_SIZE){
    if(st.scrStopFlag) break;
    const end = Math.min(totalUniv, start + CHUNK_SIZE);

    for(let i = start; i < end; i++){
      const item = universe[i];
      let cached = st.cache[item.s];

      if(!cached){
        hydrateSymbolOnDemand(item.s);
        cached = st.cache[item.s];
      }

      if(cached && !cached.byYear && cached.rawPacked){
        cached.byYear = unpackDbYears(cached.rawPacked);
      }

      const byYear = cached?.byYear;
      if(byYear){
        scannedCount++;
        const mcVal = cached.mc || item.mc || 0;
        if(cfg.minMcap > 0 && mcVal > 0 && mcVal < cfg.minMcap) continue;

        const match = evaluateSymbol(item, byYear, cfg);
        if(match){
          const misses = match.N - match.sxWins;
          if(misses <= cfg.maxMisses){
            results.push(match);
          }
        }
      }
    }

    st.scrResults = results;
    st.scrFiltered = results;
    if(countLbl){
      countLbl.textContent = `⏳ Scanez ${end} / ${totalUniv} companii (${results.length} oportunități găsite)...`;
    }
    await yieldFrame();
  }

  results.sort((a, b) => b.score - a.score);
  const finalList = results.slice(0, cfg.maxResults);
  st.scrResults = finalList;
  st.scrFiltered = finalList;
  st.scrScannedCount = scannedCount;
  st.scrRunning = false;

  if(btnScan){
    btnScan.textContent = "Scan Market";
    btnScan.style.background = "#0284c7";
  }
  if(btnRun) btnRun.style.display = "inline-flex";
  if(btnStop) btnStop.style.display = "none";

  if(typeof renderScreenerTable === "function"){
    renderScreenerTable();
  }
  if(typeof renderScreenerFavorites === "function") renderScreenerFavorites();

  const ghStatus = await checkAndEnsureDbWorkflowUpdate();
  if(badge){
    badge.style.background = scannedCount > 0 ? "#dcfce7" : "#fef3c7";
    badge.style.color = scannedCount > 0 ? "#166534" : "#92400e";
    badge.textContent = `✅ Screener: ${scannedCount} simboluri scanate${ghStatus ? ` • ${ghStatus}` : ""}`;
  }
}
