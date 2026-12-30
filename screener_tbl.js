const SCR_COLS_LS_KEY = "seasonax_scr_col_order_v1";

function readNumFilter(ids, fallback){
  for(let i = 0; i < ids.length; i++){
    const el = document.getElementById(ids[i]);
    if(!el) continue;
    const raw = String(el.value ?? "").trim();
    if(raw === "" || raw.toLowerCase() === "all" || raw.toLowerCase() === "toate" || raw === "-" || raw === "—") continue;
    const cleaned = raw.replace(/[^0-9.\-]/g, "");
    if(cleaned === "" || cleaned === "-" || cleaned === ".") continue;
    const num = parseFloat(cleaned);
    if(!isNaN(num)) return num;
  }
  return fallback;
}

function readStrFilter(ids, fallback){
  for(let i = 0; i < ids.length; i++){
    const el = document.getElementById(ids[i]);
    if(el && el.value !== undefined && el.value !== null) return String(el.value).trim();
  }
  return fallback;
}

function getFilteredScreenerRows(){
  const maxMonths = readNumFilter(["scrMaxMonths"], 999);
  const minWin    = readNumFilter(["scrMinWin", "scrWinFilter"], 0);
  const minRet    = readNumFilter(["scrMinRet", "scrMinTarget", "scrMinCombTarget"], -999);
  const minMc     = readNumFilter(["scrMinMarketCap", "scrMinMc"], 0);
  const maxDrop   = readNumFilter(["scrMaxDrop", "scrDropFilter"], 999);
  const maxMiss   = readNumFilter(["scrMaxMiss", "scrMissFilter", "scrMaxRatari"], 999);
  const minOdds   = readNumFilter(["scrMinOdds", "scrOddsFilter"], 0);
  const minCyc    = readNumFilter(["scrMinCycles", "scrCycFilter", "scrMinCyc"], 0);
  const maxDiv    = readNumFilter(["scrMaxDiv", "scrDivFilter", "scrMaxTargetDiv"], 999);
  const histMode  = readStrFilter(["scrHistMode", "scrHistFilter", "scrFullHist"], "all");
  const q         = readStrFilter(["scrSearch", "scrSymSearch"], "").toLowerCase();

  let rows = (st.scrResults || []).filter(r => {
    const mVal = r.months !== undefined ? r.months : (r.days / 30.4375);
    if(mVal > maxMonths) return false;
    if((r.winPct || 0) < minWin) return false;

    const combVal = r.avgTarget !== undefined ? r.avgTarget : (r.avgRet || 0);
    if(combVal < minRet) return false;

    if(minMc > 1){
      const mc = r.marketCapB || 0;
      if(mc <= 0 || mc < minMc) return false;
    }

    if(maxDrop < 900){
      const dropVal = Math.abs(r.avgDropPct || 0);
      if(dropVal > maxDrop) return false;
    }

    if(minOdds > 0){
      const oddsVal = r.rOdds !== undefined ? r.rOdds : (r.winPct || 0);
      if(oddsVal < minOdds) return false;
    }

    if(minCyc > 0){
      if((r.cnt || 0) < minCyc) return false;
    }

    if(maxDiv < 900){
      const qR = r.quantRet !== undefined ? r.quantRet : (r.avgRet || 0);
      if(Math.abs((r.avgRet || 0) - qR) > maxDiv) return false;
    }

    if(maxMiss < 900){
      const tot = r.qHitTotal !== undefined ? r.qHitTotal : Math.max(0, (r.cnt || 1) - 1);
      const hits = r.combHits !== undefined ? r.combHits : (r.qHitHits || 0);
      const misses = Math.max(0, tot - hits);
      if(misses > maxMiss) return false;
    }

    if(histMode === "full" || histMode === "complete"){
      const reqYrs = r.yrsCount || 40;
      const availYrs = r.availYrsCount || 40;
      if(reqYrs < 90 && availYrs < reqYrs) return false;
      if(r.cnt !== undefined && r.cyCnt !== undefined && r.cnt < r.cyCnt) return false;
    }

    if(q && !r.sym.toLowerCase().includes(q) && !(r.name || "").toLowerCase().includes(q) && !(r.sec || "").toLowerCase().includes(q)) return false;
    return true;
  });

  const col = st.scrSortCol || "avgTarget";
  const asc = !!st.scrSortAsc;
  rows.sort((a, b) => {
    let va = a[col], vb = b[col];
    if(col === "qHitHits"){
      const ta = a.qHitTotal || 1, tb = b.qHitTotal || 1;
      va = (a.qHitHits || 0) / ta;
      vb = (b.qHitHits || 0) / tb;
    } else if(col === "combHits"){
      const ta = a.qHitTotal || 1, tb = b.qHitTotal || 1;
      va = (a.combHits || 0) / ta;
      vb = (b.combHits || 0) / tb;
    }
    if(typeof va === "string") return asc ? va.localeCompare(vb) : vb.localeCompare(va);
    return asc ? ((va || 0) - (vb || 0)) : ((vb || 0) - (va || 0));
  });

  const maxResults = readNumFilter(["scrMaxResults", "scrLimit"], 0);
  if(maxResults > 0 && rows.length > maxResults){
    rows = rows.slice(0, maxResults);
  }

  return rows;
}

function sortScreener(col){
  if(st.scrSortCol === col){
    st.scrSortAsc = !st.scrSortAsc;
  } else {
    st.scrSortCol = col;
    st.scrSortAsc = (col === "sym" || col === "name" || col === "sDoy" || col === "eDoy" || col === "days");
  }
  st.scrPage = 1;
  renderScreenerTable();
}

function resetScreenerColumns(){
  try{ localStorage.removeItem(SCR_COLS_LS_KEY); }catch(e){}
  renderScreenerTable();
}

function fmtMarketCapB(mc){
  if(!mc || mc <= 0) return '<span style="color:#94a3b8">—</span>';
  if(mc >= 1000) return '<b style="color:#0f172a">$' + (mc / 1000).toFixed(2) + 'T</b>';
  return '<span style="color:#334155;font-weight:600">$' + Math.round(mc) + 'B</span>';
}

function fmtTargetPricesCell(r){
  const curUsd = r.lastPriceUsd || 0;
  const curEur = r.lastPriceEur || 0;
  const tgtUsd = r.targetPriceUsd || 0;
  const tgtEur = r.targetPriceEur || 0;
  if(!tgtUsd || tgtUsd <= 0) return '<span style="color:#94a3b8">—</span>';
  const fmtP = v => v < 10 ? v.toFixed(3) : v.toFixed(2);
  const col = (r.avgTarget || 0) >= 0 ? "#0f766e" : "#e0483e";
  return '<div style="line-height:1.25">' +
    '<b style="color:' + col + '">' + fmtP(tgtUsd) + ' $ / ' + fmtP(tgtEur) + ' €</b>' +
    '<div style="font-size:10px;color:#64748b;font-weight:500">Azi: ' + fmtP(curUsd) + ' $ / ' + fmtP(curEur) + ' €</div>' +
  '</div>';
}

function escapeHtmlAttr(str){
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderScreenerTable(){
  const tbody = document.getElementById("scrTBody");
  const countLbl = document.getElementById("scrCountLbl");
  const pgBtns = document.getElementById("scrPgBtns");
  if(!tbody) return;

  const selVal = parseInt(document.getElementById("scrPerPageSel")?.value || "", 10);
  const stVal = parseInt(st.scrPerPage || "", 10);
  const perPage = (!isNaN(selVal) && selVal > 0) ? selVal : ((!isNaN(stVal) && stVal > 0) ? stVal : 100);
  st.scrPerPage = perPage;

  const allFiltered = getFilteredScreenerRows();
  const total = allFiltered.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  let curPage = parseInt(st.scrPage || "", 10);
  if(isNaN(curPage) || curPage < 1) curPage = 1;
  if(curPage > totalPages) curPage = totalPages;
  st.scrPage = curPage;

  const startIdx = (curPage - 1) * perPage;
  const endIdx = Math.min(total, startIdx + perPage);
  const slice = allFiltered.slice(startIdx, endIdx);

  if(countLbl){
    countLbl.textContent = total === 0
      ? "0 pattern-uri găsite (ajustează filtrele sau apasă Scan Market)"
      : "Showing " + (startIdx + 1) + " – " + endIdx + " of " + total + " seasonal patterns";
  }

  const favList = typeof getScreenerFavorites === "function" ? getScreenerFavorites() : [];
  const favKeySet = new Set(favList.map(f => buildFavPatternKey(f.sym, f.sDoy, f.eDoy, f.cycle)));

  tbody.innerHTML = slice.map(r => {
    const retCls = (r.avgRet || 0) >= 0 ? "pos" : "neg";
    const annCls = (r.annRet || 0) >= 0 ? "pos" : "neg";
    const qRet = r.quantRet !== undefined ? r.quantRet : (r.avgRet || 0);
    const qCls = qRet >= 0 ? "pos" : "neg";
    const combRet = r.avgTarget !== undefined ? r.avgTarget : (((r.avgRet || 0) + qRet) / 2);
    const combCls = combRet >= 0 ? "pos" : "neg";

    const mVal = r.months !== undefined ? r.months : ((r.days || 1) / 30.4375);
    const rOddsVal = r.rOdds !== undefined ? r.rOdds : (r.winPct || 0);
    const sxHitVal = r.sxHitRate !== undefined ? r.sxHitRate : (r.winPct || 0);
    const qHitVal = r.qHitRate !== undefined ? r.qHitRate : (r.winPct || 0);
    const qHits = r.qHitHits !== undefined ? r.qHitHits : Math.round((qHitVal / 100) * Math.max(0, (r.cnt || 1) - 1));
    const combHits = r.combHits !== undefined ? r.combHits : qHits;
    const qTot = r.qHitTotal !== undefined ? r.qHitTotal : Math.max(0, (r.cnt || 1) - 1);

    const pKey = buildFavPatternKey(r.sym, r.sDoy, r.eDoy, r.cycle);
    const isFav = favKeySet.has(pKey);
    const starColor = isFav ? "#f59e0b" : "#cbd5e1";
    const starChar = isFav ? "★" : "☆";
    const noteVal = (typeof getNoteForPattern === "function" ? getNoteForPattern(r.sym, r.sDoy, r.eDoy, r.cycle) : "") || "";
    const escSym = String(r.sym || "").replace(/'/g, "\\'");
    const escCyc = String(r.cycle || "all").replace(/'/g, "\\'");

    return '<tr class="scr-row" onclick="openFromScreener(\'' + escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + (r.dir || "long") + '\',' + (r.yrsCount || 40) + ',\'' + escCyc + '\',' + (r.yrOffset||0) + ')">' +
      '<td style="text-align:center;padding:4px 6px" onclick="event.stopPropagation()">' +
        '<div style="display:inline-flex;align-items:center;gap:4px">' +
          '<button type="button" onclick="toggleScreenerFavorite(\'' + escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + escCyc + '\')" title="' + (isFav ? "Elimină pattern-ul din Favorite" : "Adaugă pattern-ul în Favorite") + '" style="background:none;border:none;font-size:16px;line-height:1;cursor:pointer;color:' + starColor + '">' + starChar + '</button>' +
          '<button type="button" onclick="addPatternToPortfolioFromScreener(\'' + escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + escCyc + '\')" title="Cumpără în Portfolio" style="background:#009bb0;color:#fff;border:none;border-radius:3px;padding:2px 6px;font-size:10.5px;font-weight:700;cursor:pointer">+ Buy</button>' +
        '</div>' +
      '</td>' +
      '<td style="text-align:left"><b style="color:#009bb0">' + r.sym + '</b></td>' +
      '<td style="text-align:left;max-width:170px;overflow:hidden;text-overflow:ellipsis">' + (r.name || r.sym) + '</td>' +
      '<td style="text-align:right">' + fmtMarketCapB(r.marketCapB) + '</td>' +
      '<td style="text-align:right">' + r.sStr + '</td>' +
      '<td style="text-align:right">' + r.eStr + '</td>' +
      '<td style="text-align:right"><b>' + mVal.toFixed(1) + 'm</b> <span style="color:#94a3b8;font-size:10px">(' + r.days + 'd)</span></td>' +
      '<td class="td-sx ' + retCls + '"><b>' + fmtPct(r.avgRet || 0) + '</b></td>' +
      '<td class="td-sx ' + annCls + '">' + fmtPct(r.annRet || 0) + '</td>' +
      '<td class="td-sx"><b>' + (r.winPct || 0).toFixed(1) + '%</b> (' + (r.wins || 0) + '/' + (r.cnt || 0) + ')</td>' +
      '<td class="td-sx" style="color:#0e7490;font-weight:700">' + sxHitVal.toFixed(0) + '%</td>' +
      '<td class="td-al ' + qCls + '"><b>' + fmtPct(qRet) + '</b></td>' +
      '<td class="td-al" style="color:#4f46e5;font-weight:600">' + (r.volFactor || 1).toFixed(2) + 'x</td>' +
      '<td class="td-al"><b>' + rOddsVal.toFixed(0) + '%</b></td>' +
      '<td class="td-al" style="color:#3730a3;font-weight:700">' + qHits + '/' + qTot + ' <span style="font-size:10px;font-weight:500">(' + qHitVal.toFixed(0) + '%)</span></td>' +
      '<td class="td-cb ' + combCls + '"><b>' + fmtPct(combRet) + '</b></td>' +
      '<td class="td-cb">' + fmtTargetPricesCell(r) + '</td>' +
      '<td class="td-cb" style="color:#0f766e;font-weight:700">' + combHits + '/' + qTot + '</td>' +
      '<td class="td-cb" style="color:#b91c1c;font-weight:600">-' + (r.avgDropPct || 0).toFixed(1) + '%</td>' +
      '<td class="td-cb" style="color:#991b1b;font-weight:700">-' + (r.worstDropPct || 0).toFixed(1) + '%</td>' +
      '<td style="text-align:left;min-width:150px" onclick="event.stopPropagation()">' +
        '<input type="text" value="' + escapeHtmlAttr(noteVal) + '" placeholder="Notă pattern..." ' +
        'onchange="saveScreenerPatternNote(\'' + escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + escCyc + '\',this.value)" ' +
        'onkeydown="if(event.key===\'Enter\')this.blur()" ' +
        'style="width:100%;min-width:130px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:3px;font-size:11px;background:#fff;color:#1e293b">' +
      '</td>' +
    '</tr>';
  }).join("");

  if(pgBtns){
    let html = "";
    if(totalPages > 1){
      html += '<button class="btn" ' + (curPage <= 1 ? 'disabled style="opacity:.4"' : '') + ' onclick="st.scrPage=Math.max(1,' + curPage + '-1);renderScreenerTable()">◀ Prev</button>';
      html += '<span style="font-size:11.5px;font-weight:600;color:#475569;padding:0 6px">Page ' + curPage + ' / ' + totalPages + '</span>';
      html += '<button class="btn" ' + (curPage >= totalPages ? 'disabled style="opacity:.4"' : '') + ' onclick="st.scrPage=Math.min(' + totalPages + ',' + curPage + '+1);renderScreenerTable()">Next ▶</button>';
    }
    pgBtns.innerHTML = html;
  }

  renderFavoritesSection(favList);
}

function saveScreenerPatternNote(sym, sDoy, eDoy, cycle, val){
  const clean = String(val || "");
  if(typeof saveNoteForPattern === "function") saveNoteForPattern(sym, sDoy, eDoy, cycle, clean);
  if(typeof updateFavoriteComment === "function") updateFavoriteComment(sym, clean, sDoy, eDoy, cycle);
}

function addPatternToPortfolioFromScreener(sym, sDoy, eDoy, cycle){
  const rows = st.scrResults || [];
  const favs = typeof getScreenerFavorites === "function" ? getScreenerFavorites() : [];
  const row = rows.find(r => r.sym === sym && Number(r.sDoy) === Number(sDoy) && Number(r.eDoy) === Number(eDoy))
    || favs.find(f => f.sym === sym && Number(f.sDoy) === Number(sDoy) && Number(f.eDoy) === Number(eDoy))
    || rows.find(r => r.sym === sym)
    || favs.find(f => f.sym === sym);

  if(!row) return;
  const patComment = (typeof getNoteForPattern === "function" ? getNoteForPattern(row.sym, row.sDoy, row.eDoy, row.cycle) : "") || row.comment || "";
  const enrichedRow = Object.assign({}, row, { comment: patComment });

  if(typeof addPatternObjectToPortfolio === "function"){
    addPatternObjectToPortfolio(enrichedRow);
  } else if(typeof addFromScreenerToPortfolio === "function"){
    addFromScreenerToPortfolio(sym, sDoy, eDoy, cycle);
  }
}

function renderFavoritesSection(favList){
  const sec = document.getElementById("scrFavSection");
  const tbody = document.getElementById("scrFavTBody");
  const cntLbl = document.getElementById("scrFavCountLbl");
  if(!sec || !tbody) return;

  const list = Array.isArray(favList) ? favList : (typeof getScreenerFavorites === "function" ? getScreenerFavorites() : []);
  if(cntLbl) cntLbl.textContent = "(" + list.length + ")";

  if(!list.length){
    sec.style.display = "none";
    tbody.innerHTML = "";
    return;
  }

  sec.style.display = "block";
  tbody.innerHTML = list.map(r => {
    const retCls = (r.avgRet || 0) >= 0 ? "pos" : "neg";
    const annCls = (r.annRet || 0) >= 0 ? "pos" : "neg";
    const qRet = r.quantRet !== undefined ? r.quantRet : (r.avgRet || 0);
    const qCls = qRet >= 0 ? "pos" : "neg";
    const combRet = r.avgTarget !== undefined ? r.avgTarget : (((r.avgRet || 0) + qRet) / 2);
    const combCls = combRet >= 0 ? "pos" : "neg";

    const mVal = r.months !== undefined ? r.months : ((r.days || 1) / 30.4375);
    const rOddsVal = r.rOdds !== undefined ? r.rOdds : (r.winPct || 0);
    const sxHitVal = r.sxHitRate !== undefined ? r.sxHitRate : (r.winPct || 0);
    const qHitVal = r.qHitRate !== undefined ? r.qHitRate : (r.winPct || 0);
    const qHits = r.qHitHits !== undefined ? r.qHitHits : Math.round((qHitVal / 100) * Math.max(0, (r.cnt || 1) - 1));
    const combHits = r.combHits !== undefined ? r.combHits : qHits;
    const qTot = r.qHitTotal !== undefined ? r.qHitTotal : Math.max(0, (r.cnt || 1) - 1);

    const patNote = (typeof getNoteForPattern === "function" ? getNoteForPattern(r.sym, r.sDoy, r.eDoy, r.cycle) : "");
    const cmtVal = (r.comment !== undefined && r.comment !== "") ? r.comment : patNote;
    const escSym = String(r.sym || "").replace(/'/g, "\\'");
    const escCyc = String(r.cycle || "all").replace(/'/g, "\\'");

    return '<tr class="scr-row" onclick="openFromScreener(\'' + escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + (r.dir || "long") + '\',' + (r.yrsCount || 40) + ',\'' + escCyc + '\',' + (r.yrOffset||0) + ')">' +
      '<td style="text-align:center;padding:4px 6px" onclick="event.stopPropagation()">' +
        '<div style="display:inline-flex;align-items:center;gap:4px">' +
          '<button type="button" onclick="removeFromScreenerFavorites(\'' + escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + escCyc + '\')" title="Elimină acest pattern din Favorite" style="background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;border-radius:3px;padding:2px 6px;font-size:10.5px;font-weight:700;cursor:pointer">✕</button>' +
          '<button type="button" onclick="addPatternToPortfolioFromScreener(\'' + escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + escCyc + '\')" title="Cumpără în Portfolio" style="background:#009bb0;color:#fff;border:none;border-radius:3px;padding:2px 6px;font-size:10.5px;font-weight:700;cursor:pointer">+ Buy</button>' +
        '</div>' +
      '</td>' +
      '<td style="text-align:left"><b style="color:#009bb0">' + r.sym + '</b></td>' +
      '<td style="text-align:left;max-width:170px;overflow:hidden;text-overflow:ellipsis">' + (r.name || r.sym) + '</td>' +
      '<td style="text-align:right">' + fmtMarketCapB(r.marketCapB) + '</td>' +
      '<td style="text-align:right">' + r.sStr + '</td>' +
      '<td style="text-align:right">' + r.eStr + '</td>' +
      '<td style="text-align:right"><b>' + mVal.toFixed(1) + 'm</b> <span style="color:#94a3b8;font-size:10px">(' + r.days + 'd)</span></td>' +
      '<td class="td-sx ' + retCls + '"><b>' + fmtPct(r.avgRet || 0) + '</b></td>' +
      '<td class="td-sx ' + annCls + '">' + fmtPct(r.annRet || 0) + '</td>' +
      '<td class="td-sx"><b>' + (r.winPct || 0).toFixed(1) + '%</b> (' + (r.wins || 0) + '/' + (r.cnt || 0) + ')</td>' +
      '<td class="td-sx" style="color:#0e7490;font-weight:700">' + sxHitVal.toFixed(0) + '%</td>' +
      '<td class="td-al ' + qCls + '"><b>' + fmtPct(qRet) + '</b></td>' +
      '<td class="td-al" style="color:#4f46e5;font-weight:600">' + (r.volFactor || 1).toFixed(2) + 'x</td>' +
      '<td class="td-al"><b>' + rOddsVal.toFixed(0) + '%</b></td>' +
      '<td class="td-al" style="color:#3730a3;font-weight:700">' + qHits + '/' + qTot + ' <span style="font-size:10px;font-weight:500">(' + qHitVal.toFixed(0) + '%)</span></td>' +
      '<td class="td-cb ' + combCls + '"><b>' + fmtPct(combRet) + '</b></td>' +
      '<td class="td-cb">' + fmtTargetPricesCell(r) + '</td>' +
      '<td class="td-cb" style="color:#0f766e;font-weight:700">' + combHits + '/' + qTot + '</td>' +
      '<td class="td-cb" style="color:#b91c1c;font-weight:600">-' + (r.avgDropPct || 0).toFixed(1) + '%</td>' +
      '<td class="td-cb" style="color:#991b1b;font-weight:700">-' + (r.worstDropPct || 0).toFixed(1) + '%</td>' +
      '<td style="text-align:left;min-width:170px" onclick="event.stopPropagation()">' +
        '<input type="text" value="' + escapeHtmlAttr(cmtVal) + '" placeholder="Comentariu pattern..." ' +
        'onchange="updateFavoriteComment(\'' + escSym + '\',this.value,' + r.sDoy + ',' + r.eDoy + ',\'' + escCyc + '\')" ' +
        'onkeydown="if(event.key===\'Enter\')this.blur()" ' +
        'style="width:100%;min-width:150px;padding:3px 6px;border:1px solid #fcd34d;border-radius:3px;font-size:11px;background:#fffbeb;color:#1e293b">' +
      '</td>' +
    '</tr>';
  }).join("");
}
