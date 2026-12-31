const SCR_COLS_LS_KEY = "seasonax_scr_col_order_v1";

function openChartPatternInNewTab(sym, sDoy, eDoy, dir, yrsCount, cycle, yrOffset){
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("view", "chart");
  url.searchParams.set("sym", sym);
  if(sDoy !== undefined && sDoy !== null) url.searchParams.set("s", String(sDoy));
  if(eDoy !== undefined && eDoy !== null) url.searchParams.set("e", String(eDoy));
  url.searchParams.set("dir", dir || "long");
  if(yrsCount !== undefined && yrsCount !== null) url.searchParams.set("yrs", String(yrsCount));
  if(cycle) url.searchParams.set("cyc", String(cycle));
  if(yrOffset) url.searchParams.set("off", String(yrOffset));

  const curScrDate = document.getElementById("scrStartDate")?.value || sessionStorage.getItem("seasonax_scr_session_date_v1") || "";
  if(curScrDate){
    url.searchParams.set("scrDate", curScrDate);
    try{ sessionStorage.setItem("seasonax_scr_session_date_v1", curScrDate); }catch(e){}
  }

  window.open(url.toString(), "_blank");
}

window.openFromScreener = function(sym, sDoy, eDoy, dir, yrsCount, cycle, yrOffset){
  openChartPatternInNewTab(sym, sDoy, eDoy, "long", yrsCount, cycle, yrOffset);
};

function getFilteredScreenerRows(){
  const winMin     = parseFloat(document.getElementById("scrWinFilter")?.value || "0") || 0;
  const maxMiss    = parseInt(document.getElementById("scrCombHitStrict")?.value || "999", 10);
  const minTarget  = parseFloat(document.getElementById("scrMinTargetAvg")?.value || "-999");
  const maxDropRaw = String(document.getElementById("scrMaxDropLimit")?.value || "").trim();
  const maxDrop    = maxDropRaw !== "" ? parseFloat(maxDropRaw) : 999;
  const minMc      = parseFloat(document.getElementById("scrMinMarketCap")?.value || "0") || 0;
  const maxDiv     = parseFloat(document.getElementById("scrMaxDivPct")?.value || "999");
  const minOdds    = parseFloat(document.getElementById("scrOddsFilter")?.value || "0") || 0;
  const minCycles  = parseInt(document.getElementById("scrMinCycles")?.value || "0", 10) || 0;
  const strictHist = String(document.getElementById("scrStrictHist")?.value || "0") === "1";

  let rows = (st.scrResults || []).filter(r => {
    if((r.winPct || 0) < winMin) return false;

    const combVal = r.avgTarget !== undefined ? r.avgTarget : (r.avgRet || 0);
    if(!isNaN(minTarget) && combVal < minTarget) return false;

    if(!isNaN(maxDrop) && maxDrop < 900){
      const dropVal = Math.abs(r.worstDropPct !== undefined ? r.worstDropPct : (r.avgDropPct || 0));
      if(dropVal > maxDrop) return false;
    }

    if(minMc > 1){
      const mc = r.marketCapB || 0;
      if(mc <= 0 || mc < minMc) return false;
    }

    if(!isNaN(maxDiv) && maxDiv < 900){
      const qR = r.quantRet !== undefined ? r.quantRet : (r.avgRet || 0);
      const baseAbs = Math.max(0.5, Math.abs(r.avgRet || 0));
      const divPct = (Math.abs((r.avgRet || 0) - qR) / baseAbs) * 100;
      if(divPct > maxDiv) return false;
    }

    const oddsVal = r.rOdds !== undefined ? r.rOdds : (r.winPct || 0);
    if(oddsVal < minOdds) return false;

    if((r.cnt || 0) < minCycles) return false;

    if(!isNaN(maxMiss) && maxMiss < 900){
      const tot = r.qHitTotal !== undefined ? Number(r.qHitTotal) : Math.max(0, (r.cnt || 1) - 1);
      if(tot <= 0) return false;
      const combHits = r.combHits !== undefined ? Number(r.combHits) : Number(r.qHitHits || 0);
      const combMisses = r.combMisses !== undefined ? Number(r.combMisses) : Math.max(0, tot - combHits);
      if(combMisses > maxMiss) return false;
    }

    if(strictHist){
      const reqYrs = Number(r.yrsCount) || 40;
      const availYrs = Number(r.availYrsCount) || 0;
      if(reqYrs < 90 && availYrs > 0 && availYrs < reqYrs) return false;
    }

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

  const maxResults = parseInt(document.getElementById("scrMaxResults")?.value || "9999", 10);
  if(!isNaN(maxResults) && maxResults > 0 && rows.length > maxResults){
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

function changeScrPage(delta){
  const cur = parseInt(st.scrPage || "1", 10) || 1;
  st.scrPage = Math.max(1, cur + delta);
  renderScreenerTable();
}

function resetScreenerColumns(){
  try{ localStorage.removeItem(SCR_COLS_LS_KEY); }catch(e){}
  st.scrSortCol = "avgTarget";
  st.scrSortAsc = false;
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();
  renderScreenerTable();
}

function fmtMarketCapB(mc){
  if(!mc || mc <= 0) return '<span style="color:#94a3b8">—</span>';
  if(mc >= 1000) return '<b style="color:#0f172a">\$' + (mc / 1000).toFixed(2) + 'T</b>';
  return '<span style="color:#334155;font-weight:600">\$' + Math.round(mc) + 'B</span>';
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
    '<b style="color:' + col + '">' + fmtP(tgtUsd) + ' \$ / ' + fmtP(tgtEur) + ' €</b>' +
    '<div style="font-size:10px;color:#64748b;font-weight:500">Azi: ' + fmtP(curUsd) + ' \$ / ' + fmtP(curEur) + ' €</div>' +
  '</div>';
}

function escapeHtmlAttr(str){
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const SCR_COL_DEFS = [
  {
    id: "actions", label: "Fav / Buy", sortCol: null, thCls: "", align: "center",
    renderCell: (r, ctx) => {
      if(ctx.isFavTable){
        return '<td style="text-align:center;padding:4px 6px" onclick="event.stopPropagation()">' +
          '<div style="display:inline-flex;align-items:center;gap:4px">' +
            '<button type="button" onclick="removeFromScreenerFavorites(\'' + ctx.escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + ctx.escCyc + '\')" title="Elimină acest pattern din Favorite" style="background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;border-radius:3px;padding:2px 6px;font-size:10.5px;font-weight:700;cursor:pointer">✕</button>' +
            '<button type="button" onclick="addPatternToPortfolioFromScreener(\'' + ctx.escSym + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + ctx.escCyc + '\')" title="Cumpără în Portfolio" style="background:#009bb0;color:#fff;border:none;border-radius:3px;padding:2px 6px;font-size:10.5px;font-weight:700;cursor:pointer
