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
    entryPriceEur: Number(curEur.toFixed(4)),
    targetPriceEur: Number(targetEur.toFixed(4)),
    targetPct: Number(avgPct.toFixed(2)),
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

  let totalInvestedEur = 0;
  let totalCurrentValEur = 0;

  const enriched = pf.open.map(pos => {
    const { priceEur } = getLivePriceAndFxForSym(pos.sym, sharedFx);
    const entryEur = Number(pos.entryPriceEur) || 0;
    const curEur = priceEur > 0 ? priceEur : entryEur;
    const invEur = Number(pos.investedEur) || 0;
    const curValEur = (entryEur > 0 && curEur > 0) ? (invEur * (curEur / entryEur)) : invEur;
    const pnlEur = curValEur - invEur;
    const pnlPct = invEur > 0 ? (pnlEur / invEur) * 100 : 0;

    totalInvestedEur += invEur;
    totalCurrentValEur += curValEur;

    const sStr = (pos.sDoy !== undefined && typeof doyToStr === "function") ? doyToStr(pos.sDoy) : (pos.entryDate || "");
    const eStr = (pos.eDoy !== undefined && typeof doyToStr === "function") ? doyToStr(pos.eDoy) : (pos.endDate || "");

    return Object.assign({}, pos, { curEur, curValEur, pnlEur, pnlPct, sStr, eStr });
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
        return '<tr class="scr-row" onclick="openChartPatternInNewTab(\'' + escSym + '\',' + (p.sDoy || 0) + ',' + (p.eDoy || 0) + ',\'long\',' + (p.yrsCount || 99) + ',\'' + escCyc + '\',0)">' +
          '<td style="text-align:center" onclick="event.stopPropagation()">' +
            '<div style="display:inline-flex;gap:4px">' +
              '<button type="button" onclick="closePortfolioPosition(\'' + p.id + '\')" title="Închide poziția la prețul curent" style="background:#009bb0;color:#fff;border:none;border-radius:3px;padding:3px 7px;font-size:10.5px;font-weight:700;cursor:pointer">Sell</button>' +
              '<button type="button" onclick="removePortfolioPosition(\'' + p.id + '\')" title="Șterge fără istoric" style="background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;border-radius:3px;padding:3px 6px;font-size:10.5px;font-weight:700;cursor:pointer">✕</button>' +
            '</div>' +
          '</td>' +
          '<td style="text-align:left"><b style="color:#009bb0">' + p.sym + '</b></td>' +
          '<td style="text-align:left">' + (p.name || p.sym) + '</td>' +
          '<td>' + p.sStr + ' – ' + p.eStr + '</td>' +
          '<td>' + (p.entryDate || "") + ' → ' + (p.endDate || "") + '</td>' +
          '<td>' + fmtP(p.entryPriceEur || 0) + ' €</td>' +
          '<td><b>' + fmtP(p.curEur || 0) + ' €</b></td>' +
          '<td style="color:#0f766e;font-weight:700">' + fmtP(p.targetPriceEur || 0) + ' €</td>' +
          '<td>' + fmtE(p.investedEur || 0) + '</td>' +
          '<td class="' + pnlCls + '"><b>' + (p.pnlEur >= 0 ? "+" : "") + fmtE(p.pnlEur) + ' (' + (p.pnlPct >= 0 ? "+" : "") + p.pnlPct.toFixed(2) + '%)</b></td>' +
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
      '<p>Fiecare poziție păstrează fereastra sezonieră și comentariul propriu al pattern-ului cumpărat.</p>' +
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
              '<th>Fereastră</th>' +
              '<th>Perioadă</th>' +
              '<th>Intrare (€)</th>' +
              '<th>Curent (€)</th>' +
              '<th>Target (€)</th>' +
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
