const PORTFOLIO_LS_KEY = "seasonax_portfolio_v1";
const MAX_PORTFOLIO_POSITIONS = 20;

function getDefaultPortfolioState(){
  const base = (typeof DEFAULT_PORTFOLIO_DATA !== "undefined" && DEFAULT_PORTFOLIO_DATA)
    ? JSON.parse(JSON.stringify(DEFAULT_PORTFOLIO_DATA))
    : {};
  return {
    totalCapitalEur: Number(base.totalCapitalEur) || 50000,
    maxAllocPct: Number(base.maxAllocPct) || 5,
    positions: Array.isArray(base.positions) ? base.positions : [],
    history: Array.isArray(base.history) ? base.history : []
  };
}

function loadPortfolioState(){
  try{
    const raw = localStorage.getItem(PORTFOLIO_LS_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(parsed && typeof parsed === "object"){
        return {
          totalCapitalEur: Number(parsed.totalCapitalEur) || 50000,
          maxAllocPct: Number(parsed.maxAllocPct) || 5,
          positions: Array.isArray(parsed.positions) ? parsed.positions : [],
          history: Array.isArray(parsed.history) ? parsed.history : []
        };
      }
    }
  }catch(e){}
  return getDefaultPortfolioState();
}

function savePortfolioState(pf){
  try{
    localStorage.setItem(PORTFOLIO_LS_KEY, JSON.stringify(pf));
  }catch(e){}
  updatePortfolioTabBadge(pf);
}

function updatePortfolioTabBadge(pfArg){
  const pf = pfArg || loadPortfolioState();
  const tab = document.getElementById("tabPortfolio");
  if(tab){
    tab.textContent = "💼 Portfolio (" + pf.positions.length + "/" + MAX_PORTFOLIO_POSITIONS + ")";
  }
}

function getLivePriceAndFxForSym(sym){
  if(typeof hydrateSymbolOnDemand === "function"){
    hydrateSymbolOnDemand("EUR/USD");
    hydrateSymbolOnDemand(sym);
  }
  const usdToEur = (typeof getChartUsdToEurRate === "function") ? getChartUsdToEurRate() : 0.92;
  let priceUsd = 0;
  if(typeof st !== "undefined" && st.cache && st.cache[sym] && st.cache[sym].byYr){
    if(typeof getLatestPriceForByYr === "function"){
      priceUsd = getLatestPriceForByYr(st.cache[sym].byYr);
    }
  }
  if(!priceUsd && typeof st !== "undefined" && st.sym === sym && typeof getChartLatestPriceUsd === "function"){
    priceUsd = getChartLatestPriceUsd();
  }
  return {
    priceUsd,
    priceEur: priceUsd * usdToEur,
    usdToEur
  };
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
    if(match && match.comment && String(match.comment).trim() !== ""){
      return String(match.comment).trim();
    }
  }
  if(typeof getNoteForPattern === "function"){
    const patNote = getNoteForPattern(sym, sDoy, eDoy, cycle);
    if(patNote && String(patNote).trim() !== ""){
      return String(patNote).trim();
    }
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
  const { priceUsd, priceEur, usdToEur } = getLivePriceAndFxForSym(sym);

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
  savePortfolioState(pf);
  if(typeof renderPortfolioView === "function") renderPortfolioView();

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

  if(found){
    addPatternObjectToPortfolio(found);
  }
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
    const todayIso = new Date().toISOString().slice(0, 10);
    patObj = evaluateSymbol(metaItem, st.cache[st.sym], sDoy, dur, dur, yrsCount, cycle, "long", todayIso, 0);
  }

  if(!patObj){
    const trades = Array.isArray(st.rows) ? st.rows : [];
    const n = trades.length;
    const avgRet = n ? trades.reduce((a, b) => a + b.pct, 0) / n : 0;
    const { priceUsd, priceEur } = getLivePriceAndFxForSym(st.sym);
    patObj = {
      sym: st.sym,
      name: metaItem.n || st.sym,
      sec: metaItem.sec || "",
      sDoy,
      eDoy,
      sStr: typeof doyToStr === "function" ? doyToStr(sDoy) : "",
      eStr: typeof doyToStr === "function" ? doyToStr(eDoy) : "",
      days: dur,
      cycle,
      yrsCount,
      avgRet,
      avgTarget: avgRet,
      lastPriceUsd: priceUsd,
      lastPriceEur: priceEur,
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
  if(field === "totalCapitalEur" && num > 0){
    pf.totalCapitalEur = num;
  } else if(field === "maxAllocPct" && num > 0 && num <= 100){
    pf.maxAllocPct = num;
  }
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

  if(typeof saveNoteForPattern === "function"){
    saveNoteForPattern(pos.sym, pos.sDoy, pos.eDoy, pos.cycle, clean);
  }
  if(typeof updateFavoriteComment === "function"){
    updateFavoriteComment(pos.sym, clean, pos.sDoy, pos.eDoy, pos.cycle);
  }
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
    id: pos.id,
    sym: pos.sym,
    name: pos.name,
    sStr: pos.sStr,
    eStr: pos.eStr,
    buyDate: pos.buyDate,
    sellDate: new Date().toISOString().slice(0, 10),
    entryUsd: pos.entryUsd,
    exitUsd,
    investedEur: pos.investedEur,
    pnlEur,
    pnlPct,
    comment: pos.comment || ""
  });

  savePortfolioState(pf);
  renderPortfolioView();
}

function removePortfolioPosition(posId){
  const pf = loadPortfolioState();
  pf.positions = pf.positions.filter(p => p.id !== posId);
  savePortfolioState(pf);
  renderPortfolioView();
}

function clearPortfolioHistory(){
  if(!confirm("Sigur vrei să ștergi istoricul tranzacțiilor închise?")) return;
  const pf = loadPortfolioState();
  pf.history = [];
  savePortfolioState(pf);
  renderPortfolioView();
}

function renderPortfolioView(){
  const wrap = document.getElementById("portfolioView");
  if(!wrap) return;

  const pf = loadPortfolioState();
  updatePortfolioTabBadge(pf);

  let totalInvestedEur = 0;
  let totalCurrentValEur = 0;

  const enriched = pf.positions.map(pos => {
    const { priceUsd, priceEur } = getLivePriceAndFxForSym(pos.sym);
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
        return '<tr class="scr-row" onclick="openFromScreener(\'' + escSym + '\',' + (p.sDoy || 0) + ',' + (p.eDoy || 0) + ',\'long\',' + (p.yrsCount || 40) + ',\'' + escCyc + '\',0)">' +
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
