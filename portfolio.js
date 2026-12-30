const PORTFOLIO_LS_KEY = "seasonax_4y_portfolio_v1";
const PORTFOLIO_TS_KEY = "seasonax_4y_portfolio_ts_v1";
const MAX_PORTFOLIO_POSITIONS = 20;
const PF_GH_API = ["https://api", "github", "com"].join(".") + "/repos/";
const PF_GH_RAW = ["https://raw", "githubusercontent", "com"].join(".") + "/";

let pfCloudPushTimer = null;

function normalizeSavedPortfolio(raw){
  if(!raw || typeof raw !== "object") return null;
  const openArr = Array.isArray(raw.open) ? raw.open : (Array.isArray(raw.positions) ? raw.positions : []);
  const closedArr = Array.isArray(raw.closed) ? raw.closed : (Array.isArray(raw.history) ? raw.history : []);
  return {
    budgetEur: Number(raw.budgetEur || raw.totalCapitalEur) || 30000,
    maxSlots: Number(raw.maxSlots) || 20,
    taxFreeEur: raw.taxFreeEur !== undefined ? Number(raw.taxFreeEur) : 2000,
    autoClose: raw.autoClose !== undefined ? !!raw.autoClose : true,
    ntfyTopic: raw.ntfyTopic || "",
    updatedAt: Number(raw.updatedAt) || 0,
    open: openArr,
    closed: closedArr
  };
}

function getFilePortfolioData(){
  try{
    if(typeof SAVED_PORTFOLIO_DATA !== "undefined" && SAVED_PORTFOLIO_DATA && typeof SAVED_PORTFOLIO_DATA === "object"){
      return normalizeSavedPortfolio(SAVED_PORTFOLIO_DATA);
    }
  }catch(e){}
  return null;
}

function loadPortfolioState(){
  const filePf = getFilePortfolioData();
  let localPf = null;
  try{
    const raw = JSON.parse(localStorage.getItem(PORTFOLIO_LS_KEY) || "null");
    localPf = normalizeSavedPortfolio(raw);
  }catch(e){}

  if(filePf && localPf){
    if((filePf.updatedAt || 0) >= (localPf.updatedAt || 0)) return filePf;
    if(localPf.open.length === 0 && localPf.closed.length === 0 && (filePf.open.length > 0 || filePf.closed.length > 0)) return filePf;
    return localPf;
  }
  return localPf || filePf || {
    budgetEur: 30000,
    maxSlots: 20,
    taxFreeEur: 2000,
    autoClose: true,
    ntfyTopic: "",
    updatedAt: 0,
    open: [],
    closed: []
  };
}

function getPfGithubCfg(){
  try{
    const raw = JSON.parse(localStorage.getItem("seasonax_4y_gh_cfg_v1") || "null");
    if(raw && raw.repo && raw.token){
      return {
        repo: raw.repo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, ""),
        token: raw.token.trim()
      };
    }
  }catch(e){}
  return null;
}

async function pushPortfolioToGithub(pf){
  const cfg = getPfGithubCfg();
  if(!cfg || !cfg.repo || !cfg.token) return false;
  try{
    const apiUrl = PF_GH_API + cfg.repo + "/contents/portfolio_data.js";
    const headers = { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" };

    for(let attempt = 0; attempt < 2; attempt++){
      let sha = null;
      const getRes = await fetch(apiUrl + "?t=" + Date.now() + "_" + attempt, { headers, cache: "no-store" });
      if(getRes.ok){
        const j = await getRes.json();
        sha = j.sha;
      }

      const fileTxt = "var SAVED_PORTFOLIO_DATA = " + JSON.stringify(pf, null, 2) + ";\n";
      const bytesOut = new TextEncoder().encode(fileTxt);
      let binOut = "";
      for(let i = 0; i < bytesOut.length; i++) binOut += String.fromCharCode(bytesOut[i]);

      const putRes = await fetch(apiUrl, {
        method: "PUT",
        cache: "no-store",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Sync portfolio positions & history",
          content: btoa(binOut),
          ...(sha ? { sha } : {})
        })
      });
      if(putRes.ok){
        window.SAVED_PORTFOLIO_DATA = pf;
        return true;
      }
    }
  }catch(e){}
  return false;
}

async function pullPortfolioFromGithub(forceRender){
  const cfg = getPfGithubCfg();
  let remotePf = getFilePortfolioData();

  if(cfg && cfg.repo){
    try{
      let decoded = null;
      if(cfg.token){
        const res = await fetch(PF_GH_API + cfg.repo + "/contents/portfolio_data.js?t=" + Date.now(), {
          cache: "no-store",
          headers: { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" }
        }).catch(() => null);
        if(res && res.ok){
          const j = await res.json();
          if(j && j.content){
            const bin = atob(j.content.replace(/\s+/g, ""));
            const bytes = new Uint8Array(bin.length);
            for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            decoded = new TextDecoder().decode(bytes);
          }
        }
      }
      if(!decoded){
        const rawRes = await fetch(PF_GH_RAW + cfg.repo + "/main/portfolio_data.js?t=" + Date.now(), { cache: "no-store" }).catch(() => null);
        if(rawRes && rawRes.ok) decoded = await rawRes.text();
      }
      if(decoded){
        const eqIdx = decoded.indexOf("=");
        if(eqIdx !== -1){
          let jsStr = decoded.slice(eqIdx + 1).trim();
          if(jsStr.endsWith(";")) jsStr = jsStr.slice(0, -1).trim();
          const parsed = JSON.parse(jsStr);
          if(parsed && typeof parsed === "object"){
            window.SAVED_PORTFOLIO_DATA = parsed;
            remotePf = normalizeSavedPortfolio(parsed);
          }
        }
      }
    }catch(e){}
  }

  if(!remotePf) return false;

  const localPf = loadPortfolioState();
  const localTs = Number(localStorage.getItem(PORTFOLIO_TS_KEY) || localPf.updatedAt || 0);
  const remoteTs = Number(remotePf.updatedAt) || 0;
  const localEmpty = localPf.open.length === 0 && localPf.closed.length === 0;
  const remoteHasData = remotePf.open.length > 0 || remotePf.closed.length > 0;

  if(remoteTs > localTs || (localEmpty && remoteHasData)){
    const merged = Object.assign({}, remotePf, { updatedAt: remoteTs || Date.now() });
    try{
      localStorage.setItem(PORTFOLIO_LS_KEY, JSON.stringify(merged));
      localStorage.setItem(PORTFOLIO_TS_KEY, String(merged.updatedAt));
    }catch(e){}
    updatePortfolioTabBadge(merged);
    if(forceRender || document.getElementById("portfolioView")?.style.display !== "none"){
      renderPortfolioView();
    }
    return true;
  }
  return false;
}

function savePortfolioState(pf, immediate){
  pf.updatedAt = Date.now();
  window.SAVED_PORTFOLIO_DATA = pf;
  try{
    localStorage.setItem(PORTFOLIO_LS_KEY, JSON.stringify(pf));
    localStorage.setItem(PORTFOLIO_TS_KEY, String(pf.updatedAt));
  }catch(e){}
  updatePortfolioTabBadge(pf);

  clearTimeout(pfCloudPushTimer);
  if(immediate){
    pushPortfolioToGithub(pf);
  } else {
    pfCloudPushTimer = setTimeout(() => { pushPortfolioToGithub(pf); }, 700);
  }
}

function updatePortfolioTabBadge(pfArg){
  const pf = pfArg || loadPortfolioState();
  const maxS = pf.maxSlots || MAX_PORTFOLIO_POSITIONS;
  const tab = document.getElementById("tabPortfolio");
  if(tab){
    tab.textContent = "💼 Portfolio (" + pf.open.length + "/" + maxS + ")";
  }
}

function getLivePriceAndFxForSym(sym, precomputedFx){
  if(typeof hydrateSymbolOnDemand === "function"){
    if(!precomputedFx) hydrateSymbolOnDemand("EUR/USD");
    hydrateSymbolOnDemand(sym);
  }
  const usdToEur = precomputedFx || ((typeof getChartUsdToEurRate === "function") ? getChartUsdToEurRate() : 0.92);
  let priceUsd = 0;
  if(typeof st !== "undefined" && st.cache && st.cache[sym] && st.cache[sym].byYr){
    if(typeof getLatestPriceForByYr === "function"){
      priceUsd = getLatestPriceForByYr(st.cache[sym].byYr);
    }
  }
  if(!priceUsd && typeof st !== "undefined" && st.sym === sym && typeof getChartLatestPriceUsd === "function"){
    priceUsd = getChartLatestPriceUsd();
  }
  return { priceUsd, priceEur: priceUsd * usdToEur, usdToEur };
}

function computePositionMaxDropPct(pos){
  const savedDrop = Number(pos.worstDropPct || pos.maxDropPct || 0);
  if(savedDrop > 0) return savedDrop;

  const sym = pos.sym;
  if(!sym) return 10;
  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
  const pack = (typeof st !== "undefined" && st.cache) ? st.cache[sym] : null;
  if(!pack || !pack.byYr) return 10;

  const sDoy = Number(pos.sDoy || 0);
  const eDoy = Number(pos.eDoy || 0);
  const yrsCount = Number(pos.yrsCount) || 99;
  const cycle = pos.cycle || "all";

  let yrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y] && pack.byYr[y].length > 0).sort((a, b) => a - b);
  if(yrsCount < 90 && yrs.length > 0){
    const minYr = yrs[yrs.length - 1] - yrsCount + 1;
    yrs = yrs.filter(y => y >= minYr);
  }
  if(cycle && cycle !== "all" && typeof matchesElectionCycle === "function"){
    yrs = yrs.filter(y => matchesElectionCycle(y, cycle));
  }

  let worstDrop = 0;
  if(typeof extractExactTrades === "function"){
    const trades = extractExactTrades(pack, yrs, sDoy, eDoy, "long", 0);
    for(let i = 0; i < trades.length; i++){
      const dAbs = Math.abs(Math.min(0, trades[i].drop || 0));
      if(dAbs > worstDrop) worstDrop = dAbs;
    }
  } else {
    for(let k = 0; k < yrs.length; k++){
      const arr = pack.byYr[yrs[k]];
      if(!arr || !arr.length) continue;
      let sIdx = arr.findIndex(p => p.doy >= sDoy);
      if(sIdx === -1) continue;
      const sP = arr[sIdx].c;
      if(sP <= 0) continue;
      if(eDoy >= sDoy){
        for(let j = sIdx; j < arr.length && arr[j].doy <= eDoy; j++){
          const dd = ((arr[j].c - sP) / sP) * 100;
          if(dd < 0 && Math.abs(dd) > worstDrop) worstDrop = Math.abs(dd);
        }
      } else {
        for(let j = sIdx; j < arr.length; j++){
          const dd = ((arr[j].c - sP) / sP) * 100;
          if(dd < 0 && Math.abs(dd) > worstDrop) worstDrop = Math.abs(dd);
        }
        const nextArr = pack.byYr[yrs[k] + 1];
        if(nextArr){
          for(let j = 0; j < nextArr.length && nextArr[j].doy <= eDoy; j++){
            const dd = ((nextArr[j].c - sP) / sP) * 100;
            if(dd < 0 && Math.abs(dd) > worstDrop) worstDrop = Math.abs(dd);
          }
        }
      }
    }
  }

  return worstDrop > 0.1 ? worstDrop : 10;
}

function getPositionDaysProgress(pos){
  const MS_DAY = 86400000;
  const parseIso = str => {
    if(!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    const [y, m, d] = str.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };

  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const startUtc = parseIso(pos.entryDate) || todayUtc;
  let endUtc = parseIso(pos.endDate);

  if(!endUtc){
    const fallbackDays = Number(pos.days) || (((Number(pos.eDoy || 0) - Number(pos.sDoy || 0) + 365) % 365) || 30);
    endUtc = startUtc + fallbackDays * MS_DAY;
  }

  const totalDays = Math.max(1, Math.round((endUtc - startUtc) / MS_DAY));
  const remDays = Math.max(0, Math.round((endUtc - todayUtc) / MS_DAY));
  const elapsedDays = Math.max(0, Math.min(totalDays, totalDays - remDays));
  const pctElapsed = Math.max(0, Math.min(100, (elapsedDays / totalDays) * 100));

  return { totalDays, remDays, pctElapsed };
}

function updatePortfolioEntryPriceEur(posId, newEurVal){
  const val = parseFloat(String(newEurVal || "").replace(",", "."));
  if(isNaN(val) || val <= 0){
    renderPortfolioView();
    return;
  }

  const pf = loadPortfolioState();
  const pos = pf.open.find(p => p.id === posId);
  if(!pos) return;

  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand("EUR/USD");
  const usdToEur = (typeof getChartUsdToEurRate === "function") ? getChartUsdToEurRate() : 0.92;
  const eurToUsd = usdToEur > 0 ? (1 / usdToEur) : 1.087;

  const tgtPct = Number(pos.targetPct || 0);
  const newEntryEur = val;
  const newEntryUsd = newEntryEur * eurToUsd;
  const newTargetEur = newEntryEur * (1 + tgtPct / 100);
  const newTargetUsd = newEntryUsd * (1 + tgtPct / 100);

  pos.entryPriceEur = Number(newEntryEur.toFixed(4));
  pos.entryPriceUsd = Number(newEntryUsd.toFixed(4));
  pos.targetPriceEur = Number(newTargetEur.toFixed(4));
  pos.targetPriceUsd = Number(newTargetUsd.toFixed(4));

  savePortfolioState(pf, true);
  renderPortfolioView();
}

function resolvePatternCommentForBuy(sym, sDoy, eDoy, cycle, explicitComment){
  if(explicitComment !== undefined && explicitComment !== null && String(explicitComment).trim() !== ""){
    return String(explicitComment).trim();
  }
  if(typeof getScreenerFavorites === "function"){
    const favs = getScreenerFavorites();
    const match = favs.find(f =>
      f &&
      f.sym === sym &&
      Number(f.sDoy) === Number(sDoy) &&
      Number(f.eDoy) === Number(eDoy)
    );
    if(match && match.comment && String(match.comment).trim() !== "") return String(match.comment).trim();
  }
  if(typeof getNoteForPattern === "function"){
    const patNote = getNoteForPattern(sym, sDoy, eDoy, cycle);
    if(patNote && String(patNote).trim() !== "") return String(patNote).trim();
  }
  return "";
}

function computeEndIsoDateFromDoys(sDoy, eDoy){
  const now = new Date();
  const yr = now.getFullYear();
  const endYr = Number(eDoy) < Number(sDoy) ? (yr + 1) : yr;
  const mDaysArr = [31,28,31,30,31,30,31,31,30,31,30,31];
  let d = ((Number(eDoy) % 365) + 365) % 365;
  let m = 0;
  while(m < 11 && d >= mDaysArr[m]){ d -= mDaysArr[m]; m++; }
  return endYr + "-" + String(m + 1).padStart(2, "0") + "-" + String(d + 1).padStart(2, "0");
}

function addPatternObjectToPortfolio(item){
  if(!item || !item.sym) return;
  const pf = loadPortfolioState();
  const maxS = pf.maxSlots || MAX_PORTFOLIO_POSITIONS;
  if(pf.open.length >= maxS){
    alert("Portofoliul a atins limita maximă de " + maxS + " poziții active!");
    return;
  }

  const sym = item.sym;
  const sDoy = Number(item.sDoy || 0);
  const eDoy = Number(item.eDoy || 0);
  const cycle = String(item.cycle || "all");
  const { priceUsd, usdToEur } = getLivePriceAndFxForSym(sym);

  const curUsd = priceUsd > 0 ? priceUsd : (Number(item.lastPriceUsd) || 0);
  const curEur = curUsd > 0 ? (curUsd * usdToEur) : (Number(item.lastPriceEur) || 0);
  const avgPct = Number(item.avgTarget !== undefined ? item.avgTarget : (item.avgRet || 0));
  const targetUsd = Number(item.targetPriceUsd) > 0
    ? Number(item.targetPriceUsd)
    : (curUsd > 0 ? curUsd * (1 + avgPct / 100) : 0);
  const targetEur = Number(item.targetPriceEur) > 0
    ? Number(item.targetPriceEur)
    : (targetUsd > 0 ? targetUsd * usdToEur : (curEur > 0 ? curEur * (1 + avgPct / 100) : 0));

  const slotEur = Math.round((pf.budgetEur || 30000) / maxS);
  const patComment = resolvePatternCommentForBuy(sym, sDoy, eDoy, cycle, item.comment);
  const worstDrop = Number(item.worstDropPct) || computePositionMaxDropPct({ sym, sDoy, eDoy, cycle, yrsCount: item.yrsCount || 99 });

  if(patComment && typeof saveNoteForPattern === "function"){
    saveNoteForPattern(sym, sDoy, eDoy, cycle, patComment);
  }

  const pos = {
    id: "pos_" + Date.now() + "_" + Math.floor(Math.random() * 900 + 100),
    sym,
    name: item.name || sym,
    dir: "long",
    investedEur: slotEur,
    entryDate: new Date().toISOString().slice(0, 10),
    endDate: computeEndIsoDateFromDoys(sDoy, eDoy),
    entryPriceUsd: Number(curUsd.toFixed(4)),
    entryPriceEur: Number(curEur.toFixed(4)),
    targetPriceUsd: Number(targetUsd.toFixed(4)),
    targetPriceEur: Number(targetEur.toFixed(4)),
    targetPct: Number(avgPct.toFixed(2)),
    worstDropPct: Number(worstDrop.toFixed(2)),
    hitPct: Math.round(Number(item.qHitRate || item.winPct || 100)),
    comment: patComment,
    sDoy,
    eDoy,
    cycle,
    yrsCount: Number(item.yrsCount) || 99
  };

  pf.open.unshift(pos);
  savePortfolioState(pf, true);
  renderPortfolioView();

  const badge = document.getElementById("statusBadge");
  if(badge){
    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = "✅ " + sym + " adăugat în Portfolio (" + pf.open.length + "/" + maxS + ")!";
  }
}

function addFromScreenerToPortfolio(sym, sDoy, eDoy, cycle){
  const rows = (typeof st !== "undefined" && Array.isArray(st.scrResults)) ? st.scrResults : [];
  const favs = (typeof getScreenerFavorites === "function") ? getScreenerFavorites() : [];
  const found = rows.find(r => r.sym === sym && Number(r.sDoy) === Number(sDoy) && Number(r.eDoy) === Number(eDoy))
    || favs.find(f => f.sym === sym && Number(f.sDoy) === Number(sDoy) && Number(f.eDoy) === Number(eDoy))
    || rows.find(r => r.sym === sym)
    || favs.find(f => f.sym === sym);

  if(found) addPatternObjectToPortfolio(found);
}

function quickAddCurrentChartToPortfolio(){
  if(typeof st === "undefined" || !st.sym) return;
  const isDeselected = !!st.noSelection || (st.sDoy === st.eDoy);
  const sDoy = isDeselected ? 0 : st.sDoy;
  const eDoy = isDeselected ? 364 : st.eDoy;
  const dur = ((eDoy - sDoy + 365) % 365) || 1;
  const cycle = st.activeChartCycle || "all";
  const yrsCount = st.chartExamYears || parseInt(document.getElementById("chartExamYears")?.value || "99", 10);

  const spItem = (typeof SP500_ALL !== "undefined") ? SP500_ALL.find(x => x.s === st.sym) : null;
  const euItem = (typeof STOXX_EU600_ALL !== "undefined") ? STOXX_EU600_ALL.find(x => x.s === st.sym) : null;
  const ftseItem = (typeof FTSE_INTL_LEADERS !== "undefined") ? FTSE_INTL_LEADERS.find(x => x.s === st.sym) : null;
  const metaItem = spItem || euItem || ftseItem || { s: st.sym, n: document.getElementById("tN")?.textContent?.trim() || st.sym, sec: "" };

  let patObj = null;
  if(typeof evaluateSymbol === "function" && st.cache && st.cache[st.sym]){
    patObj = evaluateSymbol(metaItem, st.cache[st.sym], sDoy, dur, dur, yrsCount, cycle, "long", new Date().toISOString().slice(0, 10), 0);
  }

  if(!patObj){
    const trades = Array.isArray(st.rows) ? st.rows : [];
    const n = trades.length;
    const avgRet = n ? trades.reduce((a, b) => a + b.pct, 0) / n : 0;
    const { priceUsd, priceEur } = getLivePriceAndFxForSym(st.sym);
    patObj = {
      sym: st.sym, name: metaItem.n || st.sym, sec: metaItem.sec || "",
      sDoy, eDoy, days: dur, cycle, yrsCount, avgRet, avgTarget: avgRet,
      lastPriceUsd: priceUsd, lastPriceEur: priceEur,
      targetPriceUsd: priceUsd > 0 ? priceUsd * (1 + avgRet / 100) : 0,
      targetPriceEur: priceEur > 0 ? priceEur * (1 + avgRet / 100) : 0
    };
  }

  const inpComment = document.getElementById("chartFavCommentInp")?.value || "";
  patObj.comment = resolvePatternCommentForBuy(st.sym, sDoy, eDoy, cycle, inpComment);
  addPatternObjectToPortfolio(patObj);
}

function updatePortfolioConfig(field, val){
  const pf = loadPortfolioState();
  const num = parseFloat(val);
  if(field === "budgetEur" && num > 0) pf.budgetEur = num;
  else if(field === "maxSlots" && num >= 1 && num <= 100) pf.maxSlots = Math.round(num);
  savePortfolioState(pf, true);
  renderPortfolioView();
}

function updatePortfolioPositionComment(posId, text){
  const pf = loadPortfolioState();
  const pos = pf.open.find(p => p.id === posId);
  if(!pos) return;
  const clean = String(text || "");
  pos.comment = clean;
  savePortfolioState(pf, false);

  if(typeof saveNoteForPattern === "function") saveNoteForPattern(pos.sym, pos.sDoy, pos.eDoy, pos.cycle || "all", clean);
  if(typeof updateFavoriteComment === "function") updateFavoriteComment(pos.sym, clean, pos.sDoy, pos.eDoy, pos.cycle || "all");
  if(typeof renderScreenerTable === "function") renderScreenerTable();
}

function closePortfolioPosition(posId){
  const pf = loadPortfolioState();
  const idx = pf.open.findIndex(p => p.id === posId);
  if(idx === -1) return;
  const pos = pf.open[idx];

  const { priceEur } = getLivePriceAndFxForSym(pos.sym);
  const entryEur = Number(pos.entryPriceEur) || 0;
  const exitEur = priceEur > 0 ? priceEur : entryEur;
  const invEur = Number(pos.investedEur) || 0;
  const pnlEur = entryEur > 0 ? ((exitEur - entryEur) / entryEur) * invEur : 0;
  const pnlPct = entryEur > 0 ? ((exitEur - entryEur) / entryEur) * 100 : 0;

  pf.open.splice(idx, 1);
  pf.closed.unshift({
    id: pos.id,
    sym: pos.sym,
    name: pos.name,
    sDoy: pos.sDoy,
    eDoy: pos.eDoy,
    entryDate: pos.entryDate,
    sellDate: new Date().toISOString().slice(0, 10),
    entryPriceEur: entryEur,
    exitPriceEur: Number(exitEur.toFixed(4)),
    investedEur: invEur,
    pnlEur: Number(pnlEur.toFixed(2)),
    pnlPct: Number(pnlPct.toFixed(2)),
    comment: pos.comment || ""
  });

  savePortfolioState(pf, true);
  renderPortfolioView();
}

function removePortfolioPosition(posId){
  const pf = loadPortfolioState();
  pf.open = pf.open.filter(p => p.id !== posId);
  savePortfolioState(pf, true);
  renderPortfolioView();
}

function clearPortfolioHistory(){
  if(!confirm("Sigur vrei să ștergi istoricul tranzacțiilor închise?")) return;
  const pf = loadPortfolioState();
  pf.closed = [];
  savePortfolioState(pf, true);
  renderPortfolioView();
}

function renderPortfolioView(){
  const wrap = document.getElementById("portfolioView");
  if(!wrap) return;

  const pf = loadPortfolioState();
  const maxS = pf.maxSlots || MAX_PORTFOLIO_POSITIONS;
  updatePortfolioTabBadge(pf);

  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand("EUR/USD");
  const sharedFx = (typeof getChartUsdToEurRate === "function") ? getChartUsdToEurRate() : 0.92;
  const eurToUsd = sharedFx > 0 ? (1 / sharedFx) : 1.087;

  let totalInvestedEur = 0;
  let totalCurrentValEur = 0;

  const enriched = pf.open.map(pos => {
    const { priceUsd, priceEur } = getLivePriceAndFxForSym(pos.sym, sharedFx);
    const entryEur = Number(pos.entryPriceEur) || 0;
    const entryUsd = Number(pos.entryPriceUsd) > 0 ? Number(pos.entryPriceUsd) : (entryEur * eurToUsd);
    const curEur = priceEur > 0 ? priceEur : entryEur;
    const curUsd = priceUsd > 0 ? priceUsd : (curEur * eurToUsd);

    const tgtPct = Number(pos.targetPct || 0);
    const tgtEur = Number(pos.targetPriceEur) > 0 ? Number(pos.targetPriceEur) : (entryEur * (1 + tgtPct / 100));
    const tgtUsd = Number(pos.targetPriceUsd) > 0 ? Number(pos.targetPriceUsd) : (tgtEur * eurToUsd);

    const invEur = Number(pos.investedEur) || 0;
    const curValEur = (entryEur > 0 && curEur > 0) ? (invEur * (curEur / entryEur)) : invEur;
    const pnlEur = curValEur - invEur;
    const pnlPct = invEur > 0 ? (pnlEur / invEur) * 100 : 0;

    totalInvestedEur += invEur;
    totalCurrentValEur += curValEur;

    const sStr = (pos.sDoy !== undefined && typeof doyToStr === "function") ? doyToStr(pos.sDoy) : (pos.entryDate || "");
    const eStr = (pos.eDoy !== undefined && typeof doyToStr === "function") ? doyToStr(pos.eDoy) : (pos.endDate || "");
    const daysInfo = getPositionDaysProgress(pos);
    const maxDropPct = computePositionMaxDropPct(pos);

    return Object.assign({}, pos, {
      entryEur, entryUsd, curEur, curUsd, tgtEur, tgtUsd,
      curValEur, pnlEur, pnlPct, sStr, eStr,
      daysInfo, maxDropPct
    });
  });

  const realizedPnlEur = pf.closed.reduce((acc, h) => acc + (Number(h.pnlEur) || 0), 0);
  const openPnlEur = totalCurrentValEur - totalInvestedEur;
  const freeCashEur = Math.max(0, (pf.budgetEur || 30000) - totalInvestedEur);
  const fmtE = v => v.toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
  const fmtP = v => Math.abs(v) < 10 ? Number(v).toFixed(3) : Number(v).toFixed(2);
  const escAttr = s => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const posRowsHtml = enriched.length === 0
    ? '<tr><td colspan="12" style="text-align:center;padding:24px;color:#64748b">Nu ai poziții deschise în Portfolio. Apasă <b>+ Buy</b> din Screener, Favorite sau Seasonal Chart pentru a adăuga un pattern.</td></tr>'
    : enriched.map(p => {
        const pnlCls = p.pnlEur >= 0 ? "pos" : "neg";
        const escSym = String(p.sym || "").replace(/'/g, "\\'");
        const escCyc = String(p.cycle || "all").replace(/'/g, "\\'");

        // Bara progres zile
        const dPct = p.daysInfo.pctElapsed;
        const dColor = p.daysInfo.remDays === 0 ? "#0f766e" : (dPct >= 75 ? "#f59e0b" : "#009bb0");
        const daysBarHtml =
          '<div style="min-width:118px;text-align:right">' +
            '<div style="font-weight:700;color:#0f172a">' + p.sStr + ' – ' + p.eStr + '</div>' +
            '<div style="font-size:10px;color:#475569;margin-top:1px">' +
              (p.daysInfo.remDays === 0 ? '<b>0 zile</b> (Finalizat)' : ('<b>' + p.daysInfo.remDays + '</b> / ' + p.daysInfo.totalDays + ' zile rămase')) +
              ' (' + Math.round(dPct) + '%)' +
            '</div>' +
            '<div style="width:100%;height:5px;background:#e2e8f0;border-radius:3px;overflow:hidden;margin-top:3px">' +
              '<div style="width:' + dPct.toFixed(1) + '%;height:100%;background:' + dColor + ';transition:width .25s"></div>' +
            '</div>' +
          '</div>';

        // Bara progres P&L (verde spre Target %, rosu gradient spre Max Drop istoric)
        let pnlBarFill = 0;
        let pnlBarBg = "#10b981";
        let pnlSubLbl = "";
        if(p.pnlPct >= 0){
          const tgt = Math.max(0.5, Number(p.targetPct) || 5);
          pnlBarFill = Math.min(100, (p.pnlPct / tgt) * 100);
          pnlBarBg = "linear-gradient(90deg, #34d399, #009bb0)";
          pnlSubLbl = Math.round(pnlBarFill) + "% din Target (" + (p.targetPct >= 0 ? "+" : "") + Number(p.targetPct || 0).toFixed(1) + "%)";
        } else {
          const dropRef = Math.max(0.5, p.maxDropPct);
          pnlBarFill = Math.min(100, (Math.abs(p.pnlPct) / dropRef) * 100);
          pnlBarBg = "linear-gradient(90deg, #fbbf24 0%, #f97316 45%, #dc2626 100%)";
          pnlSubLbl = Math.round(pnlBarFill) + "% din Max Drop (-" + dropRef.toFixed(1) + "%)";
        }

        const pnlCellHtml =
          '<div style="min-width:138px;text-align:right">' +
            '<div class="' + pnlCls + '"><b>' + (p.pnlEur >= 0 ? "+" : "") + fmtE(p.pnlEur) + ' (' + (p.pnlPct >= 0 ? "+" : "") + p.pnlPct.toFixed(2) + '%)</b></div>' +
            '<div style="font-size:9.5px;color:#64748b;margin-top:1px">' + pnlSubLbl + '</div>' +
            '<div style="width:100%;height:5px;background:#e2e8f0;border-radius:3px;overflow:hidden;margin-top:3px">' +
              '<div style="width:' + pnlBarFill.toFixed(1) + '%;height:100%;background:' + pnlBarBg + ';transition:width .25s"></div>' +
            '</div>' +
          '</div>';

        return '<tr class="scr-row" onclick="openChartPatternInNewTab(\'' + escSym + '\',' + (p.sDoy || 0) + ',' + (p.eDoy || 0) + ',\'long\',' + (p.yrsCount || 99) + ',\'' + escCyc + '\',0)">' +
          '<td style="text-align:center" onclick="event.stopPropagation()">' +
            '<div style="display:inline-flex;gap:4px">' +
              '<button type="button" onclick="closePortfolioPosition(\'' + p.id + '\')" title="Închide poziția la prețul curent" style="background:#009bb0;color:#fff;border:none;border-radius:3px;padding:3px 7px;font-size:10.5px;font-weight:700;cursor:pointer">Sell</button>' +
              '<button type="button" onclick="removePortfolioPosition(\'' + p.id + '\')" title="Șterge fără istoric" style="background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;border-radius:3px;padding:3px 6px;font-size:10.5px;font-weight:700;cursor:pointer">✕</button>' +
            '</div>' +
          '</td>' +
          '<td style="text-align:left"><b style="color:#009bb0">' + p.sym + '</b></td>' +
          '<td style="text-align:left">' + (p.name || p.sym) + '</td>' +
          '<td>' + daysBarHtml + '</td>' +
          '<td>' + (p.entryDate || "") + '</td>' +
          '<td onclick="event.stopPropagation()" style="text-align:right">' +
            '<div style="display:inline-flex;align-items:center;gap:4px;justify-content:flex-end">' +
              '<span>' + fmtP(p.entryUsd) + ' $ /</span>' +
              '<input type="number" step="any" value="' + p.entryEur.toFixed(2) + '" ' +
              'onchange="updatePortfolioEntryPriceEur(\'' + p.id + '\',this.value)" ' +
              'onkeydown="if(event.key===\'Enter\')this.blur()" ' +
              'title="Click pentru a modifica prețul de intrare în EUR (actualizează automat USD și Target)" ' +
              'style="width:72px;padding:2px 5px;border:1px solid #94a3b8;border-radius:4px;font-size:11.5px;font-weight:700;text-align:right;background:#f8fafc;color:#0f172a">' +
              '<span>€</span>' +
            '</div>' +
          '</td>' +
          '<td><b>' + fmtP(p.curUsd) + ' $ / ' + fmtP(p.curEur) + ' €</b></td>' +
          '<td style="color:#0f766e;font-weight:700">' + fmtP(p.tgtUsd) + ' $ / ' + fmtP(p.tgtEur) + ' €</td>' +
          '<td>' + fmtE(p.investedEur || 0) + '</td>' +
          '<td>' + pnlCellHtml + '</td>' +
          '<td>' + (Number(p.targetPct || 0) >= 0 ? "+" : "") + Number(p.targetPct || 0).toFixed(2) + '%</td>' +
          '<td style="text-align:left" onclick="event.stopPropagation()">' +
            '<input type="text" value="' + escAttr(p.comment || "") + '" placeholder="Comentariu pattern..." ' +
            'onchange="updatePortfolioPositionComment(\'' + p.id + '\',this.value)" ' +
            'onkeydown="if(event.key===\'Enter\')this.blur()" ' +
            'style="width:100%;padding:4px 7px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;background:#fff;color:#1e293b">' +
          '</td>' +
        '</tr>';
      }).join("");

  const histRowsHtml = pf.closed.length === 0
    ? '<tr><td colspan="8" style="text-align:center;padding:16px;color:#94a3b8">Nicio tranzacție închisă încă.</td></tr>'
    : pf.closed.map(h => {
        const cls = (h.pnlEur || 0) >= 0 ? "pos" : "neg";
        const sStr = (h.sDoy !== undefined && typeof doyToStr === "function") ? doyToStr(h.sDoy) : "";
        const eStr = (h.eDoy !== undefined && typeof doyToStr === "function") ? doyToStr(h.eDoy) : "";
        return '<tr>' +
          '<td style="text-align:left"><b>' + h.sym + '</b> (' + (h.name || h.sym) + ')</td>' +
          '<td>' + sStr + ' – ' + eStr + '</td>' +
          '<td>' + (h.entryDate || "") + ' → ' + (h.sellDate || "") + '</td>' +
          '<td>' + fmtP(h.entryPriceEur || 0) + ' €</td>' +
          '<td>' + fmtP(h.exitPriceEur || 0) + ' €</td>' +
          '<td>' + fmtE(h.investedEur || 0) + '</td>' +
          '<td class="' + cls + '"><b>' + ((h.pnlEur || 0) >= 0 ? "+" : "") + fmtE(h.pnlEur || 0) + ' (' + ((h.pnlPct || 0) >= 0 ? "+" : "") + Number(h.pnlPct || 0).toFixed(2) + '%)</b></td>' +
          '<td style="text-align:left;color:#475569">' + escAttr(h.comment || "") + '</td>' +
        '</tr>';
      }).join("");

  wrap.innerHTML =
    '<div class="scr-banner">' +
      '<h2>💼 Seasonax 4Y Alpha Portfolio (' + pf.open.length + ' / ' + maxS + ' Poziții)</h2>' +
      '<p>Fiecare poziție păstrează fereastra sezonieră, barele de progres (zile &amp; risc Max Drop) și comentariul propriu.</p>' +
    '</div>' +
    '<div style="padding:14px">' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:14px">' +
        '<div class="card">' +
          '<div style="font-size:11px;color:#64748b;font-weight:700">BUGET TOTAL (€)</div>' +
          '<input type="number" value="' + (pf.budgetEur || 30000) + '" onchange="updatePortfolioConfig(\'budgetEur\',this.value)" style="margin-top:4px;width:100%;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:15px;font-weight:800;color:#0f172a">' +
        '</div>' +
        '<div class="card">' +
          '<div style="font-size:11px;color:#64748b;font-weight:700">SLOTURI MAXIME</div>' +
          '<input type="number" step="1" min="1" max="100" value="' + maxS + '" onchange="updatePortfolioConfig(\'maxSlots\',this.value)" style="margin-top:4px;width:100%;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:15px;font-weight:800;color:#009bb0">' +
        '</div>' +
        '<div class="card">' +
          '<div style="font-size:11px;color:#64748b;font-weight:700">CAPITAL INVESTIT / LIBER</div>' +
          '<div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:6px">' + fmtE(totalInvestedEur) + ' <span style="font-size:11px;color:#64748b;font-weight:600">/ ' + fmtE(freeCashEur) + '</span></div>' +
        '</div>' +
        '<div class="card">' +
          '<div style="font-size:11px;color:#64748b;font-weight:700">PROFIT DESCHIS (UNREALIZED)</div>' +
          '<div style="font-size:16px;font-weight:800;margin-top:6px;color:' + (openPnlEur >= 0 ? "#009bb0" : "#e0483e") + '">' + (openPnlEur >= 0 ? "+" : "") + fmtE(openPnlEur) + '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div style="font-size:11px;color:#64748b;font-weight:700">PROFIT ÎNCHIS (REALIZED)</div>' +
          '<div style="font-size:16px;font-weight:800;margin-top:6px;color:' + (realizedPnlEur >= 0 ? "#166534" : "#e0483e") + '">' + (realizedPnlEur >= 0 ? "+" : "") + fmtE(realizedPnlEur) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-bottom:14px">' +
        '<div style="font-weight:800;font-size:13px;color:#0f172a;margin-bottom:8px">📈 Poziții Active (' + pf.open.length + ' / ' + maxS + ')</div>' +
        '<div class="twrap" style="max-height:520px">' +
          '<table>' +
            '<thead><tr>' +
              '<th style="text-align:center">Acțiuni</th>' +
              '<th>Simbol</th>' +
              '<th>Companie</th>' +
              '<th>Fereastră &amp; Zile Rămase</th>' +
              '<th>Data Buy</th>' +
              '<th>Preț Intrare ($ / €)</th>' +
              '<th>Preț Curent</th>' +
              '<th>Target (4Y+SX)</th>' +
              '<th>Investit</th>' +
              '<th>P&amp;L Curent &amp; Risc</th>' +
              '<th>Target %</th>' +
              '<th style="text-align:left">Comentariu Pattern</th>' +
            '</tr></thead>' +
            '<tbody>' + posRowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<span style="font-weight:800;font-size:13px;color:#0f172a">📜 Istoric Poziții Închise (' + pf.closed.length + ')</span>' +
          (pf.closed.length ? '<button class="btn" onclick="clearPortfolioHistory()">🗑 Golește istoric</button>' : '') +
        '</div>' +
        '<div class="twrap" style="max-height:320px">' +
          '<table>' +
            '<thead><tr>' +
              '<th>Simbol</th>' +
              '<th>Fereastră</th>' +
              '<th>Perioadă</th>' +
              '<th>Intrare (€)</th>' +
              '<th>Ieșire (€)</th>' +
              '<th>Investit</th>' +
              '<th>P&amp;L Realizat</th>' +
              '<th style="text-align:left">Comentariu Pattern</th>' +
            '</tr></thead>' +
            '<tbody>' + histRowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
    '</div>';
}

setTimeout(() => {
  updatePortfolioTabBadge();
  pullPortfolioFromGithub(true);
}, 100);
