var PRIORITY_SYMS = ["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","BRK.B","LLY","AVGO","JPM","V","UNH","XOM","MA","COST","HD","PG","JNJ","WMT","NFLX","BAC","CRM","ORCL","CVX","AMD","KO","PEP","MRK","TMO","ADBE","ACN","MCD","DIS","ABT","CSCO","WFC","INTC","QCOM","IBM","CAT","GE","VZ","AMGN","TXN","PM","NEE","UNP","RTX","SPGI","HON","LOW","INTU","COP","BKNG","AXP","SYK","BLK","T","ELV","PFE","DE","LMT","BA","GS","MDT","ADI","C","TJX","VRTX","GILD","MMC","CB","SBUX","ADP","AMT","CI","BMY","REGN","MO","SO","ZTS","BSX","DUK","BDX","SLB","CME","EOG","ITW","CL","NOC","MU","PYPL","AON","SNPS","CDNS","SHW","ICE","CSX","MCK"];

var LAST_DB_ACTION_UPDATE_KEY = "seasonax_last_db_action_update_v4";
var DB_ACTION_NEXT_CHECK_KEY = "seasonax_db_action_next_check_v2";
var DB_ACTION_RETRY_15M_MS = 15 * 60 * 1000;
var DB_ACTION_OK_24H_MS = 24 * 60 * 60 * 1000;
var _activeScreenerScanToken = 0;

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
  const m1 = baseTxt.indexOf(" • 🕒");
  if(m1 !== -1) baseTxt = baseTxt.slice(0, m1);
  const m2 = baseTxt.indexOf(" • ⚠️");
  if(m2 !== -1) baseTxt = baseTxt.slice(0, m2);
  const m3 = baseTxt.indexOf(" • ⏳");
  if(m3 !== -1) baseTxt = baseTxt.slice(0, m3);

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
  try{ localStorage.setItem(DB_ACTION_NEXT_CHECK_KEY, String(Date.now() + delayMs)); }catch(e){}
  window._dbActionTimer = setTimeout(() => { checkAndEnsureDbWorkflowUpdate(true); }, delayMs);
}

async function ghFetchWithFallback(url, token){
  const baseHeaders = { "Accept": "application/vnd.github+json" };
  if(token){
    try{
      const rAuth = await fetch(url, { headers: Object.assign({ "Authorization": "Bearer " + token }, baseHeaders), cache: "no-store" });
      if(rAuth && rAuth.ok) return rAuth;
    }catch(e){}
  }
  return fetch(url, { headers: baseHeaders, cache: "no-store" });
}

async function triggerDbWorkflowDispatch(baseApi, workflowIdOrFile, token){
  if(!token) return { ok: false, reason: "no_token" };
  try{
    const res = await fetch(baseApi + "/workflows/" + workflowIdOrFile + "/dispatches", {
      method: "POST",
      headers: { "Accept": "application/vnd.github+json", "Authorization": "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ ref: "main" })
    });
    return (res && (res.status === 204 || res.ok)) ? { ok: true } : { ok: false, reason: "http_" + (res ? res.status : "err") };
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
    const rRes = await ghFetchWithFallback(baseApi + "/runs?per_page=15&t=" + Date.now(), token);
    if(!rRes || !rRes.ok){
      scheduleNextDbActionCheck(DB_ACTION_RETRY_15M_MS);
      return getCachedDbActionStatusStr();
    }

    const rData = await rRes.json();
    const runs = (rData && Array.isArray(rData.workflow_runs) ? rData.workflow_runs : []).filter(r => {
      const wName = String(r.name || r.display_title || "").toLowerCase();
      const wPath = String(r.path || "").toLowerCase();
      return !wName.includes("pages") && !wPath.includes("pages");
    });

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

    const wfTarget = latestRun && latestRun.workflow_id ? latestRun.workflow_id : null;
    const dispRes = wfTarget ? await triggerDbWorkflowDispatch(baseApi, wfTarget, token) : { ok: false };
    const okNote = lastOkTime ? (' | Ultimul OK: ' + lastOkTime) : '';
    if(dispRes.ok){
      setDbActionStatusStr('• ⚠️ Ultimul update eșuat → 🔄 <b>Auto-Update Pornit</b> (recheck 15m)' + okNote);
    } else {
      setDbActionStatusStr(
        '• ⚠️ Ultimul update eșuat' + okNote +
        ' <button type="button" onclick="event.stopPropagation();promptSaveGhActionToken()" style="margin-left:4px;padding:1px 6px;font-size:10px;font-weight:700;border:1px solid #b45309;background:#fffbeb;color:#92400e;border-radius:3px;cursor:pointer">🔑 Token Auto-Run</button>'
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
  return checkAndEnsureDbWorkflowUpdate(false);
}

setTimeout(() => {
  initBadgeActionUpdateObserver();
  checkAndEnsureDbWorkflowUpdate(false);
}, 1500);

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
  for(let i = 0; i < base.length; i++){
    if(!seen.has(base[i].s)){ seen.add(base[i].s); merged.push(base[i]); }
  }
  for(let i = 0; i < intlAll.length && merged.length < 510; i++){
    const x = intlAll[i];
    const isUs = (x.sec && x.sec.startsWith("US")) || (!x.s.includes(".") && !x.s.includes("/"));
    if(isUs && !seen.has(x.s)){ seen.add(x.s); merged.push(x); }
  }
  return merged;
}

const DOY_STR_CACHE = new Array(365);
for(let i = 0; i < 365; i++){
  let d = i, m = 0;
  const md = [31,28,31,30,31,30,31,31,30,31,30,31];
  const mn = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  while(m < 11 && d >= md[m]){ d -= md[m]; m++; }
  DOY_STR_CACHE[i] = String(d + 1).padStart(2, "0") + " " + mn[m];
}

function parseRawDbEntry(sym, entry){
  try{
    if(!entry || !entry.y || typeof entry.y !== "object") return null;
    const byYr = {};
    const yrKeys = Object.keys(entry.y);
    const isEuCurr = (typeof isEuroNativeSymbol === "function") ? isEuroNativeSymbol(sym) : /\.(DE|PA|AS|MI|MC|HE|BR|VI|LS|IR)$/i.test(String(sym || ""));
    for(let k = 0; k < yrKeys.length; k++){
      const yrStr = yrKeys[k];
      const yr = Number(yrStr);
      if(!yr || isNaN(yr) || yr < 1920 || yr > 2040) continue;
      const rawStr = String(entry.y[yrStr] || "");
      if(!rawStr) continue;
      const tokens = rawStr.split("|");
      const pts = [];
      for(let j = 0; j < tokens.length; j++){
        const tok = tokens[j];
        const sep = tok.indexOf(":");
        if(sep === -1) continue;
        const d = Number(tok.slice(0, sep));
        const c = Number(tok.slice(sep + 1));
        if(c > 0 && isFinite(c) && d >= 0 && d < 365){
          pts.push({ doy: d, dt: DOY_STR_CACHE[d] + " " + yrStr, c });
        }
      }
      if(pts.length) byYr[yr] = pts;
    }
    const meta = Object.assign({ exchange: "Global", currency: isEuCurr ? "EUR" : "USD" }, entry.m || {});
    return { byYr, m: meta, meta, mc: Number(entry.mc) || 0, exch: meta.exchange || "Global", ts: entry.ts || Date.now() };
  }catch(e){
    return null;
  }
}

function hydrateSymbolOnDemand(sym){
  try{
    if(typeof st === "undefined" || !st.cache || !sym) return false;
    if(st.cache[sym] && st.cache[sym].byYr && Object.keys(st.cache[sym].byYr).length > 0){
      return true;
    }
    if(st.cache[sym] === false) return false;

    const isEuTicker = /\.(PA|DE|MI|ST|AS|L|SW|MC|CO|OL|HE|BR|VI|LS|IR)$/i.test(sym);
    const sources = isEuTicker
      ? [
          typeof MEGA_PRELOADED_DB !== "undefined" ? MEGA_PRELOADED_DB : null,
          typeof EU600_PRELOADED_DB !== "undefined" ? EU600_PRELOADED_DB : null,
          typeof SP500_PRELOADED_DB !== "undefined" ? SP500_PRELOADED_DB : null,
          typeof INTL_PRELOADED_DB !== "undefined" ? INTL_PRELOADED_DB : null
        ]
      : [
          typeof MEGA_PRELOADED_DB !== "undefined" ? MEGA_PRELOADED_DB : null,
          typeof SP500_PRELOADED_DB !== "undefined" ? SP500_PRELOADED_DB : null,
          typeof EU600_PRELOADED_DB !== "undefined" ? EU600_PRELOADED_DB : null,
          typeof INTL_PRELOADED_DB !== "undefined" ? INTL_PRELOADED_DB : null
        ];

    for(let i = 0; i < sources.length; i++){
      const db = sources[i];
      if(db && db[sym] && db[sym].y){
        const parsed = parseRawDbEntry(sym, db[sym]);
        if(parsed && Object.keys(parsed.byYr).length > 0){
          st.cache[sym] = parsed;
          return true;
        }
      }
    }
    if(typeof MEGA_PRELOADED_DB !== "undefined"){
      st.cache[sym] = false;
    }
    return false;
  }catch(e){
    return false;
  }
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
  const all = [...getSp500CleanList(), ...getEu600List(), ...getIntlList()];
  for(let i = 0; i < all.length; i++){
    const it = all[i];
    if(it && it.s && !seen.has(it.s)){
      seen.add(it.s);
      opts.push('<option value="' + it.s + '">' + (it.n || it.s) + ' (' + (it.sec || "") + ')</option>');
    }
  }
  dl.innerHTML = opts.join("");
  dl.dataset.ready = "1";
}

function getSymbolMarketCap(sym){
  if(st.cache && st.cache[sym] && st.cache[sym].mc > 0) return st.cache[sym].mc;
  if(typeof MEGA_PRELOADED_DB !== "undefined" && MEGA_PRELOADED_DB[sym] && MEGA_PRELOADED_DB[sym].mc > 0) return Number(MEGA_PRELOADED_DB[sym].mc);
  if(typeof SP500_PRELOADED_DB !== "undefined" && SP500_PRELOADED_DB[sym] && SP500_PRELOADED_DB[sym].mc > 0) return Number(SP500_PRELOADED_DB[sym].mc);
  if(typeof EU600_PRELOADED_DB !== "undefined" && EU600_PRELOADED_DB[sym] && EU600_PRELOADED_DB[sym].mc > 0) return Number(EU600_PRELOADED_DB[sym].mc);
  if(typeof INTL_PRELOADED_DB !== "undefined" && INTL_PRELOADED_DB[sym] && INTL_PRELOADED_DB[sym].mc > 0) return Number(INTL_PRELOADED_DB[sym].mc);
  return 0;
}

function getLatestCloseFromPack(pack){
  if(!pack || !pack.byYr) return 0;
  const yrs = Object.keys(pack.byYr).map(Number).sort((a, b) => b - a);
  for(let i = 0; i < yrs.length; i++){
    const arr = pack.byYr[yrs[i]];
    if(Array.isArray(arr) && arr.length > 0) return arr[arr.length - 1].c || 0;
  }
  return 0;
}

function getUsdToEurRate(){
  hydrateSymbolOnDemand("EUR/USD");
  const eurPack = st.cache && st.cache["EUR/USD"];
  const eurUsd = getLatestCloseFromPack(eurPack);
  return (eurUsd > 0.5 && eurUsd < 2.5) ? (1 / eurUsd) : 0.92;
}

function computeDualCurrencyPrices(sym, rawLastPrice, avgTargetPct, usdToEurRate){
  if(!rawLastPrice || rawLastPrice <= 0){
    return { lastUsd: 0, lastEur: 0, targetUsd: 0, targetEur: 0 };
  }
  const rate = (usdToEurRate > 0.3 && usdToEurRate < 2.5) ? usdToEurRate : 0.92;
  const eurToUsd = 1 / rate;
  const mult = Math.max(0, 1 + (avgTargetPct || 0) / 100);
  const isEuCurr = (typeof isEuroNativeSymbol === "function") ? isEuroNativeSymbol(sym) : /\.(DE|PA|AS|MI|MC|HE|BR|VI|LS|IR)$/i.test(String(sym || ""));

  if(isEuCurr){
    const lastEur = rawLastPrice;
    const lastUsd = lastEur * eurToUsd;
    return {
      lastUsd,
      lastEur,
      targetUsd: lastUsd * mult,
      targetEur: lastEur * mult
    };
  }
  const lastUsd = rawLastPrice;
  const lastEur = lastUsd * rate;
  return {
    lastUsd,
    lastEur,
    targetUsd: lastUsd * mult,
    targetEur: lastEur * mult
  };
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
    if(mkt === "top50") list = list.filter(x => PRIORITY_SYMS.slice(0, 50).includes(x.s));
    else if(mkt === "tech") list = list.filter(x => x.sec === "Information Technology" || x.sec === "tech");
    else if(mkt === "fin")  list = list.filter(x => x.sec === "Financials" || x.sec === "fin" || x.sec === "Real Estate");
    else if(mkt === "hc")   list = list.filter(x => x.sec === "Health Care" || x.sec === "hc");
    else if(mkt === "cons") list = list.filter(x => (x.sec && x.sec.includes("Consumer")) || x.sec === "cons");
    else if(mkt === "ind")  list = list.filter(x => x.sec === "Industrials" || x.sec === "Energy" || x.sec === "Materials" || x.sec === "Utilities" || x.sec === "ind");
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
    _activeScreenerScanToken++;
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
    if(!Array.isArray(arr) || !arr.length) continue;
    const nextC = new Float64Array(365);
    const nextIdx = new Int16Array(365);
    let ptr = 0;
    for(let d = 0; d < 365; d++){
      while(ptr < arr.length && arr[ptr].doy < d) ptr++;
      if(ptr < arr.length){ nextC[d] = arr[ptr].c; nextIdx[d] = ptr; }
      else { nextC[d] = arr[arr.length - 1].c; nextIdx[d] = arr.length - 1; }
    }
    tables[yr] = { arr, nextC, nextIdx, firstDoy: arr[0].doy, lastDoy: arr[arr.length - 1].doy };
  }
  pack._fastDays = tables;
  return tables;
}

function extractExactTrades(pack, yrsList, sDoy, eDoy, dir, yrOffset){
  const off = yrOffset || 0;
  const fast = getFastDayTables(pack);
  const trades = [];
  for(let k = 0; k < yrsList.length; k++){
    const yr = yrsList[k] + off;
    const tCur = fast[yr];
    if(!tCur) continue;
    const arr = tCur.arr;

    if(eDoy >= sDoy){
      if(sDoy > tCur.lastDoy) continue;
      const sIdx = tCur.nextIdx[sDoy];
      const eIdx = tCur.nextIdx[eDoy];
      if(eIdx <= sIdx || sIdx < 0 || eIdx >= arr.length) continue;
      const sC = arr[sIdx].c;
      const eC = arr[eIdx].c;
      if(!sC || sC <= 0) continue;
      const rawPct = ((eC - sC) / sC) * 100;
      let mxR = 0, mxD = 0;
      for(let j = sIdx; j <= eIdx; j++){
        const mv = ((arr[j].c - sC) / sC) * 100;
        if(mv > mxR) mxR = mv;
        if(mv < mxD) mxD = mv;
      }
      trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
    } else {
      const tNext = fast[yr + 1];
      if(!tNext) continue;
      const nextArr = tNext.arr;
      const eIdxNext = tNext.nextIdx[eDoy];

      if(sDoy > tCur.lastDoy){
        if(sDoy < 350 || eIdxNext < 1 || eIdxNext >= nextArr.length) continue;
        const sC = nextArr[0].c;
        const eC = nextArr[eIdxNext].c;
        if(!sC || sC <= 0) continue;
        const rawPct = ((eC - sC) / sC) * 100;
        let mxR = 0, mxD = 0;
        for(let j = 0; j <= eIdxNext; j++){
          const mv = ((nextArr[j].c - sC) / sC) * 100;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
      } else {
        const sIdx = tCur.nextIdx[sDoy];
        if(sIdx < 0 || sIdx >= arr.length || eIdxNext < 0 || eIdxNext >= nextArr.length) continue;
        const totalPts = (arr.length - sIdx) + (eIdxNext + 1);
        if(totalPts < 2) continue;
        const sC = arr[sIdx].c;
        const eC = nextArr[eIdxNext].c;
        if(!sC || sC <= 0) continue;
        const rawPct = ((eC - sC) / sC) * 100;
        let mxR = 0, mxD = 0;
        for(let j = sIdx; j < arr.length; j++){
          const mv = ((arr[j].c - sC) / sC) * 100;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        for(let j = 0; j <= eIdxNext; j++){
          const mv = ((nextArr[j].c - sC) / sC) * 100;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
      }
    }
  }
  return trades;
}

function compute4YAlphaSliceScr(sliceTrades, len, recMode, volMode){
  const m = len !== undefined ? len : sliceTrades.length;
  if(m === 0) return { quantRet: 0, volFactor: 1.0 };
  const decayRate = m <= 8 ? 0.35 : 0.08;
  let absSum = 0, absCnt = 0;
  for(let i = 0; i < m; i++){
    const a = Math.abs(sliceTrades[i].pct);
    if(a > 0.01){ absSum += a; absCnt++; }
  }
  const meanMove = absCnt ? (absSum / absCnt) : 1;
  let wSum = 0, wRealSum = 0, wVolSum = 0;
  for(let i = 0; i < m; i++){
    const age = m - 1 - i;
    const wRec = (recMode !== "off") ? Math.exp(-decayRate * age) : 1.0;
    const clampedRatio = Math.max(0.55, Math.min(1.65, meanMove > 0 ? Math.abs(sliceTrades[i].pct) / meanMove : 1));
    const vf = (volMode === "on") ? (1.0 + (clampedRatio - 1.0) * Math.exp(-0.18 * age)) : 1.0;
    wSum += wRec; wRealSum += sliceTrades[i].pct * wRec; wVolSum += vf * wRec;
  }
  const weightedRealAvg = wSum > 0 ? (wRealSum / wSum) : 0;
  const volFactor = wSum > 0 ? (wVolSum / wSum) : 1.0;
  return { quantRet: weightedRealAvg * volFactor, volFactor };
}

function calcAlphaMetricsFromTrades(allTrades, recMode, volMode, maxMissCap){
  const totalYrs = allTrades.length;
  if(!totalYrs) return { quantRet: 0, volFactor: 1, rOdds: 0, cyWins: 0, cyCnt: 0, sxHitRate: 0, sxHitHits: 0, qHitRate: 0, qHitHits: 0, combHits: 0, combMisses: 0, hitTotal: 0 };

  let hitCountSx = 0, hitCount4y = 0, hitCountComb = 0, missCountComb = 0, evalCount = 0;
  let runningSxSum = allTrades[0].pct;

  for(let idx = 1; idx < totalYrs; idx++){
    const cur = allTrades[idx];
    const pastSxAvgPct = runningSxSum / idx;
    const pastSxTgt = pastSxAvgPct * 0.75;
    const hitSx = pastSxTgt >= 0 ? (cur.rise >= pastSxTgt || cur.pct >= pastSxTgt) : (cur.pct >= pastSxTgt);

    const { quantRet: pastQAvgPct } = compute4YAlphaSliceScr(allTrades, idx, recMode, volMode);
    const pastQTgt = pastQAvgPct * 0.75;
    const hit4y = pastQTgt >= 0 ? (cur.rise >= pastQTgt || cur.pct >= pastQTgt) : (cur.pct >= pastQTgt);

    const pastCombTgt = ((pastSxAvgPct + pastQAvgPct) / 2) * 0.75;
    const hitComb = pastCombTgt >= 0 ? (cur.rise >= pastCombTgt || cur.pct >= pastCombTgt) : (cur.pct >= pastCombTgt);

    evalCount++;
    if(hitSx) hitCountSx++;
    if(hit4y) hitCount4y++;
    if(hitComb){
      hitCountComb++;
    } else {
      missCountComb++;
      if(maxMissCap !== undefined && missCountComb > maxMissCap){
        return { quantRet: 0, volFactor: 1, rOdds: 0, cyWins: 0, cyCnt: totalYrs, sxHitRate: 0, sxHitHits: 0, qHitRate: 0, qHitHits: 0, combHits: hitCountComb, combMisses: missCountComb, hitTotal: evalCount };
      }
    }
    runningSxSum += cur.pct;
  }

  const { quantRet, volFactor } = compute4YAlphaSliceScr(allTrades, totalYrs, recMode, volMode);
  const decayRate = totalYrs <= 8 ? 0.35 : 0.08;
  let wSumTotal = 0, wPos = 0, winCnt = 0;
  for(let idx = 0; idx < totalYrs; idx++){
    const wRec = (recMode !== "off") ? Math.exp(-decayRate * (totalYrs - 1 - idx)) : 1.0;
    wSumTotal += wRec;
    if(allTrades[idx].pct > 0){ wPos += wRec; winCnt++; }
  }
  const rawProb = wSumTotal > 0 ? (wPos / wSumTotal) * 100 : 0;
  const rOdds = ((rawProb * totalYrs + 50 * 2) / (totalYrs + 2));

  return {
    quantRet, volFactor, rOdds, cyWins: winCnt, cyCnt: totalYrs,
    sxHitRate: evalCount > 0 ? (hitCountSx / evalCount) * 100 : 0,
    sxHitHits: hitCountSx,
    qHitRate: evalCount > 0 ? (hitCount4y / evalCount) * 100 : 0,
    qHitHits: hitCount4y,
    combHits: hitCountComb,
    combMisses: missCountComb,
    hitTotal: evalCount
  };
}

function getSelectedYearsWindow(allYrs, yrsCount, cycle){
  let sliceYrs = [...allYrs];
  if(yrsCount && yrsCount < 90 && sliceYrs.length > 0){
    const minYr = sliceYrs[sliceYrs.length - 1] - yrsCount + 1;
    sliceYrs = sliceYrs.filter(y => y >= minYr);
  }
  if(cycle && cycle !== "all"){
    sliceYrs = sliceYrs.filter(y => matchesElectionCycle(y, cycle));
  }
  return sliceYrs;
}

function evaluateSymbol(item, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir, refDateStr, maxShift, scanOpts){
  try{
    if(!pack || !pack.byYr) return null;
    if(!pack._sortedYrs){
      pack._sortedYrs = Object.keys(pack.byYr).map(Number).filter(y => Array.isArray(pack.byYr[y]) && pack.byYr[y].length > 0).sort((a, b) => a - b);
    }
    const allAvailYrs = pack._sortedYrs;
    if(allAvailYrs.length < 2) return null;

    const fast = getFastDayTables(pack);
    const shiftRange = (maxShift !== undefined && maxShift !== null && !isNaN(maxShift)) ? Number(maxShift) : 0;
    const opts = scanOpts || {
      maxMissAllowed: parseInt(document.getElementById("scrCombHitStrict")?.value || "999", 10),
      recMode: document.getElementById("scrAcRec")?.value || "auto",
      volMode: document.getElementById("scrAcVol")?.value || "on",
      usdToEur: getUsdToEurRate()
    };

    const sliceYrs = getSelectedYearsWindow(allAvailYrs, yrsCount, cycle);
    if(sliceYrs.length < 2) return null;

    let best = null;
    const enforceMissCap = !isNaN(opts.maxMissAllowed) && opts.maxMissAllowed < 900;

    for(let shift = -shiftRange; shift <= shiftRange; shift++){
      const sDoy = (baseSDoy + shift + 365) % 365;
      for(let dur = minD; dur <= maxD; dur++){
        const eDoy = (sDoy + dur) % 365;
        const wrapsYear = eDoy < sDoy;

        let sum = 0, wins = 0, cnt = 0;
        for(let k = 0; k < sliceYrs.length; k++){
          const yr = sliceYrs[k];
          const tCur = fast[yr];
          if(!tCur) continue;
          let sP = 0, eP = 0;
          if(!wrapsYear){
            if(sDoy > tCur.lastDoy || tCur.nextIdx[eDoy] <= tCur.nextIdx[sDoy]) continue;
            sP = tCur.nextC[sDoy]; eP = tCur.nextC[eDoy];
          } else {
            const tNext = fast[yr + 1];
            if(!tNext) continue;
            eP = tNext.nextC[eDoy];
            if(sDoy > tCur.lastDoy){ if(sDoy < 350) continue; sP = tNext.arr[0].c; }
            else sP = tCur.nextC[sDoy];
          }
          if(!sP || sP <= 0) continue;
          const pct = ((eP - sP) / sP) * 100;
          sum += pct; if(pct > 0) wins++; cnt++;
        }
        if(cnt < 2) continue;
        const avgRet = sum / cnt;
        const winPct = (wins / cnt) * 100;
        const score = avgRet * Math.pow(winPct / 100, 1.5);

        if(best && score <= best.score) continue;

        if(enforceMissCap){
          const candTrades = extractExactTrades(pack, sliceYrs, sDoy, eDoy, "long", 0);
          if(candTrades.length < 2) continue;
          const candAlpha = calcAlphaMetricsFromTrades(candTrades, opts.recMode, opts.volMode, opts.maxMissAllowed);
          if(candAlpha.combMisses > opts.maxMissAllowed) continue;
          best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, sliceYrs, preTrades: candTrades, preAlpha: candAlpha };
        } else {
          best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, sliceYrs, preTrades: null, preAlpha: null };
        }
      }
    }
    if(!best) return null;

    const bestTrades = best.preTrades || extractExactTrades(pack, best.sliceYrs, best.sDoy, best.eDoy, "long", 0);
    if(bestTrades.length < 2) return null;

    const alpha = best.preAlpha || calcAlphaMetricsFromTrades(bestTrades, opts.recMode, opts.volMode);

    let sumPct = 0, exactWins = 0, worstDropPct = 0, sumDropPct = 0;
    for(let i = 0; i < bestTrades.length; i++){
      const t = bestTrades[i];
      sumPct += t.pct;
      if(t.pct > 0) exactWins++;
      const dAbs = Math.abs(Math.min(0, t.drop || 0));
      if(dAbs > worstDropPct) worstDropPct = dAbs;
      sumDropPct += dAbs;
    }
    const exactAvgRet = sumPct / bestTrades.length;
    const exactWinPct = (exactWins / bestTrades.length) * 100;
    const avgDropPct = sumDropPct / bestTrades.length;
    const wLen = ((best.eDoy - best.sDoy + 365) % 365) + 1;
    const annRet = (Math.pow(Math.max(0.01, 1 + exactAvgRet / 100), 365 / Math.max(1, wLen)) - 1) * 100;
    const avgTarget = (exactAvgRet + alpha.quantRet) / 2;

    const rawLastPrice = getLatestCloseFromPack(pack);
    const prices = computeDualCurrencyPrices(item.s, rawLastPrice, avgTarget, opts.usdToEur);

    return {
      sym: item.s, name: item.n || item.s, sec: item.sec || "", marketCapB: getSymbolMarketCap(item.s),
      availYrsCount: allAvailYrs.length, sDoy: best.sDoy, eDoy: best.eDoy, sStr: DOY_STR_CACHE[best.sDoy], eStr: DOY_STR_CACHE[best.eDoy],
      days: best.dur, months: best.dur / 30.4375, avgRet: exactAvgRet, annRet, winPct: exactWinPct, wins: exactWins,
      cnt: bestTrades.length, dir: "long", yrsCount, cycle, yrOffset: 0, refDate: refDateStr || "",
      quantRet: alpha.quantRet, avgTarget, worstDropPct, avgDropPct,
      targetPriceUsd: prices.targetUsd, targetPriceEur: prices.targetEur,
      lastPriceUsd: prices.lastUsd, lastPriceEur: prices.lastEur,
      volFactor: alpha.volFactor, rOdds: alpha.rOdds, sxHitRate: alpha.sxHitRate, sxHitHits: alpha.sxHitHits, qHitRate: alpha.qHitRate,
      qHitHits: alpha.qHitHits, combHits: alpha.combHits, combMisses: alpha.combMisses, qHitTotal: alpha.hitTotal, cyWins: alpha.cyWins, cyCnt: alpha.cyCnt
    };
  }catch(e){
    return null;
  } finally {
    if(pack && pack._fastDays) delete pack._fastDays;
  }
}

function yieldFrame(ms){ return new Promise(resolve => setTimeout(resolve, ms || 4)); }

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

async function ensureRequiredDatabasesForMarket(mkt, minMc){
  const tasks = [];
  if(typeof window.ensureMegaDbLoaded === "function"){
    tasks.push(window.ensureMegaDbLoaded());
  }
  const needSmallCaps = !minMc || minMc < 40;
  if(needSmallCaps && mkt !== "cached"){
    if(mkt !== "eu600" && typeof window.ensureSp500DbLoaded === "function"){
      tasks.push(window.ensureSp500DbLoaded());
    }
    if((mkt === "eu600" || mkt === "sp_eu" || mkt === "ftse_all" || mkt === "ftse_intl") && typeof window.ensureEuDbLoaded === "function"){
      tasks.push(window.ensureEuDbLoaded());
    }
  }
  if((mkt === "ftse_all" || mkt === "ftse_intl") && typeof window.ensureIntlDbLoaded === "function"){
    tasks.push(window.ensureIntlDbLoaded());
  }
  if(tasks.length > 0) await Promise.all(tasks);
}

async function runScreener(forceRescan){
  const myScanId = ++_activeScreenerScanToken;
  st.scrStopFlag = true;
  st.scrScanning = false;

  if(typeof renderFavoritesSection === "function"){
    try{ renderFavoritesSection(); }catch(e){}
  }

  const sdEl = document.getElementById("scrStartDate");
  const daysEl = document.getElementById("scrDays");
  const yrsEl = document.getElementById("scrYears");
  const cycEl = document.getElementById("scrCycle");
  if(!sdEl || !daysEl || !yrsEl || !cycEl) return;

  const mkt = document.getElementById("scrMarket")?.value || "sp_eu";
  const sdVal = sdEl.value || "2026-12-31";
  const daysVal = daysEl.value || "5-30";
  const yrsCount = parseInt(yrsEl.value || "40", 10);
  const cycle = cycEl.value || "mid";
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
        if(typeof renderScreenerTable === "function") renderScreenerTable();
        return;
      }
    }catch(e){}
  }

  const btn = document.getElementById("btnRunScr");
  const progBar = document.getElementById("scrProgBar");
  const progFill = document.getElementById("scrProgFill");
  const badge = document.getElementById("statusBadge");
  const countLbl = document.getElementById("scrCountLbl");

  st.scrScanning = true;
  st.scrStopFlag = false;
  st.scrPage = 1;

  if(btn){ btn.textContent = "⏹ Stop Scan"; btn.style.background = "#e0483e"; }
  if(progBar) progBar.style.display = "block";
  if(progFill) progFill.style.width = "5%";
  if(countLbl) countLbl.textContent = "⏳ Încarc baza de date...";

  try{
    await ensureRequiredDatabasesForMarket(mkt, minMc);
    if(myScanId !== _activeScreenerScanToken || st.scrStopFlag) return;

    hydrateSymbolOnDemand("EUR/USD");
    const usdToEur = getUsdToEurRate();
    const scanOpts = { maxMissAllowed: maxMiss, recMode, volMode, usdToEur };

    const parts = sdVal.split("-").map(Number);
    const baseSDoy = dateToDoy(parts[0] || 2026, parts[1] || 12, parts[2] || 31);
    const [minD, maxD] = daysVal.split("-").map(Number);

    const universe = getScreenerUniverse();
    const totalUniv = universe.length;

    if(countLbl) countLbl.textContent = "⏳ Scanez 0 / " + totalUniv + " companii...";
    await yieldFrame(4);
    if(myScanId !== _activeScreenerScanToken || st.scrStopFlag) return;

    const localResults = [];
    const seenSyms = new Set();
    const CHUNK_SIZE = 20;

    for(let start = 0; start < totalUniv; start += CHUNK_SIZE){
      if(myScanId !== _activeScreenerScanToken || st.scrStopFlag) return;
      const end = Math.min(totalUniv, start + CHUNK_SIZE);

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

        if(hydrateSymbolOnDemand(it.s) && st.cache[it.s] && st.cache[it.s].byYr){
          const res = evaluateSymbol(it, st.cache[it.s], baseSDoy, minD, maxD, yrsCount, cycle, "long", sdVal, maxShift, scanOpts);
          if(res) localResults.push(res);
        }
      }

      if(progFill) progFill.style.width = Math.round((end / Math.max(1, totalUniv)) * 100) + "%";
      if(countLbl) countLbl.textContent = "⏳ Scanez " + end + " / " + totalUniv + " companii (" + localResults.length + " găsite)...";
      await yieldFrame(4);
    }

    if(myScanId !== _activeScreenerScanToken) return;

    st.scrResults = localResults;
    deduplicateScreenerResults();
    if(typeof renderScreenerTable === "function") renderScreenerTable();
    saveLastScreenerResults(scanSig);

    if(badge){
      badge.style.background = "#dcfce7";
      badge.style.color = "#166534";
      badge.textContent = "✅ Screener: " + st.scrResults.length + " simboluri scanate";
      try{ refreshBadgeWithActionStatus(); }catch(e){}
    }
  } catch (err) {
    if(myScanId === _activeScreenerScanToken && countLbl){
      countLbl.innerHTML = '<span style="color:#dc2626;font-weight:800">⚠️ Eroare scanare: ' + (err && err.message ? err.message : String(err)) + '</span>';
    }
  } finally {
    if(myScanId === _activeScreenerScanToken){
      st.scrScanning = false;
      if(btn){ btn.textContent = "Scan Market"; btn.style.background = "#009bb0"; }
      if(progBar) progBar.style.display = "none";
    }
  }
}
