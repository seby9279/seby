var PRIORITY_SYMS = ["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","BRK.B","LLY","AVGO","JPM","V","UNH","XOM","MA","COST","HD","PG","JNJ","WMT","NFLX","BAC","CRM","ORCL","CVX","AMD","KO","PEP","MRK","TMO","ADBE","ACN","MCD","DIS","ABT","CSCO","WFC","INTC","QCOM","IBM","CAT","GE","VZ","AMGN","TXN","PM","NEE","UNP","RTX","SPGI","HON","LOW","INTU","COP","BKNG","AXP","SYK","BLK","T","ELV","PFE","DE","LMT","BA","GS","MDT","ADI","C","TJX","VRTX","GILD","MMC","CB","SBUX","ADP","AMT","CI","BMY","REGN","MO","SO","ZTS","BSX","DUK","BDX","SLB","CME","EOG","ITW","CL","NOC","MU","PYPL","AON","SNPS","CDNS","SHW","ICE","CSX","MCK"];

var LAST_DB_ACTION_UPDATE_KEY = "seasonax_last_db_action_update_v5";
var DB_ACTION_NEXT_CHECK_KEY = "seasonax_db_action_next_check_v3";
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
    localStorage.removeItem("seasonax_last_db_action_update_v4");
    localStorage.removeItem(LAST_DB_ACTION_UPDATE_KEY);
  }catch(e){}
  checkAndEnsureDbWorkflowUpdate(true);
}

function getCachedDbActionStatusStr(){
  if(window._lastDbActionStatusStr) return window._lastDbActionStatusStr;
  try{
    localStorage.removeItem("seasonax_last_db_action_update_v4");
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
    const nextHtml = baseTxt + " " + statusStr;
    if(badge.innerHTML !== nextHtml){
      badge.innerHTML = nextHtml;
      badge.style.cursor = "pointer";
      badge.title = "Click pentru a re-verifica acum statusul GitHub Actions";
      badge.onclick = function(){ checkAndEnsureDbWorkflowUpdate(true); };
    }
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
  const cached = getCachedDbActionStatusStr();
  const hadErrorCached = cached && cached.includes("eșuat");

  if(!forceCheck && !hadErrorCached){
    try{
      const nextTs = Number(localStorage.getItem(DB_ACTION_NEXT_CHECK_KEY) || "0");
      if(cached && nextTs > Date.now()){
        refreshBadgeWithActionStatus();
        scheduleNextDbActionCheck(nextTs - Date.now());
        return cached;
      }
    }catch(e){}
  }

  const repoApi = ["https://api", "github", "com"].join(".") + "/repos/" + repo;
  const baseApi = repoApi + "/actions";
  try{
    let rRes = await ghFetchWithFallback(baseApi + "/workflows/daily_update.yml/runs?per_page=10&t=" + Date.now(), token);
    if(!rRes || !rRes.ok){
      rRes = await ghFetchWithFallback(baseApi + "/runs?per_page=20&t=" + Date.now(), token);
    }

    if(!rRes || !rRes.ok){
      const cRes = await ghFetchWithFallback(repoApi + "/commits?path=mega_db.js&per_page=1&t=" + Date.now(), token);
      if(cRes && cRes.ok){
        const cArr = await cRes.json();
        const cDate = cArr && cArr[0] && cArr[0].commit && cArr[0].commit.committer ? cArr[0].commit.committer.date : "";
        const okStr = formatActionTimestampRo(cDate);
        if(okStr){
          setDbActionStatusStr('• 🕒 DB Update: <b>' + okStr + '</b> ✅');
          scheduleNextDbActionCheck(DB_ACTION_OK_24H_MS);
          return okStr;
        }
      }
      scheduleNextDbActionCheck(DB_ACTION_RETRY_15M_MS);
      return getCachedDbActionStatusStr();
    }

    const rData = await rRes.json();
    const allRuns = rData && Array.isArray(rData.workflow_runs) ? rData.workflow_runs : [];
    const dbRuns = allRuns.filter(r => {
      const wName = String(r.name || r.display_title || "").toLowerCase();
      const wPath = String(r.path || "").toLowerCase();
      return wName.includes("yahoo") || wName.includes("db update") || wPath.includes("daily_update");
    });
    const runs = dbRuns.length > 0 ? dbRuns : allRuns.filter(r => {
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

    const wfTarget = (latestRun && latestRun.workflow_id) ? latestRun.workflow_id : "daily_update.yml";
    const dispRes = await triggerDbWorkflowDispatch(baseApi, wfTarget, token);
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
  for(let i = 0; i < intlAll.length && merged.length < 505; i++){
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
  if(!entry || typeof entry !== "object" || !entry.y || typeof entry.y !== "object") return null;
  const byYr = {};
  const yrKeys = Object.keys(entry.y);
  for(let k = 0; k < yrKeys.length; k++){
    const yrStr = yrKeys[k];
    const yr = Number(yrStr);
    if(!yr || isNaN(yr)) continue;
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
      if(c > 0 && !isNaN(c) && d >= 0 && d < 365){
        pts.push({ doy: d, dt: DOY_STR_CACHE[d] + " " + yrStr, c });
      }
    }
    if(pts.length) byYr[yr] = pts;
  }
  if(!Object.keys(byYr).length) return null;
  const meta = Object.assign({ exchange: "Global", currency: "USD" }, entry.m || {});
  return { byYr, m: meta, meta, mc: Number(entry.mc) || 0, exch: meta.exchange || "Global", ts: entry.ts || Date.now() };
}

function hydrateSymbolOnDemand(sym){
  if(!sym || typeof st === "undefined" || !st.cache) return false;
  if(st.cache[sym] && st.cache[sym].byYr && Object.keys(st.cache[sym].byYr).length > 0){
    if(!st.cache[sym].m) st.cache[sym].m = { exchange: st.cache[sym].exch || "Global", currency: "USD" };
    return true;
  }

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
      try{
        const parsed = parseRawDbEntry(sym, db[sym]);
        if(parsed){
          st.cache[sym] = parsed;
          return true;
        }
      }catch(e){}
    }
  }
  return false;
}

function hydratePreloadedDatabases(){
  if(typeof st === "undefined" || !st.cache) return;
  hydrateSymbolOnDemand("EUR/USD");
  hydrateSymbolOnDemand("^GSPC");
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
  return (eurUsd > 0.5 && eurUsd < 2.5) ? (1 / eurUsd) : 0.92;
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
    if(!tCur || !tCur.arr || !tCur.arr.length) continue;
    const arr = tCur.arr;

    if(eDoy >= sDoy){
      if(sDoy > tCur.lastDoy) continue;
      const sIdx = tCur.nextIdx[sDoy];
      const eIdx = tCur.nextIdx[eDoy];
      if(eIdx <= sIdx || !arr[sIdx] || !arr[eIdx]) continue;
      const sC = arr[sIdx].c;
      const eC = arr[eIdx].c;
      if(!(sC > 0) || !(eC > 0)) continue;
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
      if(!tNext || !tNext.arr || !tNext.arr.length) continue;
      const nextArr = tNext.arr;
      const eIdxNext = tNext.nextIdx[eDoy];
      if(!nextArr[eIdxNext]) continue;

      if(sDoy > tCur.lastDoy){
        if(sDoy < 350 || eIdxNext < 1) continue;
        const sC = nextArr[0].c;
        const eC = nextArr[eIdxNext].c;
        if(!(sC > 0) || !(eC > 0)) continue;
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
        if(!arr[sIdx]) continue;
        const totalPts = (arr.length - sIdx) + (eIdxNext + 1);
        if(totalPts < 2) continue;
        const sC = arr[sIdx].c;
        const eC = nextArr[eIdxNext].c;
        if(!(sC > 0) || !(eC > 0)) continue;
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

function evaluateSymbol(item, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir, refDateStr, maxShift){
  if(!pack || !pack.byYr) return null;
  if(!pack._sortedYrs){
    pack._sortedYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y] && pack.byYr[y].length > 0).sort((a,b)=>a-b);
  }
  const allAvailYrs = pack._sortedYrs;
  if(allAvailYrs.length < 2) return null;

  const fast = getFastDayTables(pack);
  const shiftRange = (maxShift !== undefined && maxShift !== null && !isNaN(maxShift)) ? Math.min(3, Math.max(0, Number(maxShift))) : 0;
  const maxMissAllowed = parseInt(document.getElementById("scrCombHitStrict")?.value || "999", 10);
  const minTargetFilter = parseFloat(document.getElementById("scrMinTargetAvg")?.value || "-999");
  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";

  const sliceYrs = getSelectedYearsWindow(allAvailYrs, yrsCount, cycle);
  if(sliceYrs.length < 2) return null;

  let best = null;
  const strictMissMode = (!isNaN(maxMissAllowed) && maxMissAllowed < 900);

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
          if(!tNext || !tNext.arr || !tNext.arr.length) continue;
          eP = tNext.nextC[eDoy];
          if(sDoy > tCur.lastDoy){ if(sDoy < 350) continue; sP = tNext.arr[0].c; }
          else sP = tCur.nextC[sDoy];
        }
        if(!(sP > 0) || !(eP > 0)) continue;
        const pct = ((eP - sP) / sP) * 100;
        sum += pct; if(pct > 0) wins++; cnt++;
      }
      if(cnt < 2) continue;
      const avgRet = sum / cnt;
      if(!isNaN(minTargetFilter) && minTargetFilter > 0 && avgRet < minTargetFilter * 0.45) continue;

      const winPct = (wins / cnt) * 100;
      const score = avgRet * Math.pow(winPct / 100, 1.5);

      if(best && score <= best.score) continue;

      if(strictMissMode){
        const candTrades = extractExactTrades(pack, sliceYrs, sDoy, eDoy, "long", 0);
        if(candTrades.length < 2) continue;
        const candAlpha = calcAlphaMetricsFromTrades(candTrades, recMode, volMode, maxMissAllowed);
        if(candAlpha.combMisses > maxMissAllowed) continue;
        best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, sliceYrs, preTrades: candTrades, preAlpha: candAlpha };
      } else {
        best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, sliceYrs, preTrades: null, preAlpha: null };
      }
    }
  }
  if(!best) return null;

  const bestTrades = best.preTrades || extractExactTrades(pack, best.sliceYrs, best.sDoy, best.eDoy, "long", 0);
  if(bestTrades.length < 2) return null;

  const alpha = best.preAlpha || calcAlphaMetricsFromTrades(bestTrades, recMode, volMode);

  const exactAvgRet = bestTrades.reduce((a, b) => a + b.pct, 0) / bestTrades.length;
  const exactWins = bestTrades.filter(t => t.pct > 0).length;
  const exactWinPct = (exactWins / bestTrades.length) * 100;

  let worstDropPct = 0, sumDropPct = 0;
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
  const rate = getUsdToEurRate();
  const targetUsd = lastPriceUsd > 0 ? Math.max(0, lastPriceUsd * (1 + avgTarget / 100)) : 0;

  return {
    sym: item.s, name: item.n || item.s, sec: item.sec || "", marketCapB: getSymbolMarketCap(item.s),
    availYrsCount: allAvailYrs.length, sDoy: best.sDoy, eDoy: best.eDoy, sStr: DOY_STR_CACHE[best.sDoy], eStr: DOY_STR_CACHE[best.eDoy],
    days: best.dur, months: best.dur / 30.4375, avgRet: exactAvgRet, annRet, winPct: exactWinPct, wins: exactWins,
    cnt: bestTrades.length, dir: "long", yrsCount, cycle, yrOffset: 0, refDate: refDateStr || "",
    quantRet: alpha.quantRet, avgTarget, worstDropPct, avgDropPct,
    targetPriceUsd: targetUsd, targetPriceEur: targetUsd * rate, lastPriceUsd, lastPriceEur: lastPriceUsd * rate,
    volFactor: alpha.volFactor, rOdds: alpha.rOdds, sxHitRate: alpha.sxHitRate, sxHitHits: alpha.sxHitHits, qHitRate: alpha.qHitRate,
    qHitHits: alpha.qHitHits, combHits: alpha.combHits, combMisses: alpha.combMisses, qHitTotal: alpha.hitTotal, cyWins: alpha.cyWins, cyCnt: alpha.cyCnt
  };
}

function yieldFrame(ms){ return new Promise(resolve => setTimeout(resolve, ms || 12)); }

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
  const scanRunId = (st._scrRunSeq = (st._scrRunSeq || 0) + 1);
  st.scrStopFlag = false;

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
        renderScreenerTable();
        return;
      }
    }catch(e){}
  }

  const btn = document.getElementById("btnRunScr");
  const progBar = document.getElementById("scrProgBar");
  const progFill = document.getElementById("scrProgFill");
  const badge = document.getElementById("statusBadge");
  const countLbl = document.getElementById("scrCountLbl");

  if(typeof renderScreenerTable === "function"){
    try{ renderScreenerTable(); }catch(e){}
  }

  if(progBar) progBar.style.display = "block";
  if(progFill) progFill.style.width = "5%";
  if(countLbl) countLbl.textContent = "⏳ Încarc baza de date...";
  await yieldFrame(20);
  if(scanRunId !== st._scrRunSeq) return;

  await ensureRequiredDatabasesForMarket(mkt, minMc);
  await yieldFrame(20);
  if(scanRunId !== st._scrRunSeq) return;

  hydrateSymbolOnDemand("EUR/USD");
  st.scrScanning = true;
  st.scrPage = 1;

  const parts = sdVal.split("-").map(Number);
  const baseSDoy = dateToDoy(parts[0]||2026, parts[1]||12, parts[2]||31);
  const [minD, maxD] = daysVal.split("-").map(Number);

  const universe = getScreenerUniverse();
  const totalUniv = universe.length;

  if(btn){ btn.textContent = "⏹ Stop Scan"; btn.style.background = "#e0483e"; }
  if(progFill) progFill.style.width = "10%";
  if(countLbl) countLbl.textContent = "⏳ Scanez 0 / " + totalUniv + " companii...";
  await yieldFrame(20);
  if(scanRunId !== st._scrRunSeq) return;

  st.scrResults = [];
  const seenSyms = new Set();
  const isMobile = (typeof window !== "undefined" && window.innerWidth <= 768) || /Android|iPhone|iPad/i.test(navigator.userAgent || "");
  let sliceStart = performance.now();

  try{
    for(let i = 0; i < totalUniv; i++){
      if(st.scrStopFlag || scanRunId !== st._scrRunSeq) break;

      const it = universe[i];
      if(it && it.s){
        const normSym = it.s.trim().toUpperCase();
        if(!seenSyms.has(normSym)){
          seenSyms.add(normSym);
          try{
            let skipByMc = false;
            if(minMc > 1){
              const mcVal = getSymbolMarketCap(it.s);
              if(mcVal <= 0 || mcVal < minMc) skipByMc = true;
            }
            if(!skipByMc){
              hydrateSymbolOnDemand(it.s);
              if(hasAnyCache(it.s)){
                const res = evaluateSymbol(it, st.cache[it.s], baseSDoy, minD, maxD, yrsCount, cycle, "long", sdVal, maxShift);
                if(res) st.scrResults.push(res);
              }
            }
          }catch(symErr){}
        }
      }

      if((performance.now() - sliceStart) >= 18){
        const pctDone = Math.round(((i + 1) / Math.max(1, totalUniv)) * 100);
        if(progFill) progFill.style.width = pctDone + "%";
        if(countLbl) countLbl.textContent = "⏳ Scanez " + (i + 1) + " / " + totalUniv + " (" + st.scrResults.length + " găsite)...";
        await yieldFrame(isMobile ? 16 : 6);
        if(scanRunId !== st._scrRunSeq) return;
        sliceStart = performance.now();
      }
    }
  } finally {
    if(scanRunId === st._scrRunSeq){
      st.scrScanning = false;
      if(btn){ btn.textContent = "Scan Market"; btn.style.background = "#009bb0"; }
      if(progBar) progBar.style.display = "none";
    }
  }

  if(scanRunId !== st._scrRunSeq) return;

  deduplicateScreenerResults();
  renderScreenerTable();
  saveLastScreenerResults(scanSig);

  if(badge){
    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = "✅ Screener: " + st.scrResults.length + " simboluri scanate";
    refreshBadgeWithActionStatus();
  }
}
