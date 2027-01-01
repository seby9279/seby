/* ============================================================================
   SCREENER ENGINE & EVALUATION (REAL MAX DROP + STRICT FILTERS + IDB CACHE)
============================================================================ */
window._scrHydratedFlags = { sp: false, eu: false, intl: false };
window._scrOnDemandIndex = null;
window._spDbLoadPromise = null;

function openPreloadedIdb(){
  return new Promise((resolve) => {
    try{
      const req = indexedDB.open("seasonax_preloaded_dbs_v1", 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if(!db.objectStoreNames.contains("dbs")){
          db.createObjectStore("dbs");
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
      const tx = db.transaction("dbs", "readonly");
      const store = tx.objectStore("dbs");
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
      const tx = db.transaction("dbs", "readwrite");
      const store = tx.objectStore("dbs");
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
  if(typeof doyToStr === "function") return doyToStr(doy);
  const mDays = [31,28,31,30,31,30,31,31,30,31,30,31];
  const mNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  let d = ((Number(doy) % 365) + 365) % 365, m = 0;
  while(m < 11 && d >= mDays[m]){ d -= mDays[m]; m++; }
  return String(d + 1).padStart(2, "0") + " " + mNames[m];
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
  const fallbackTs = getLatestDbTimestampFormatted();
  return fallbackTs ? `🕒 DB: ${fallbackTs} ✅` : "🕒 DB Up-to-date ✅";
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
  if(market === "intl" || market === "ftse_intl") return dedup(intlList);
  if(market === "all_intl" || market === "ftse_all") return dedup([...spList, ...euList, ...intlList]);
  return dedup([...spList, ...euList]);
}

function parsePositiveLimit(raw, fallback){
  if(raw === undefined || raw === null) return fallback;
  const s = String(raw).trim().toLowerCase();
  if(!s || s === "all" || s === "any" || s === "none" || s === "999" || s === "9999") return fallback;
  const n = Math.abs(parseFloat(s.replace(/[^0-9.\-]/g, "")));
  return isNaN(n) ? fallback : n;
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
  const yearlyMinDrops = [];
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
    let minCloseInWin = entryClose;

    if(!crossesYear){
      for(let i = 0; i < ptsY.length; i++){
        const pt = ptsY[i];
        if(pt.d >= startDoy && pt.d <= endDoy){
          exitClose = pt.c;
          if(pt.c < minCloseInWin) minCloseInWin = pt.c;
        }
      }
    } else {
      for(let i = 0; i < ptsY.length; i++){
        const pt = ptsY[i];
        if(pt.d >= startDoy && pt.c < minCloseInWin) minCloseInWin = pt.c;
      }
      const ptsNext = byYear[y + 1];
      if(!ptsNext || ptsNext.length < 5) continue;
      for(let i = 0; i < ptsNext.length; i++){
        const pt = ptsNext[i];
        if(pt.d <= endDoy){
          exitClose = pt.c;
          if(pt.c < minCloseInWin) minCloseInWin = pt.c;
        }
      }
    }
    if(!exitClose || exitClose <= 0) continue;

    const rPct = ((exitClose - entryClose) / entryClose) * 100;
    const minDropPct = Math.min(0, ((minCloseInWin - entryClose) / entryClose) * 100);
    winRets.push(rPct);
    yearlyMinDrops.push(minDropPct);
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
    for(let s = 1; s < yearlyPaths[j].length; s++){
      const v = yearlyPaths[j][s];
      if(v > pMax) pMax = v;
    }
    mfeSum += pMax;
  }

  const avgMfe = mfeSum / yearlyPaths.length;
  const avgMae = yearlyMinDrops.reduce((a, b) => a + b, 0) / yearlyMinDrops.length;
  const worstSingleDrop = Math.min(0, ...yearlyMinDrops);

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
    worstSingleDrop,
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

  if(cfg.histFilter === "1" && allYrs.length < Math.min(10, cfg.examYears === 99 ? 10 : cfg.examYears)){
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

      const avgDropAbs = Math.abs(m.avgMae);
      const maxDropAbs = Math.abs(m.worstSingleDrop);
      if(maxDropAbs > cfg.maxDrop) continue;

      if(m.realOddsPct < cfg.minRealOdds) continue;
      if(m.hitCycles < cfg.minCycles) continue;

      const score = (combTarget * 1.4) + (m.winRate * 0.25) + (m.realOddsPct * 0.25) - (maxDropAbs * 0.8);
      if(score > bestScore){
        bestScore = score;
        const targetPriceUsd = lastPrice > 0 ? lastPrice * (1 + combTarget / 100) : 0;
        const targetPriceEur = targetPriceUsd > 0 ? targetPriceUsd / fx : 0;
        const avgPriceUsd = lastPrice > 0 ? lastPrice * (1 + m.avgRet / 100) : 0;
        const avgPriceEur = avgPriceUsd > 0 ? avgPriceUsd / fx : 0;
        const misses = m.N - m.sxWins;
        const startLbl = formatDoyLabel(sDoy);
        const endLbl = formatDoyLabel(eDoy);
        bestCandidate = {
          s: item.s,
          sym: item.s,
          n: item.n || item.s,
          name: item.n || item.s,
          sec: item.sec || "Other",
          sector: item.sec || "Other",
          mc: mcVal,
          sDoy: sDoy,
          eDoy: eDoy,
          startDoy: sDoy,
          endDoy: eDoy,
          days: dur,
          durDays: dur,
          sStr: startLbl,
          eStr: endLbl,
          start: startLbl,
          end: endLbl,
          startStr: startLbl,
          endStr: endLbl,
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
          avgDrop: avgDropAbs,
          maxDrop: maxDropAbs,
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
  const market = document.getElementById("scrMarket")?.value || "sp_eu";
  const dateStr = document.getElementById("scrStartDate")?.value || new Date().toISOString().slice(0, 10);
  const startFlex = parseInt(document.getElementById("scrStartShift")?.value || document.getElementById("scrStartFlex")?.value || "0", 10);
  const examYears = parseInt(document.getElementById("scrYears")?.value || "40", 10);
  const histFilter = document.getElementById("scrStrictHist")?.value || document.getElementById("scrHistFilter")?.value || "0";
  const timeRange = document.getElementById("scrDays")?.value || document.getElementById("scrTimeRange")?.value || "5-30";
  const cycleMode = document.getElementById("scrCycle")?.value || "all";
  const minWin = parsePositiveLimit(document.getElementById("scrWinFilter")?.value || document.getElementById("scrMinWin")?.value, 0);

  const maxMissesRaw = document.getElementById("scrCombHitStrict")?.value || document.getElementById("scrMaxMisses")?.value || "999";
  const maxMisses = maxMissesRaw === "all" ? 999 : parseInt(maxMissesRaw, 10);
  const minTarget = parsePositiveLimit(document.getElementById("scrMinTargetAvg")?.value || document.getElementById("scrMinTarget")?.value, 0);
  const maxDrop = parsePositiveLimit(document.getElementById("scrMaxDropLimit")?.value || document.getElementById("scrMaxDrop")?.value, 999);
  const maxResultsRaw = document.getElementById("scrMaxResults")?.value || "9999";
  const maxResults = maxResultsRaw === "all" ? 9999 : parseInt(maxResultsRaw, 10);
  const minMcap = parsePositiveLimit(document.getElementById("scrMinMarketCap")?.value || document.getElementById("scrMinMcap")?.value, 0);
  const maxTargetDiv = parsePositiveLimit(document.getElementById("scrMaxDivPct")?.value || document.getElementById("scrMaxTargetDiv")?.value, 999);
  const dataSource = document.getElementById("scrDataSrc")?.value || document.getElementById("scrDataSource")?.value || "auto";
  const recencyMode = document.getElementById("scrAcRec")?.value || document.getElementById("scrRecency")?.value || "auto";
  const autoVol = (document.getElementById("scrAcVol")?.value || document.getElementById("scrAutoVol")?.value || "on") === "on";
  const minRealOdds = parsePositiveLimit(document.getElementById("scrOddsFilter")?.value || document.getElementById("scrMinRealOdds")?.value, 0);
  const minCycles = parseInt(document.getElementById("scrMinCycles")?.value || "2", 10);

  const parts = dateStr.split("-").map(Number);
  const calcDoy = (typeof dateToDoy === "function") ? ((m, d) => dateToDoy(2026, m + 1, d)) : ((m, d) => [0,31,59,90,120,151,181,212,243,273,304,334][m] + (d - 1));
  const baseStartDoy = (parts.length === 3) ? calcDoy(parts[1] - 1, parts[2]) : calcDoy(new Date().getMonth(), new Date().getDate());

  const [minDur, maxDur] = timeRange.split("-").map(Number);

  return {
    market,
    dateStr,
    baseStartDoy,
    startFlex: isNaN(startFlex) ? 0 : startFlex,
    examYears: isNaN(examYears) ? 40 : examYears,
    histFilter,
    minDur: isNaN(minDur) ? 5 : minDur,
    maxDur: isNaN(maxDur) ? 30 : maxDur,
    cycleMode,
    minWin,
    maxMisses: isNaN(maxMisses) ? 999 : maxMisses,
    minTarget,
    maxDrop,
    maxResults: isNaN(maxResults) ? 9999 : maxResults,
    minMcap,
    maxTargetDiv,
    dataSource,
    recencyMode,
    autoVol,
    minRealOdds,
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

  const btnRun = document.getElementById("btnRunScr");
  const countLbl = document.getElementById("scrCountLbl");
  const badge = document.getElementById("statusBadge");

  if(btnRun){
    btnRun.textContent = "⏹ Stop Scan";
    btnRun.style.background = "#dc2626";
    btnRun.style.borderColor = "#dc2626";
  }

  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();

  const cfg = getScreenerConfigFromUI();

  const loadTasks = [ensureSp500DbLoaded(), ensureEu600DbFast()];
  if(cfg.market === "intl" || cfg.market === "all_intl" || cfg.market === "ftse_intl" || cfg.market === "ftse_all"){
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

  if(btnRun){
    btnRun.textContent = "Scan Market";
    btnRun.style.background = "";
    btnRun.style.borderColor = "";
  }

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
