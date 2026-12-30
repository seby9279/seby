var PRIORITY_SYMS = ["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","BRK.B","LLY","AVGO","JPM","V","UNH","XOM","MA","COST","HD","PG","JNJ","WMT","NFLX","BAC","CRM","ORCL","CVX","AMD","KO","PEP","MRK","TMO","ADBE","ACN","MCD","DIS","ABT","CSCO","WFC","INTC","QCOM","IBM","CAT","GE","VZ","AMGN","TXN","PM","NEE","UNP","RTX","SPGI","HON","LOW","INTU","COP","BKNG","AXP","SYK","BLK","T","ELV","PFE","DE","LMT","BA","GS","MDT","ADI","C","TJX","VRTX","GILD","MMC","CB","SBUX","ADP","AMT","CI","BMY","REGN","MO","SO","ZTS","BSX","DUK","BDX","SLB","CME","EOG","ITW","CL","NOC","MU","PYPL","AON","SNPS","CDNS","SHW","ICE","CSX","MCK"];

var LAST_DB_ACTION_UPDATE_KEY = "seasonax_last_db_action_update_v4";
var DB_ACTION_NEXT_CHECK_KEY = "seasonax_db_action_next_check_v2";
var DB_ACTION_RETRY_15M_MS = 15 * 60 * 1000;
var DB_ACTION_OK_24H_MS = 24 * 60 * 60 * 1000;

function formatActionTimestampRo(isoStr){
  if(!isoStr) return "";
  const dt = new Date(isoStr);
  if(isNaN(dt.getTime())) return "";
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const yyyy = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, "0");
  const min = String(dt.getMinutes()).padStart(2, "0");
  return dd + "." + mm + "." + yyyy + " " + hh + ":" + min;
}

function getGhRepoAndToken(){
  let repo = "seby9279/seby";
  let token = "";
  try{
    const cfg = JSON.parse(localStorage.getItem("seasonax_4y_gh_cfg_v1") || "null");
    if(cfg && cfg.repo) repo = cfg.repo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
    if(cfg && cfg.token) token = cfg.token.trim();
  }catch(e){}
  if(!token){
    try{
      const alt = localStorage.getItem("gh_pat_token") || localStorage.getItem("github_token") || "";
      if(alt) token = alt.trim();
    }catch(e){}
  }
  return { repo, token };
}

function promptSaveGhActionToken(){
  const cur = getGhRepoAndToken();
  const val = window.prompt(
    "Introdu GitHub Personal Access Token (cu permisiunile 'repo' și 'workflow') pentru auto-repornirea workflow-ului când eșuează:",
    cur.token || ""
  );
  if(val === null) return;
  const clean = val.trim();
  try{
    const prev = JSON.parse(localStorage.getItem("seasonax_4y_gh_cfg_v1") || "{}") || {};
    prev.repo = cur.repo || "seby9279/seby";
    prev.token = clean;
    localStorage.setItem("seasonax_4y_gh_cfg_v1", JSON.stringify(prev));
  }catch(e){}
  checkAndEnsureDbWorkflowUpdate(true);
}

function getCachedDbActionStatusStr(){
  if(window._lastDbActionStatusStr) return window._lastDbActionStatusStr;
  try{
    const saved = localStorage.getItem(LAST_DB_ACTION_UPDATE_KEY);
    if(saved){
      window._lastDbActionStatusStr = saved;
      return saved;
    }
  }catch(e){}
  return "";
}

function setDbActionStatusStr(txt){
  window._lastDbActionStatusStr = txt;
  try{
    if(txt) localStorage.setItem(LAST_DB_ACTION_UPDATE_KEY, txt);
  }catch(e){}
  refreshBadgeWithActionStatus();
}

function refreshBadgeWithActionStatus(){
  const badge = document.getElementById("statusBadge");
  const statusStr = getCachedDbActionStatusStr();
  if(!badge || !statusStr) return;

  let baseTxt = badge.textContent || "";
  const markerIdx = baseTxt.indexOf(" • 🕒");
  if(markerIdx !== -1) baseTxt = baseTxt.slice(0, markerIdx);
  const markerIdx2 = baseTxt.indexOf(" • ⚠️");
  if(markerIdx2 !== -1) baseTxt = baseTxt.slice(0, markerIdx2);
  const markerIdx3 = baseTxt.indexOf(" • ⏳");
  if(markerIdx3 !== -1) baseTxt = baseTxt.slice(0, markerIdx3);

  if(baseTxt.includes("Screener:") || baseTxt.includes("Screener Pregătit") || baseTxt.includes("DB Online:")){
    badge.innerHTML = baseTxt + " " + statusStr;
  }
}

function initBadgeActionUpdateObserver(){
  if(window._badgeActionObserverSet) return;
  const badge = document.getElementById("statusBadge");
  if(!badge) return;
  window._badgeActionObserverSet = true;
  const obs = new MutationObserver(() => {
    const cur = badge.textContent || "";
    const statusStr = getCachedDbActionStatusStr();
    if(statusStr && !cur.includes("DB Update:") && !cur.includes("Auto-Update") && !cur.includes("DB Update în curs")){
      refreshBadgeWithActionStatus();
    }
  });
  obs.observe(badge, { childList: true, characterData: true, subtree: true });
  refreshBadgeWithActionStatus();
}

function scheduleNextDbActionCheck(delayMs){
  if(window._dbActionTimer) clearTimeout(window._dbActionTimer);
  try{
    localStorage.setItem(DB_ACTION_NEXT_CHECK_KEY, String(Date.now() + delayMs));
  }catch(e){}
  window._dbActionTimer = setTimeout(() => {
    checkAndEnsureDbWorkflowUpdate(true);
  }, delayMs);
}

async function ghFetchWithFallback(url, token){
  const baseHeaders = { "Accept": "application/vnd.github+json" };
  if(token){
    try{
      const rAuth = await fetch(url, {
        headers: Object.assign({ "Authorization": "Bearer " + token }, baseHeaders),
        cache: "no-store"
      });
      if(rAuth && rAuth.ok) return rAuth;
    }catch(e){}
  }
  return fetch(url, { headers: baseHeaders, cache: "no-store" });
}

async function triggerDbWorkflowDispatch(baseApi, workflowIdOrFile, token){
  if(!token) return { ok: false, reason: "no_token" };
  try{
    const dispUrl = baseApi + "/workflows/" + workflowIdOrFile + "/dispatches";
    const res = await fetch(dispUrl, {
      method: "POST",
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + token,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ ref: "main" })
    });
    if(res && (res.status === 204 || res.ok)){
      return { ok: true };
    }
    return { ok: false, reason: "http_" + (res ? res.status : "err") };
  }catch(e){
    return { ok: false, reason: "network" };
  }
}

async function checkAndEnsureDbWorkflowUpdate(forceCheck){
  const { repo, token } = getGhRepoAndToken();

  if(!forceCheck){
    try{
      const nextTs = Number(localStorage.getItem(DB_ACTION_NEXT_CHECK_KEY) || "0");
      const cached = getCachedDbActionStatusStr();
      if(cached && nextTs > Date.now()){
        refreshBadgeWithActionStatus();
        scheduleNextDbActionCheck(nextTs - Date.now());
        return cached;
      }
    }catch(e){}
  }

  const baseApi = ["https://api", "github", "com"].join(".") + "/repos/" + repo + "/actions";

  try{
    let dbWf = null;
    const wfRes = await ghFetchWithFallback(baseApi + "/workflows?t=" + Date.now(), token);
    if(wfRes && wfRes.ok){
      const wfData = await wfRes.json();
      const workflows = wfData && Array.isArray(wfData.workflows) ? wfData.workflows : [];
      dbWf = workflows.find(w => {
        const nm = String(w.name || "").toLowerCase();
        const pt = String(w.path || "").toLowerCase();
        if(nm.includes("pages") || pt.includes("pages")) return false;
        return nm.includes("yahoo") || nm.includes("db") || nm.includes("update") || pt.includes(".github/workflows/");
      }) || null;
    }

    const runsEndpoint = (dbWf && dbWf.id)
      ? (baseApi + "/workflows/" + dbWf.id + "/runs?per_page=10&t=" + Date.now())
      : (baseApi + "/runs?per_page=25&t=" + Date.now());

    const rRes = await ghFetchWithFallback(runsEndpoint, token);
    if(!rRes || !rRes.ok){
      setDbActionStatusStr('• ⚠️ GitHub API indisponibil (recheck 15m)');
      scheduleNextDbActionCheck(DB_ACTION_RETRY_15M_MS);
      return "";
    }

    const rData = await rRes.json();
    let runs = rData && Array.isArray(rData.workflow_runs) ? rData.workflow_runs : [];
    if(!dbWf){
      runs = runs.filter(r => {
        const wName = String(r.name || r.display_title || "").toLowerCase();
        const wPath = String(r.path || "").toLowerCase();
        if(wName.includes("pages") || wPath.includes("pages")) return false;
        return true;
      });
    }

    const latestRun = runs[0] || null;
    const lastSuccessRun = runs.find(r => r.status === "completed" && r.conclusion === "success") || null;
    const lastOkTime = lastSuccessRun
      ? formatActionTimestampRo(lastSuccessRun.updated_at || lastSuccessRun.run_started_at || lastSuccessRun.created_at)
      : "";

    if(latestRun && latestRun.status === "completed" && latestRun.conclusion === "success"){
      const okStr = lastOkTime || formatActionTimestampRo(latestRun.updated_at || latestRun.created_at);
      setDbActionStatusStr('• 🕒 DB Update: <b>' + okStr + '</b> ✅');
      scheduleNextDbActionCheck(DB_ACTION_OK_24H_MS);
      return okStr;
    }

    if(latestRun && (latestRun.status === "in_progress" || latestRun.status === "queued" || latestRun.status === "waiting")){
      const prevTxt = lastOkTime ? (' (ultimul OK: ' + lastOkTime + ')') : '';
      setDbActionStatusStr('• ⏳ DB Update în curs...' + prevTxt + ' (recheck 15m)');
      scheduleNextDbActionCheck(DB_ACTION_RETRY_15M_MS);
      return lastOkTime;
    }

    const wfTarget = (dbWf && dbWf.id) ? dbWf.id : (latestRun && latestRun.workflow_id ? latestRun.workflow_id : null);
    let dispRes = { ok: false, reason: "no_wf" };
    if(wfTarget){
      dispRes = await triggerDbWorkflowDispatch(baseApi, wfTarget, token);
    }

    const okNote = lastOkTime ? (' | Ultimul OK: ' + lastOkTime) : '';
    if(dispRes.ok){
      setDbActionStatusStr('• ⚠️ Ultimul update eșuat → 🔄 <b>Auto-Update Pornit</b> (recheck 15m)' + okNote);
    } else {
      setDbActionStatusStr(
        '• ⚠️ Ultimul update eșuat' + okNote +
        ' <button type="button" onclick="event.stopPropagation();promptSaveGhActionToken()" style="margin-left:4px;padding:1px 6px;font-size:10px;font-weight:700;border:1px solid #b45309;background:#fffbeb;color:#92400e;border-radius:3px;cursor:pointer">🔑 Setează Token Auto-Run</button>'
      );
    }
    scheduleNextDbActionCheck(DB_ACTION_RETRY_15M_MS);
    return lastOkTime;
  }catch(e){
    scheduleNextDbActionCheck(DB_ACTION_RETRY_15M_MS);
    return getCachedDbActionStatusStr();
  }
}

async function fetchLastSuccessfulDbActionUpdate(){
  return checkAndEnsureDbWorkflowUpdate(true);
}

setTimeout(() => {
  initBadgeActionUpdateObserver();
  checkAndEnsureDbWorkflowUpdate(true);
}, 200);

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
    const isUs = (x.sec && x.sec.startsWith("US")) || (!x.s.includes(".") && !x.s.includes("/"));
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
      opts.push('<option value="' + it.s + '">' + (it.n || it.s) + ' (' + (it.sec || "") + ')</option>');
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
  if(!hydrateSymbolOnDemand(targetSym) && typeof window.ensureIntlDbLoaded === "function"){
    await window.ensureIntlDbLoaded();
    hydrateSymbolOnDemand(targetSym);
  }
  switchView("chart");
  loadLive(targetSym);
}

function getSymbolMarketCap(sym){
  if(st.cache && st.cache[sym] && st.cache[sym].mc > 0) return st.cache[sym].mc;
  if(typeof SP500_PRELOADED_DB !== "undefined" && SP500_PRELOADED_DB[sym] && SP500_PRELOADED_DB[sym].mc > 0) return Number(SP500_PRELOADED_DB[sym].mc);
  if(typeof INTL_PRELOADED_DB !== "undefined" && INTL_PRELOADED_DB[sym] && INTL_PRELOADED_DB[sym].mc > 0) return Number(INTL_PRELOADED_DB[sym].mc);
  if(typeof EU600_PRELOADED_DB !== "undefined" && EU600_PRELOADED_DB[sym] && EU600_PRELOADED_DB[sym].mc > 0) return Number(EU600_PRELOADED_DB[sym].mc);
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
      usExtra.forEach(x => { if(!seen.has(x.s)){ resultList.push(x); seen.add(x.s); } });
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
    runScreener();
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
  const sign = 1;
  const off = yrOffset || 0;
  const trades = [];

  for(let k = 0; k < yrsList.length; k++){
    const yr = yrsList[k] + off;
    const arr = pack.byYr[yr];
    if(!arr || !arr.length) continue;

    let sIdx = -1;
    for(let i = 0; i < arr.length; i++){
      if(arr[i].doy >= sDoy){ sIdx = i; break; }
    }

    if(eDoy >= sDoy){
      if(sIdx === -1) continue;
      const sPt = arr[sIdx];
      let eIdx = -1;
      for(let i = sIdx; i < arr.length; i++){
        if(arr[i].doy >= eDoy){ eIdx = i; break; }
      }
      if(eIdx === -1) eIdx = arr.length - 1;
      if(eIdx <= sIdx) continue;
      const ePt = arr[eIdx];
      const rawPct = ((ePt.c - sPt.c) / sPt.c) * 100 * sign;
      let mxR = 0, mxD = 0;
      for(let j = sIdx; j <= eIdx; j++){
        const mv = ((arr[j].c - sPt.c) / sPt.c) * 100 * sign;
        if(mv > mxR) mxR = mv;
        if(mv < mxD) mxD = mv;
      }
      trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
    } else {
      const nextArr = pack.byYr[yr + 1];
      if(!nextArr || !nextArr.length) continue;
      let eIdxNext = -1;
      for(let i = 0; i < nextArr.length; i++){
        if(nextArr[i].doy >= eDoy){ eIdxNext = i; break; }
      }
      if(eIdxNext === -1) eIdxNext = nextArr.length - 1;

      if(sIdx === -1){
        if(sDoy < 350 || eIdxNext < 1) continue;
        const sPt = nextArr[0];
        const ePt = nextArr[eIdxNext];
        const rawPct = ((ePt.c - sPt.c) / sPt.c) * 100 * sign;
        let mxR = 0, mxD = 0;
        for(let j = 0; j <= eIdxNext; j++){
          const mv = ((nextArr[j].c - sPt.c) / sPt.c) * 100 * sign;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
      } else {
        const sPt = arr[sIdx];
        const ePt = nextArr[eIdxNext];
        const rawPct = ((ePt.c - sPt.c) / sPt.c) * 100 * sign;
        let mxR = 0, mxD = 0;
        for(let j = sIdx; j < arr.length; j++){
          const mv = ((arr[j].c - sPt.c) / sPt.c) * 100 * sign;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        for(let j = 0; j <= eIdxNext; j++){
          const mv = ((nextArr[j].c - sPt.c) / sPt.c) * 100 * sign;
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
    if(allTrades[idx].pct > 0){
      wPos += wRec;
      winCnt++;
    }
  }

  const rawProb = wSumTotal > 0 ? (wPos / wSumTotal) * 100 : 0;
  const rOdds = ((rawProb * totalYrs + 50 * 2) / (totalYrs + 2));

  let hitCountSx = 0, hitCount4y = 0, hitCountComb = 0, evalCount = 0;
  for(let idx = 1; idx < totalYrs; idx++){
    const priorTrades = allTrades.slice(0, idx);
    const cur = allTrades[idx];

    const pastSxAvgPct = priorTrades.reduce((a, b) => a + b.pct, 0) / priorTrades.length;
    const pastSxTargetLevel = pastSxAvgPct * 0.75;
    const hitSx = pastSxTargetLevel >= 0
      ? (cur.rise >= pastSxTargetLevel || cur.pct >= pastSxTargetLevel)
      : (cur.pct >= pastSxTargetLevel);

    const { quantRet: pastQAvgPct } = compute4YAlphaSliceScr(priorTrades, recMode, volMode);
    const pastTargetLevel = pastQAvgPct * 0.75;
    const hit4y = pastTargetLevel >= 0
      ? (cur.rise >= pastTargetLevel || cur.pct >= pastTargetLevel)
      : (cur.pct >= pastTargetLevel);

    const pastCombAvgPct = (pastSxAvgPct + pastQAvgPct) / 2;
    const pastCombTargetLevel = pastCombAvgPct * 0.75;
    const hitComb = pastCombTargetLevel >= 0
      ? (cur.rise >= pastCombTargetLevel || cur.pct >= pastCombTargetLevel)
      : (cur.pct >= pastCombTargetLevel);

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

function getSelectedYearsWindow(allYrs, yrsCount, cycle, wrapsYear){
  let sorted = [...allYrs].sort((a, b) => a - b);
  if(wrapsYear && sorted.length > 1){
    const lastYr = sorted[sorted.length - 1];
    if(!sorted.includes(lastYr + 1)){
      sorted = sorted.slice(0, -1);
    }
  }
  let sliceYrs = sorted;
  if(yrsCount && yrsCount < 90 && sorted.length > 0){
    const maxYr = sorted[sorted.length - 1];
    const minYr = maxYr - yrsCount + 1;
    sliceYrs = sorted.filter(y => y >= minYr);
  }
  if(cycle && cycle !== "all"){
    sliceYrs = sliceYrs.filter(y => matchesElectionCycle(y, cycle));
  }
  return sliceYrs;
}

function evaluateSymbol(item, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir, refDateStr, maxShift){
  if(!pack || !pack.byYr) return null;
  const allAvailYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y] && pack.byYr[y].length > 0).sort((a,b)=>a-b);
  if(allAvailYrs.length < 2) return null;

  const fast = getFastDayTables(pack);
  const sign = 1;
  const shiftRange = (maxShift !== undefined && maxShift !== null && !isNaN(maxShift)) ? Number(maxShift) : 0;

  let best = null;
  for(let shift = -shiftRange; shift <= shiftRange; shift++){
    const sDoy = (baseSDoy + shift + 365) % 365;
    const yrOffset = 0;

    for(let dur = minD; dur <= maxD; dur++){
      const eDoy = (sDoy + dur) % 365;
      const wrapsYear = eDoy < sDoy;
      const sliceYrs = getSelectedYearsWindow(allAvailYrs, yrsCount, cycle, wrapsYear);
      if(sliceYrs.length < 2) continue;

      let sum = 0, wins = 0, cnt = 0;

      for(let k = 0; k < sliceYrs.length; k++){
        const yr = sliceYrs[k] + yrOffset;
        const tCur = fast[yr];
        if(!tCur) continue;
        let sP = 0, eP = 0;

        if(!wrapsYear){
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
        best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, yrOffset, sliceYrs };
      }
    }
  }
  if(!best) return null;

  const bestTrades = extractExactTrades(pack, best.sliceYrs, best.sDoy, best.eDoy, "long", best.yrOffset);
  if(bestTrades.length < 2) return null;

  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";
  const alpha = calcAlphaMetricsFromTrades(bestTrades, recMode, volMode);

  const exactAvgRet = bestTrades.reduce((a, b) => a + b.pct, 0) / bestTrades.length;
  const exactWins = bestTrades.filter(t => t.pct > 0).length;
  const exactWinPct = (exactWins / bestTrades.length) * 100;

  let worstDropPct = 0;
  let sumDropPct = 0;
  for(let i = 0; i < bestTrades.length; i++){
    const dAbs = Math.abs(Math.min(0, bestTrades[i].drop || 0));
    if(dAbs > worstDropPct) worstDropPct = dAbs;
    sumDropPct += dAbs;
  }
  const avgDropPct = bestTrades.length > 0 ? (sumDropPct / bestTrades.length) : 0;

  const wLen = ((best.eDoy - best.sDoy + 365) % 365) + 1;
  const annRet = (Math.pow(Math.max(0.01, 1 + exactAvgRet / 100), 365 / Math.max(1, wLen)) - 1) * 100;
  const avgTarget = (exactAvgRet + alpha.quantRet) / 2;

  const lastPriceUsd = getLatestCloseFromPack(pack);
  hydrateSymbolOnDemand("EUR/USD");
  const tp = (typeof computeUnifiedTargetPrices === "function")
    ? computeUnifiedTargetPrices(lastPriceUsd, avgTarget, "long")
    : (() => {
        const rate = getUsdToEurRate();
        const mult = 1 + avgTarget / 100;
        const targetUsd = lastPriceUsd > 0 ? Math.max(0, lastPriceUsd * mult) : 0;
        return { curUsd: lastPriceUsd, curEur: lastPriceUsd * rate, targetUsd, targetEur: targetUsd * rate };
      })();

  const marketCapB = getSymbolMarketCap(item.s);

  return {
    sym: item.s,
    name: item.n || item.s,
    sec: item.sec || "",
    marketCapB,
    availYrsCount: allAvailYrs.length,
    sDoy: best.sDoy,
    eDoy: best.eDoy,
    sStr: doyToStr(best.sDoy),
    eStr: doyToStr(best.eDoy),
    days: best.dur,
    months: best.dur / 30.4375,
    avgRet: exactAvgRet,
    annRet,
    winPct: exactWinPct,
    wins: exactWins,
    cnt: bestTrades.length,
    dir: "long",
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

function validateCandidateWithChartEngine(cand){
  if(typeof extractSeasonaxWindow !== "function" || typeof compute4YAlphaFromSlice !== "function"){
    return cand;
  }
  const pack = st.cache && st.cache[cand.sym];
  if(!pack || !pack.byYr) return cand;

  const prevByYear = st.byYear;
  const prevDir = st.dir;

  try{
    st.byYear = pack.byYr;
    st.dir = "long";

    const allAvailYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y] && pack.byYr[y].length > 0).sort((a, b) => a - b);
    const wrapsYear = cand.eDoy < cand.sDoy;
    const sliceYrs = getSelectedYearsWindow(allAvailYrs, cand.yrsCount, cand.cycle, wrapsYear);
    const recMode = document.getElementById("scrAcRec")?.value || "auto";
    const volMode = document.getElementById("scrAcVol")?.value || "on";
    const totalYrs = sliceYrs.length;

    const trades = [];
    sliceYrs.forEach((baseYr, yrIdx) => {
      const yr = baseYr + (cand.yrOffset || 0);
      const win = extractSeasonaxWindow(yr, cand.sDoy, cand.eDoy);
      if(!win) return;
      const { sPt, ePt, sub } = win;
      const rawPct = ((ePt.c - sPt.c) / sPt.c) * 100;
      let mxR = 0, mxD = 0;
      sub.forEach(p => {
        const mv = ((p.c - sPt.c) / sPt.c) * 100;
        if(mv > mxR) mxR = mv;
        if(mv < mxD) mxD = mv;
      });
      const decayRate = totalYrs <= 8 ? 0.35 : 0.08;
      const wRec = (recMode !== "off") ? Math.exp(-decayRate * (totalYrs - 1 - yrIdx)) : 1.0;
      trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD, wRec });
    });

    if(trades.length < 2) return cand;

    let hitCountComb = 0, hitCount4y = 0, hitCountSx = 0, evalCount = 0;
    trades.forEach((t, idx) => {
      if(idx === 0) return;
      const priorTrades = trades.slice(0, idx);
      const pastSxAvgPct = priorTrades.reduce((a, b) => a + b.pct, 0) / priorTrades.length;
      const pastSxTargetLevel = pastSxAvgPct * 0.75;
      const hitSx = pastSxTargetLevel >= 0 ? (t.rise >= pastSxTargetLevel || t.pct >= pastSxTargetLevel) : (t.pct >= pastSxTargetLevel);

      const { qAvgPct: pastQAvgPct } = compute4YAlphaFromSlice(priorTrades, recMode, volMode);
      const pastTargetLevel = pastQAvgPct * 0.75;
      const hit4y = pastTargetLevel >= 0 ? (t.rise >= pastTargetLevel || t.pct >= pastTargetLevel) : (t.pct >= pastTargetLevel);

      const pastCombAvgPct = (pastSxAvgPct + pastQAvgPct) / 2;
      const pastCombTargetLevel = pastCombAvgPct * 0.75;
      const hitComb = pastCombTargetLevel >= 0 ? (t.rise >= pastCombTargetLevel || t.pct >= pastCombTargetLevel) : (t.pct >= pastCombTargetLevel);

      evalCount++;
      if(hitSx) hitCountSx++;
      if(hit4y) hitCount4y++;
      if(hitComb) hitCountComb++;
    });

    cand.combHits = hitCountComb;
    cand.qHitHits = hitCount4y;
    cand.qHitTotal = evalCount;
    cand.sxHitRate = evalCount > 0 ? (hitCountSx / evalCount) * 100 : 0;
    cand.qHitRate = evalCount > 0 ? (hitCount4y / evalCount) * 100 : 0;
    cand.cnt = trades.length;
    cand.wins = trades.filter(t => t.pct > 0).length;
    cand.winPct = (cand.wins / trades.length) * 100;
  } finally {
    st.byYear = prevByYear;
    st.dir = prevDir;
  }

  return cand;
}

function deduplicateScreenerResults(){
  if(!Array.isArray(st.scrResults)) return;
  const seen = new Set();
  const clean = [];
  for(let i = 0; i < st.scrResults.length; i++){
    const r = st.scrResults[i];
    if(!r || !r.sym) continue;
    const key = String(r.sym).trim().toUpperCase();
    if(seen.has(key)) continue;
    seen.add(key);
    clean.push(r);
  }
  st.scrResults = clean;
}

function saveLastScreenerResults(){
  deduplicateScreenerResults();
  try{
    localStorage.setItem("seasonax_last_scr_results_v1", JSON.stringify(st.scrResults || []));
  }catch(e){}
}

async function runScreener(){
  if(st.scrScanning){
    st.scrStopFlag = true;
    st.scrScanning = false;
  }

  const sdEl = document.getElementById("scrStartDate");
  const daysEl = document.getElementById("scrDays");
  const yrsEl = document.getElementById("scrYears");
  const cycEl = document.getElementById("scrCycle");
  if(!sdEl || !daysEl || !yrsEl || !cycEl) return;

  const mkt = document.getElementById("scrMarket")?.value || "sp_eu";
  if((mkt === "sp_eu" || mkt === "sp500" || mkt === "ftse_all" || mkt === "ftse_intl" || mkt === "all") && typeof window.ensureIntlDbLoaded === "function"){
    await window.ensureIntlDbLoaded();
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

  const sdVal = sdEl.value || "2026-12-29";
  const parts = sdVal.split("-").map(Number);
  const baseSDoy = dateToDoy(parts[0]||2026, parts[1]||12, parts[2]||29);
  const [minD, maxD] = (daysEl.value || "5-30").split("-").map(Number);
  const yrsCount = parseInt(yrsEl.value || "40", 10);
  const cycle = cycEl.value || "mid";
  const dir = "long";
  const minMc = parseFloat(document.getElementById("scrMinMarketCap")?.value || "0");
  const maxShift = parseInt(document.getElementById("scrStartShift")?.value ?? "0", 10);

  const universe = getScreenerUniverse();
  const totalUniv = universe.length;

  if(btn){ btn.textContent = "⏹ Stop Scan"; btn.style.background = "#e0483e"; }
  if(progBar) progBar.style.display = "block";
  if(progFill) progFill.style.width = "5%";
  if(countLbl) countLbl.textContent = "⏳ Scanez " + totalUniv + " companii...";
  if(badge){
    badge.style.background = "#e0f2fe"; badge.style.color = "#0369a1";
    badge.textContent = "⏳ Scanez baza de date (0 / " + totalUniv + ")...";
  }
  await yieldFrame();

  st.scrResults = [];
  try{ localStorage.removeItem("seasonax_last_scr_results_v1"); }catch(e){}

  const seenSyms = new Set();
  const CHUNK_SIZE = 80;

  for(let start = 0; start < totalUniv; start += CHUNK_SIZE){
    if(st.scrStopFlag) break;
    const end = Math.min(totalUniv, start + CHUNK_SIZE);

    for(let i = start; i < end; i++){
      const it = universe[i];
      if(!it || !it.s) continue;

      const normSym = it.s.trim().toUpperCase();
      if(seenSyms.has(normSym)) continue;
      seenSyms.add(normSym);

      if(minMc > 10){
        const mcVal = getSymbolMarketCap(it.s);
        if(mcVal > 0 && mcVal < minMc) continue;
      }

      hydrateSymbolOnDemand(it.s);
      if(hasAnyCache(it.s)){
        const res = evaluateSymbol(it, st.cache[it.s], baseSDoy, minD, maxD, yrsCount, cycle, dir, sdVal, maxShift);
        if(res) st.scrResults.push(res);
      }
    }

    const pctDone = Math.round((end / Math.max(1, totalUniv)) * 100);
    if(progFill) progFill.style.width = pctDone + "%";
    if(countLbl) countLbl.textContent = "⏳ Scanez: " + end + " / " + totalUniv + " (" + pctDone + "%)...";
    await yieldFrame();
  }

  deduplicateScreenerResults();

  if(typeof getFilteredScreenerRows === "function"){
    const preFiltered = getFilteredScreenerRows();
    preFiltered.forEach(cand => validateCandidateWithChartEngine(cand));
  }

  renderScreenerTable();
  saveLastScreenerResults();

  await checkAndEnsureDbWorkflowUpdate(true);

  st.scrScanning = false;
  if(btn){ btn.textContent = "Scan Market"; btn.style.background = "#009bb0"; }
  if(progBar) progBar.style.display = "none";
  if(badge){
    if(st.scrStopFlag){
      badge.style.background = "#fef3c7"; badge.style.color = "#92400e";
      badge.textContent = "⏹ Scanare oprită (" + st.scrResults.length + " companii scanate).";
    } else if(st.scrResults.length === 0){
      badge.style.background = "#fef3c7"; badge.style.color = "#92400e";
      badge.textContent = "⚠️ 0 simboluri în DB pentru această piață. Rulează 'Run workflow' în GitHub Actions!";
    } else {
      badge.style.background = "#dcfce7"; badge.style.color = "#166534";
      badge.textContent = "✅ Screener: " + st.scrResults.length + " simboluri scanate din DB (" + totalUniv + " univers)";
    }
    refreshBadgeWithActionStatus();
  }
}
