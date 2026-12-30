const PORTFOLIO_LS_KEY = "seasonax_4y_portfolio_v1";
const PORTFOLIO_LS_KEY_ALT = "seasonax_portfolio_v1";
const PORTFOLIO_TS_KEY = "seasonax_4y_portfolio_ts_v1";
const MAX_PORTFOLIO_POSITIONS = 20;
const PF_GH_API = ["https://api", "github", "com"].join(".") + "/repos/";
const PF_GH_RAW = ["https://raw", "githubusercontent", "com"].join(".") + "/";

let pfCloudPushTimer = null;

function normalizePortfolioObj(raw){
  if(!raw || typeof raw !== "object") return null;
  const pos = Array.isArray(raw.positions) ? raw.positions : (Array.isArray(raw.items) ? raw.items : []);
  const hist = Array.isArray(raw.history) ? raw.history : (Array.isArray(raw.closed) ? raw.closed : []);
  return {
    updatedAt: Number(raw.updatedAt) || 0,
    totalCapitalEur: Number(raw.totalCapitalEur || raw.budgetEur || raw.capitalEur) || 50000,
    maxAllocPct: Number(raw.maxAllocPct || raw.allocPct) || 5,
    positions: pos,
    history: hist
  };
}

function getRemotePortfolioFromProfiles(){
  try{
    if(typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && typeof SAVED_SCREENER_PROFILES === "object"){
      return normalizePortfolioObj(SAVED_SCREENER_PROFILES.__PORTFOLIO__ || SAVED_SCREENER_PROFILES.__PORTFOLIO_DATA__);
    }
  }catch(e){}
  return null;
}

function getDefaultPortfolioState(){
  const fromProf = getRemotePortfolioFromProfiles();
  if(fromProf && (fromProf.positions.length > 0 || fromProf.history.length > 0 || fromProf.updatedAt > 0)){
    return fromProf;
  }
  const base = (typeof DEFAULT_PORTFOLIO_DATA !== "undefined" && DEFAULT_PORTFOLIO_DATA)
    ? normalizePortfolioObj(DEFAULT_PORTFOLIO_DATA)
    : null;
  return base || {
    updatedAt: 0,
    totalCapitalEur: 50000,
    maxAllocPct: 5,
    positions: [],
    history: []
  };
}

function loadPortfolioState(){
  const candidates = [];
  [PORTFOLIO_LS_KEY, PORTFOLIO_LS_KEY_ALT].forEach(k => {
    try{
      const raw = JSON.parse(localStorage.getItem(k) || "null");
      const norm = normalizePortfolioObj(raw);
      if(norm) candidates.push(norm);
    }catch(e){}
  });
  const fromProf = getRemotePortfolioFromProfiles();
  if(fromProf) candidates.push(fromProf);
  const def = getDefaultPortfolioState();
  if(def) candidates.push(def);

  const nonEmpty = candidates.filter(c => c.positions.length > 0 || c.history.length > 0);
  if(nonEmpty.length > 0){
    nonEmpty.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return nonEmpty[0];
  }
  candidates.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return candidates[0] || { updatedAt: 0, totalCapitalEur: 50000, maxAllocPct: 5, positions: [], history: [] };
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
    const apiUrl = PF_GH_API + cfg.repo + "/contents/profiles.js";
    const headers = { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" };

    for(let attempt = 0; attempt < 2; attempt++){
      let sha = null;
      let profilesObj = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && typeof SAVED_SCREENER_PROFILES === "object")
        ? Object.assign({}, SAVED_SCREENER_PROFILES)
        : {};

      const getRes = await fetch(apiUrl + "?t=" + Date.now() + "_" + attempt, { headers, cache: "no-store" });
      if(getRes.ok){
        const j = await getRes.json();
        sha = j.sha;
        if(j.content){
          const bin = atob(j.content.replace(/\s+/g, ""));
          const bytes = new Uint8Array(bin.length);
          for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const decoded = new TextDecoder().decode(bytes);
          const eqIdx = decoded.indexOf("=");
          if(eqIdx !== -1){
            let jsStr = decoded.slice(eqIdx + 1).trim();
            if(jsStr.endsWith(";")) jsStr = jsStr.slice(0, -1).trim();
            const parsed = JSON.parse(jsStr);
            if(parsed && typeof parsed === "object") profilesObj = parsed;
          }
        }
      }

      profilesObj.__PORTFOLIO__ = pf;
      const fileTxt = "var SAVED_SCREENER_PROFILES = " + JSON.stringify(profilesObj, null, 2) + ";\n";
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
        window.SAVED_SCREENER_PROFILES = profilesObj;
        return true;
      }
    }
  }catch(e){}
  return false;
}

async function pullPortfolioFromGithub(forceRender){
  const cfg = getPfGithubCfg();
  let remotePf = getRemotePortfolioFromProfiles();

  if(cfg && cfg.repo){
    try{
      let decoded = null;
      if(cfg.token){
        const res = await fetch(PF_GH_API + cfg.repo + "/contents/profiles.js?t=" + Date.now(), {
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
        const rawRes = await fetch(PF_GH_RAW + cfg.repo + "/main/profiles.js?t=" + Date.now(), { cache: "no-store" }).catch(() => null);
        if(rawRes && rawRes.ok) decoded = await rawRes.text();
      }
      if(decoded){
        const eqIdx = decoded.indexOf("=");
        if(eqIdx !== -1){
          let jsStr = decoded.slice(eqIdx + 1).trim();
          if(jsStr.endsWith(";")) jsStr = jsStr.slice(0, -1).trim();
          const parsed = JSON.parse(jsStr);
          if(parsed && typeof parsed === "object"){
            window.SAVED_SCREENER_PROFILES = parsed;
            remotePf = normalizePortfolioObj(parsed.__PORTFOLIO__ || parsed.__PORTFOLIO_DATA__);
          }
        }
      }
    }catch(e){}
  }

  if(!remotePf || typeof remotePf !== "object") return false;

  const localPf = loadPortfolioState();
  const localTs = Number(localStorage.getItem(PORTFOLIO_TS_KEY) || localPf.updatedAt || 0);
  const remoteTs = Number(remotePf.updatedAt) || 0;
  const localEmpty = localPf.positions.length === 0 && localPf.history.length === 0;
  const remoteHasData = remotePf.positions.length > 0 || remotePf.history.length > 0;

  if(remoteTs > localTs || (localEmpty && remoteHasData)){
    const merged = Object.assign({}, remotePf, { updatedAt: remoteTs || Date.now() });
    try{
      const jsonStr = JSON.stringify(merged);
      localStorage.setItem(PORTFOLIO_LS_KEY, jsonStr);
      localStorage.setItem(PORTFOLIO_LS_KEY_ALT, jsonStr);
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
  try{
    const jsonStr = JSON.stringify(pf);
    localStorage.setItem(PORTFOLIO_LS_KEY, jsonStr);
    localStorage.setItem(PORTFOLIO_LS_KEY_ALT, jsonStr);
    localStorage.setItem(PORTFOLIO_TS_KEY, String(pf.updatedAt));
  }catch(e){}
  updatePortfolioTabBadge(pf);

  clearTimeout(pfCloudPushTimer);
  if(immediate){
    pushPortfolioToGithub(pf);
  } else {
    pfCloudPushTimer = setTimeout(() => { pushPortfolioToGithub(pf); }, 800);
  }
}

function updatePortfolioTabBadge(pfArg){
  const pf = pfArg || loadPortfolioState();
  const tab = document.getElementById("tabPortfolio");
  if(tab){
    tab.textContent = "💼 Portfolio (" + pf.positions.length + "/" + MAX_PORTFOLIO_POSITIONS + ")";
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
      Number(f.eDoy) === Number(eDoy) &&
      String(f.cycle || "all") === String(cycle || "all")
    );
    if(match && match.comment && String(match.comment).trim() !== "") return String(match.comment).trim();
  }
  if(typeof getNoteForPattern === "function"){
    const patNote = getNoteForPattern(sym, sDoy, eDoy, cycle);
    if(patNote && String(patNote).trim() !== "") return String(patNote).trim();
  }
  return "";
}

function addPatternObjectToPortfolio(item){
  if(!item || !item.sym) return;
  const pf = loadPortfolioState();
  if(pf.positions.length >= MAX_PORTFOLIO_POSITIONS){
    alert("Portofoliul a atins limita maximă de " + MAX_PORTFOLIO_POSITIONS + " poziții active!");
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
  const targetEur = targetUsd > 0 ? (targetUsd * usdToEur) : (Number(item.targetPriceEur) || 0);

  const allocEur = (pf.totalCapitalEur * (pf.maxAllocPct || 5)) / 100;
  const shares = curEur > 0 ? (allocEur / curEur) : 0;
  const patComment = resolvePatternCommentForBuy(sym, sDoy, eDoy, cycle, item.comment);

  if(patComment && typeof saveNoteForPattern === "function"){
    saveNoteForPattern(sym, sDoy, eDoy, cycle, patComment);
  }

  const pos = {
    id: "pos_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    favKey: sym + "_" + sDoy + "_" + eDoy + "_" + cycle,
    sym,
    name: item.name || sym,
    sec: item.sec || "",
    sDoy,
    eDoy,
    sStr: item.sStr || (typeof doyToStr === "function" ? doyToStr(sDoy) : ""),
    eStr: item.eStr || (typeof doyToStr === "function" ? doyToStr(eDoy) : ""),
    days: Number(item.days) || (((eDoy - sDoy + 365) % 365) || 1),
    cycle,
    yrsCount: Number(item.yrsCount) || 40,
    buyDate: new Date().toISOString().slice(0, 10),
    entryUsd: curUsd,
    entryEur: curEur,
    targetUsd,
    targetEur,
    expectedPct: avgPct,
    allocPct: pf.maxAllocPct || 5,
    investedEur: allocEur,
    shares,
    comment: patComment
  };

  pf.positions.unshift(pos);
  savePortfolioState(pf, true);
  renderPortfolioView();

  const badge = document.getElementById("statusBadge");
  if(badge){
    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = "✅ " + sym + " (" + pos.sStr + " – " + pos.eStr + ") adăugat în Portfolio (" + pf.positions.length + "/" + MAX_PORTFOLIO_POSITIONS + ")!";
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
  const yrsCount = st.chartExamYears || parseInt(document.getElementById("chartExamYears")?.value || "40", 10);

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
      sDoy, eDoy, sStr: typeof doyToStr === "function" ? doyToStr(sDoy) : "", eStr: typeof doyToStr === "function" ? doyToStr(eDoy) : "",
      days: dur, cycle, yrsCount, avgRet, avgTarget: avgRet,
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
  if(field === "totalCapitalEur" && num > 0) pf.totalCapitalEur = num;
  else if(field === "maxAllocPct" && num > 0 && num <= 100) pf.maxAllocPct = num;
  savePortfolioState(pf);
  renderPortfolioView();
}

function updatePortfolioPositionComment(posId, text){
  const pf = loadPortfolioState();
  const pos = pf.positions.find(p => p.id === posId);
  if(!pos) return;
  const clean = String(text || "");
  pos.comment = clean;
  savePortfolioState(pf);

  if(typeof saveNoteForPattern === "function") saveNoteForPattern(pos.sym, pos.sDoy, pos.eDoy, pos.cycle, clean);
  if(typeof updateFavoriteComment === "function") updateFavoriteComment(pos.sym, clean, pos.sDoy, pos.eDoy, pos.cycle);
  if(typeof renderScreenerTable === "function") renderScreenerTable();
}

function closePortfolioPosition(posId){
  const pf = loadPortfolioState();
  const idx = pf.positions.findIndex(p => p.id === posId);
  if(idx === -1) return;
  const pos = pf.positions[idx];

  const { priceUsd, priceEur } = getLivePriceAndFxForSym(pos.sym);
  const exitUsd = priceUsd > 0 ? priceUsd : (pos.entryUsd || 0);
  const exitEur = priceEur > 0 ? priceEur : (pos.entryEur || 0);
  const pnlEur = pos.entryEur > 0 ? ((exitEur - pos.entryEur) / pos.entryEur) * pos.investedEur : 0;
  const pnlPct = pos.entryEur > 0 ? ((exitEur - pos.entryEur) / pos.entryEur) * 100 : 0;

  pf.positions.splice(idx, 1);
  pf.history.unshift({
    id: pos.id, sym: pos.sym, name: pos.name, sStr: pos.sStr, eStr: pos.eStr,
    buyDate: pos.buyDate, sellDate: new Date().toISOString().slice(0, 10),
    entryUsd: pos.entryUsd, exitUsd, investedEur: pos.investedEur, pnlEur, pnlPct,
    comment: pos.comment || ""
  });

  savePortfolioState(pf, true);
  renderPortfolioView();
}

function removePortfolioPosition(posId){
  const pf = loadPortfolioState();
  pf.positions = pf.positions.filter(p => p.id !== posId);
  savePortfolioState(pf, true);
  renderPortfolioView();
}

function clearPortfolioHistory(){
  if(!confirm("Sigur vrei să ștergi istoricul tranzacțiilor închise?")) return;
  const pf = loadPortfolioState();
  pf.history = [];
  savePortfolioState(pf, true);
  renderPortfolioView();
}

function renderPortfolioView(){
  const wrap = document.getElementById("portfolioView");
  if(!wrap) return;

  const pf = loadPortfolioState();
  updatePortfolioTabBadge(pf);

  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand("EUR/USD");
  const sharedFx = (typeof getChartUsdToEurRate === "function") ? getChartUsdToEurRate() : 0.92;

  let totalInvestedEur = 0;
  let totalCurrentValEur = 0;

  const enriched = pf.positions.map(pos => {
    const { priceUsd, priceEur } = getLivePriceAndFxForSym(pos.sym, sharedFx);
    const curUsd = priceUsd > 0 ? priceUsd : (pos.entryUsd || 0);
    const curEur = priceEur > 0 ? priceEur : (pos.entryEur || 0);
    const invEur = Number(pos.investedEur) || 0;
    const curValEur = (pos.entryEur > 0 && curEur > 0) ? (invEur * (curEur / pos.entryEur)) : invEur;
    const pnlEur = curValEur - invEur;
    const pnlPct = invEur > 0 ? (pnlEur / invEur) * 100 : 0;

    totalInvestedEur += invEur;
    totalCurrentValEur += curValEur;

    return Object.assign({}, pos, { curUsd, curEur, curValEur, pnlEur, pnlPct });
  });

  const realizedPnlEur = pf.history.reduce((acc, h) => acc + (Number(h.pnlEur) || 0), 0);
  const openPnlEur = totalCurrentValEur - totalInvestedEur;
  const freeCashEur = Math.max(0, pf.totalCapitalEur - totalInvestedEur);
  const fmtE = v => v.toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
  const fmtP = v => Math.abs(v) < 10 ? v.toFixed(3) : v.toFixed(2);
  const escAttr = s => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const posRowsHtml = enriched.length === 0
    ? '<tr><td colspan="12" style="text-align:center;padding:24px;color:#64748b">Nu ai poziții deschise în Portfolio. Apasă <b>+ Buy</b> din Screener, Favorite sau Seasonal Chart pentru a adăuga un pattern.</td></tr>'
    : enriched.map(p => {
        const pnlCls = p.pnlEur >= 0 ? "pos" : "neg";
        const escSym = String(p.sym || "").replace(/'/g, "\\'");
        const escCyc = String(p.cycle || "all").replace(/'/g, "\\'");
        return '<tr class="scr-row" onclick="openChartPatternInNewTab(\'' + escSym + '\',' + (p.sDoy || 0) + ',' + (p.eDoy || 0) + ',\'long\',' + (p.yrsCount || 40) + ',\'' + escCyc + '\',0)">' +
          '<td style="text-align:center" onclick="event.stopPropagation()">' +
            '<div style="display:inline-flex;gap:4px">' +
              '<button type="button" onclick="closePortfolioPosition(\'' + p.id + '\')" title="Închide poziția la prețul curent" style="background:#009bb0;color:#fff;border:none;border-radius:3px;padding:3px 7px;font-size:10.5px;font-weight:700;cursor:pointer">Sell</button>' +
              '<button type="button" onclick="removePortfolioPosition(\'' + p.id + '\')" title="Șterge fără istoric" style="background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;border-radius:3px;padding:3px 6px;font-size:10.5px;font-weight:700;cursor:pointer">✕</button>' +
            '</div>' +
          '</td>' +
          '<td style="text-align:left"><b style="color:#009bb0">' + p.sym + '</b></td>' +
          '<td style="text-align:left">' + (p.name || p.sym) + '</td>' +
          '<td>' + (p.sStr || "") + ' – ' + (p.eStr || "") + '</td>' +
          '<td>' + (p.buyDate || "") + '</td>' +
          '<td>' + fmtP(p.entryUsd || 0) + ' $ / ' + fmtP(p.entryEur || 0) + ' €</td>' +
          '<td><b>' + fmtP(p.curUsd || 0) + ' $ / ' + fmtP(p.curEur || 0) + ' €</b></td>' +
          '<td style="color:#0f766e;font-weight:700">' + fmtP(p.targetUsd || 0) + ' $ / ' + fmtP(p.targetEur || 0) + ' €</td>' +
          '<td>' + fmtE(p.investedEur || 0) + '</td>' +
          '<td class="' + pnlCls + '"><b>' + (p.pnlEur >= 0 ? "+" : "") + fmtE(p.pnlEur) + ' (' + (p.pnlPct >= 0 ? "+" : "") + p.pnlPct.toFixed(2) + '%)</b></td>' +
          '<td>' + (p.expectedPct >= 0 ? "+" : "") + Number(p.expectedPct || 0).toFixed(2) + '%</td>' +
          '<td style="text-align:left" onclick="event.stopPropagation()">' +
            '<input type="text" value="' + escAttr(p.comment || "") + '" placeholder="Comentariu pattern..." ' +
            'onchange="updatePortfolioPositionComment(\'' + p.id + '\',this.value)" ' +
            'onkeydown="if(event.key===\'Enter\')this.blur()" ' +
            'style="width:100%;padding:4px 7px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;background:#fff;color:#1e293b">' +
          '</td>' +
        '</tr>';
      }).join("");

  const histRowsHtml = pf.history.length === 0
    ? '<tr><td colspan="8" style="text-align:center;padding:16px;color:#94a3b8">Nicio tranzacție închisă încă.</td></tr>'
    : pf.history.map(h => {
        const cls = (h.pnlEur || 0) >= 0 ? "pos" : "neg";
        return '<tr>' +
          '<td style="text-align:left"><b>' + h.sym + '</b> (' + (h.name || h.sym) + ')</td>' +
          '<td>' + (h.sStr || "") + ' – ' + (h.eStr || "") + '</td>' +
          '<td>' + (h.buyDate || "") + ' → ' + (h.sellDate || "") + '</td>' +
          '<td>' + fmtP(h.entryUsd || 0) + ' $</td>' +
          '<td>' + fmtP(h.exitUsd || 0) + ' $</td>' +
          '<td>' + fmtE(h.investedEur || 0) + '</td>' +
          '<td class="' + cls + '"><b>' + ((h.pnlEur || 0) >= 0 ? "+" : "") + fmtE(h.pnlEur || 0) + ' (' + ((h.pnlPct || 0) >= 0 ? "+" : "") + Number(h.pnlPct || 0).toFixed(2) + '%)</b></td>' +
          '<td style="text-align:left;color:#475569">' + escAttr(h.comment || "") + '</td>' +
        '</tr>';
      }).join("");

  wrap.innerHTML =
    '<div class="scr-banner">' +
      '<h2>💼 Seasonax 4Y Alpha Portfolio (' + pf.positions.length + ' / ' + MAX_PORTFOLIO_POSITIONS + ' Poziții)</h2>' +
      '<p>Fiecare poziție păstrează fereastra sezonieră și comentariul propriu al pattern-ului cumpărat.</p>' +
    '</div>' +
    '<div style="padding:14px">' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:14px">' +
        '<div class="card">' +
          '<div style="font-size:11px;color:#64748b;font-weight:700">CAPITAL TOTAL (€)</div>' +
          '<input type="number" value="' + pf.totalCapitalEur + '" onchange="updatePortfolioConfig(\'totalCapitalEur\',this.value)" style="margin-top:4px;width:100%;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:15px;font-weight:800;color:#0f172a">' +
        '</div>' +
        '<div class="card">' +
          '<div style="font-size:11px;color:#64748b;font-weight:700">ALOCARE PER POZIȚIE (%)</div>' +
          '<input type="number" step="0.5" min="1" max="100" value="' + pf.maxAllocPct + '" onchange="updatePortfolioConfig(\'maxAllocPct\',this.value)" style="margin-top:4px;width:100%;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:15px;font-weight:800;color:#009bb0">' +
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
        '<div style="font-weight:800;font-size:13px;color:#0f172a;margin-bottom:8px">📈 Poziții Active (' + pf.positions.length + ' / ' + MAX_PORTFOLIO_POSITIONS + ')</div>' +
        '<div class="twrap" style="max-height:520px">' +
          '<table>' +
            '<thead><tr>' +
              '<th style="text-align:center">Acțiuni</th>' +
              '<th>Simbol</th>' +
              '<th>Companie</th>' +
              '<th>Fereastră</th>' +
              '<th>Data Buy</th>' +
              '<th>Preț Intrare</th>' +
              '<th>Preț Curent</th>' +
              '<th>Target (4Y+SX)</th>' +
              '<th>Investit</th>' +
              '<th>P&amp;L Curent</th>' +
              '<th>Target %</th>' +
              '<th style="text-align:left">Comentariu Pattern</th>' +
            '</tr></thead>' +
            '<tbody>' + posRowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<span style="font-weight:800;font-size:13px;color:#0f172a">📜 Istoric Poziții Închise (' + pf.history.length + ')</span>' +
          (pf.history.length ? '<button class="btn" onclick="clearPortfolioHistory()">🗑 Golește istoric</button>' : '') +
        '</div>' +
        '<div class="twrap" style="max-height:320px">' +
          '<table>' +
            '<thead><tr>' +
              '<th>Simbol</th>' +
              '<th>Fereastră</th>' +
              '<th>Perioadă</th>' +
              '<th>Intrare</th>' +
              '<th>Ieșire</th>' +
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
  pullPortfolioFromGithub(false);
}, 200);
