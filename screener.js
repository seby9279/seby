function getScreenerUniverse(){
  hydratePreloadedDatabases();
  const mkt = document.getElementById("scrMarket")?.value || "sp_eu";
  const allSp = getSp500CleanList();
  const intlAll = getIntlList();
  const euAll = getEu600List();

  let resultList = [];
  if(mkt === "cached"){
    const keys = Object.keys(st.cache || {}).filter(k => isCacheFresh(k));
    resultList = keys.map(s => allSp.find(x => x.s === s) || euAll.find(x => x.s === s) || intlAll.find(x => x.s === s) || { s, n: s, sec: "Cached" });
  } else if(mkt === "eu600"){
    resultList = [...euAll];
  } else if(mkt === "sp_eu"){
    const seen = new Set();
    [...allSp, ...euAll].forEach(it => { if(it && it.s && !seen.has(it.s)){ resultList.push(it); seen.add(it.s); } });
  } else if(mkt === "ftse_intl"){
    const seen = new Set();
    [...intlAll, ...euAll].forEach(x => { if(x && x.s && !seen.has(x.s) && (!x.sec || !x.sec.startsWith("US Large Cap"))){ resultList.push(x); seen.add(x.s); } });
  } else if(mkt === "ftse_all"){
    const seen = new Set();
    [...allSp, ...intlAll, ...euAll].forEach(it => { if(it && it.s && !seen.has(it.s)){ resultList.push(it); seen.add(it.s); } });
  } else {
    let list = [...allSp];
    if(mkt === "top50") list = list.filter(x => PRIORITY_SYMS.slice(0,50).includes(x.s));
    else if(mkt === "tech") list = list.filter(x => x.sec === "Information Technology" || x.sec === "tech");
    else if(mkt === "fin")  list = list.filter(x => x.sec === "Financials" || x.sec === "fin");
    else if(mkt === "hc")   list = list.filter(x => x.sec === "Health Care" || x.sec === "hc");
    else if(mkt === "cons") list = list.filter(x => (x.sec && x.sec.includes("Consumer")) || x.sec === "cons");
    else if(mkt === "ind")  list = list.filter(x => x.sec === "Industrials" || x.sec === "Energy" || x.sec === "ind");
    resultList = [...list];
  }

  return resultList.filter(x => x && x.s).sort((a, b) => {
    const mcA = getSymbolMarketCap(a.s), mcB = getSymbolMarketCap(b.s);
    if(mcA !== mcB) return mcB - mcA;
    const pA = PRIORITY_SYMS.indexOf(a.s), pB = PRIORITY_SYMS.indexOf(b.s);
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

function yieldFrame(){
  return new Promise(resolve => {
    if(typeof requestAnimationFrame === "function"){
      requestAnimationFrame(() => setTimeout(resolve, 10));
    } else {
      setTimeout(resolve, 20);
    }
  });
}

function deduplicateScreenerResults(){
  if(!Array.isArray(st.scrResults)) return;
  const seen = new Set(), clean = [];
  for(let i = 0; i < st.scrResults.length; i++){
    const r = st.scrResults[i];
    if(!r || !r.sym) continue;
    const key = String(r.sym).trim().toUpperCase();
    if(seen.has(key)) continue;
    seen.add(key); clean.push(r);
  }
  st.scrResults = clean;
}

function saveLastScreenerResults(sig){
  deduplicateScreenerResults();
  try{
    const sorted = [...(st.scrResults || [])].sort((a, b) => (b.qHitRate - a.qHitRate) || (b.avgTarget - a.avgTarget)).slice(0, 350);
    sessionStorage.setItem("seasonax_last_scr_results_v5", JSON.stringify(sorted));
    if(sig) sessionStorage.setItem("seasonax_last_scr_sig_v5", sig);
  }catch(e){}
}

async function ensureRequiredDatabasesForMarket(mkt, minMc, countLbl){
  if(typeof window.ensureMegaDbLoaded === "function" && typeof MEGA_PRELOADED_DB === "undefined"){
    if(countLbl) countLbl.textContent = "⏳ Descarc mega_db.js...";
    await yieldFrame();
    await window.ensureMegaDbLoaded();
    await yieldFrame();
  }
  const needSmallCaps = !minMc || minMc < 100;
  if(needSmallCaps && mkt !== "cached"){
    if(mkt !== "eu600" && typeof window.ensureSp500DbLoaded === "function" && typeof SP500_PRELOADED_DB === "undefined"){
      if(countLbl) countLbl.textContent = "⏳ Descarc sp500_db.js...";
      await yieldFrame();
      await window.ensureSp500DbLoaded();
      await yieldFrame();
    }
    if((mkt === "eu600" || mkt === "sp_eu" || mkt === "ftse_all" || mkt === "ftse_intl") && typeof window.ensureEuDbLoaded === "function" && typeof EU600_PRELOADED_DB === "undefined"){
      if(countLbl) countLbl.textContent = "⏳ Descarc eu600_db.js...";
      await yieldFrame();
      await window.ensureEuDbLoaded();
      await yieldFrame();
    }
  }
  if((mkt === "ftse_all" || mkt === "ftse_intl") && typeof window.ensureIntlDbLoaded === "function" && typeof INTL_PRELOADED_DB === "undefined"){
    if(countLbl) countLbl.textContent = "⏳ Descarc intl_db.js...";
    await yieldFrame();
    await window.ensureIntlDbLoaded();
    await yieldFrame();
  }
}

async function runScreener(forceRescan){
  if(st.scrScanning && !forceRescan) return;
  if(st.scrScanning && forceRescan){
    st.scrStopFlag = true;
    await yieldFrame();
  }

  const sdEl = document.getElementById("scrStartDate");
  const daysEl = document.getElementById("scrDays");
  const yrsEl = document.getElementById("scrYears");
  const cycEl = document.getElementById("scrCycle");
  if(!sdEl || !daysEl || !yrsEl || !cycEl) return;

  const mkt = document.getElementById("scrMarket")?.value || "sp_eu";
  const sdVal = sdEl.value || "2027-01-01";
  const daysVal = daysEl.value || "5-30";
  const yrsCount = parseInt(yrsEl.value || "40", 10);
  const cycle = cycEl.value || "pre";
  const minMc = parseFloat(document.getElementById("scrMinMarketCap")?.value || "0");
  const maxShift = parseInt(document.getElementById("scrStartShift")?.value ?? "0", 10);
  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";
  const maxMiss = parseInt(document.getElementById("scrCombHitStrict")?.value || "999", 10);

  const scanSig = [mkt, sdVal, daysVal, yrsCount, cycle, minMc, maxShift, recMode, volMode, maxMiss].join("|");
  if(!forceRescan){
    try{
      const savedSig = sessionStorage.getItem("seasonax_last_scr_sig_v5");
      const savedArr = JSON.parse(sessionStorage.getItem("seasonax_last_scr_results_v5") || "null");
      if(savedSig === scanSig && Array.isArray(savedArr) && savedArr.length > 0){
        st.scrResults = savedArr;
        renderScreenerTable();
        return;
      }
    }catch(e){}
  }

  st.scrScanning = true;
  st.scrStopFlag = false;
  st.scrPage = 1;

  const btn = document.getElementById("btnRunScr");
  const progBar = document.getElementById("scrProgBar");
  const progFill = document.getElementById("scrProgFill");
  const badge = document.getElementById("statusBadge");
  const countLbl = document.getElementById("scrCountLbl");

  if(btn){ btn.textContent = "⏹ Stop Scan"; btn.style.background = "#e0483e"; }
  if(progBar) progBar.style.display = "block";
  if(progFill) progFill.style.width = "5%";
  if(countLbl) countLbl.textContent = "⏳ Pregătesc bazele de date...";
  await yieldFrame();

  await ensureRequiredDatabasesForMarket(mkt, minMc, countLbl);
  if(st.scrStopFlag){ st.scrScanning = false; return; }

  hydrateSymbolOnDemand("EUR/USD");

  const parts = sdVal.split("-").map(Number);
  const baseSDoy = dateToDoy(parts[0]||2027, parts[1]||1, parts[2]||1);
  const [minD, maxD] = daysVal.split("-").map(Number);

  const universe = getScreenerUniverse();
  const totalUniv = universe.length;

  st.scrResults = [];
  const seenSyms = new Set();
  const CHUNK_SIZE = 10;

  for(let start = 0; start < totalUniv; start += CHUNK_SIZE){
    if(st.scrStopFlag) break;
    const end = Math.min(totalUniv, start + CHUNK_SIZE);

    if(countLbl){
      countLbl.textContent = "⏳ Scanez " + end + " / " + totalUniv + " companii (" + st.scrResults.length + " găsite)...";
    }

    for(let i = start; i < end; i++){
      const it = universe[i];
      if(!it || !it.s) continue;
      const normSym = it.s.trim().toUpperCase();
      if(seenSyms.has(normSym)) continue;
      seenSyms.add(normSym);

      if(minMc > 1){
        const mcVal = getSymbolMarketCap(it.s);
        if(mcVal <= 0 || mcVal < minMc) continue;
      }

      hydrateSymbolOnDemand(it.s);
      if(hasAnyCache(it.s)){
        const res = evaluateSymbol(it, st.cache[it.s], baseSDoy, minD, maxD, yrsCount, cycle, "long", sdVal, maxShift);
        if(res) st.scrResults.push(res);
      }
    }

    if(progFill) progFill.style.width = Math.round((end / Math.max(1, totalUniv)) * 100) + "%";
    await yieldFrame();
  }

  deduplicateScreenerResults();
  renderScreenerTable();
  saveLastScreenerResults(scanSig);

  st.scrScanning = false;
  if(btn){ btn.textContent = "Scan Market"; btn.style.background = "#009bb0"; }
  if(progBar) progBar.style.display = "none";
  if(badge){
    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = "✅ Screener: " + st.scrResults.length + " simboluri scanate";
    refreshBadgeWithActionStatus();
  }
}
