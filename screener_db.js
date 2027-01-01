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
      const tok = tokens[j];
      const sep = tok.indexOf(":");
      if(sep === -1) continue;
      const d = Number(tok.slice(0, sep));
      const c = Number(tok.slice(sep + 1));
      if(c > 0 && d >= 0 && d < 365){
        pts.push({ doy: d, dt: DOY_STR_CACHE[d] + " " + yrStr, c });
      }
    }
    if(pts.length) byYr[yr] = pts;
  }
  const meta = Object.assign({ exchange: "Global", currency: "USD" }, entry.m || {});
  return { byYr, m: meta, meta, mc: Number(entry.mc) || 0, exch: meta.exchange || "Global", ts: entry.ts || Date.now() };
}

function hydrateSymbolOnDemand(sym){
  if(typeof st === "undefined" || !st.cache) return false;
  if(st.cache[sym] && st.cache[sym].byYr && Object.keys(st.cache[sym].byYr).length > 0){
    if(!st.cache[sym].m) st.cache[sym].m = { exchange: st.cache[sym].exch || "Global", currency: "USD" };
    return true;
  }

  const isEuTicker = /\.(PA|DE|MI|ST|AS|L|SW|MC|CO|OL|HE|BR|VI|LS|IR)$/i.test(sym);
  const sources = isEuTicker
    ? [
        typeof MEGA_PRELOADED_DB !== "undefined" ? MEGA_PRELOADED_DB : null,
        typeof EU600_PRELOADED_DB !== "undefined" ? EU600_PRELOADED_DB : null,
        typeof EU600_PRELOADED_DB2 !== "undefined" ? EU600_PRELOADED_DB2 : null,
        typeof SP500_PRELOADED_DB !== "undefined" ? SP500_PRELOADED_DB : null,
        typeof INTL_PRELOADED_DB !== "undefined" ? INTL_PRELOADED_DB : null,
        typeof INTL_PRELOADED_DB2 !== "undefined" ? INTL_PRELOADED_DB2 : null
      ]
    : [
        typeof MEGA_PRELOADED_DB !== "undefined" ? MEGA_PRELOADED_DB : null,
        typeof SP500_PRELOADED_DB !== "undefined" ? SP500_PRELOADED_DB : null,
        typeof EU600_PRELOADED_DB !== "undefined" ? EU600_PRELOADED_DB : null,
        typeof EU600_PRELOADED_DB2 !== "undefined" ? EU600_PRELOADED_DB2 : null,
        typeof INTL_PRELOADED_DB !== "undefined" ? INTL_PRELOADED_DB : null,
        typeof INTL_PRELOADED_DB2 !== "undefined" ? INTL_PRELOADED_DB2 : null
      ];

  for(let i = 0; i < sources.length; i++){
    const db = sources[i];
    if(db && db[sym] && db[sym].y){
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
  const dbs = [
    typeof MEGA_PRELOADED_DB !== "undefined" ? MEGA_PRELOADED_DB : null,
    typeof SP500_PRELOADED_DB !== "undefined" ? SP500_PRELOADED_DB : null,
    typeof EU600_PRELOADED_DB !== "undefined" ? EU600_PRELOADED_DB : null,
    typeof EU600_PRELOADED_DB2 !== "undefined" ? EU600_PRELOADED_DB2 : null,
    typeof INTL_PRELOADED_DB !== "undefined" ? INTL_PRELOADED_DB : null,
    typeof INTL_PRELOADED_DB2 !== "undefined" ? INTL_PRELOADED_DB2 : null
  ];
  for(let i = 0; i < dbs.length; i++){
    if(dbs[i] && dbs[i][sym] && dbs[i][sym].mc > 0) return Number(dbs[i][sym].mc);
  }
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
