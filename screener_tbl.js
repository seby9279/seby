const SCR_COLS_LS_KEY = "seasonax_scr_col_order_v1";

function openChartFromScreenerRow(sym, sDoy, eDoy, dir, yrs, cyc){
  const sd = document.getElementById("scrStartDate")?.value || "";
  const url = "?view=chart&sym=" + encodeURIComponent(sym) +
    "&s=" + Number(sDoy) +
    "&e=" + Number(eDoy) +
    "&dir=" + encodeURIComponent(dir || "long") +
    "&yrs=" + Number(yrs || 40) +
    "&cyc=" + encodeURIComponent(cyc || "all") +
    (sd ? ("&scrDate=" + encodeURIComponent(sd)) : "");
  window.open(url, "_blank");
}

function fmtTargetPriceDual(usdVal, eurVal){
  if(!usdVal || usdVal <= 0) return "—";
  const uStr = usdVal < 10 ? usdVal.toFixed(4) : usdVal.toFixed(2);
  const eStr = eurVal < 10 ? eurVal.toFixed(4) : eurVal.toFixed(2);
  return uStr + " $ / " + eStr + " €";
}

function fmtMarketCapB(mc){
  if(!mc || mc <= 0) return "—";
  if(mc >= 1000) return (mc / 1000).toFixed(2) + " T$";
  return mc.toFixed(1) + " B$";
}

const SCR_COL_DEFS = [
  { id: "sym", label: "Symbol", sortKey: "sym", align: "left", thCls: "",
    renderCell: (r, ctx) => '<td style="text-align:left"><a class="sym-lnk" href="' + ctx.chartUrl + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">' + r.sym + '</a></td>' },
  { id: "name", label: "Company", sortKey: "name", align: "left", thCls: "",
    renderCell: (r) => '<td style="text-align:left">' + r.name + '</td>' },
  { id: "marketCapB", label: "Mkt Cap", sortKey: "marketCapB", align: "right", thCls: "",
    renderCell: (r) => '<td style="color:#475569;font-weight:600">' + fmtMarketCapB(r.marketCapB) + '</td>' },
  { id: "sDoy", label: "Start", sortKey: "sDoy", align: "right", thCls: "",
    renderCell: (r) => '<td>' + r.sStr + '</td>' },
  { id: "eDoy", label: "End", sortKey: "eDoy", align: "right", thCls: "",
    renderCell: (r) => '<td>' + r.eStr + '</td>' },
  { id: "days", label: "Period", sortKey: "days", align: "right", thCls: "",
    renderCell: (r) => '<td>' + r.days + 'd (' + r.months.toFixed(1) + 'm)</td>' },
  { id: "avgRet", label: "Avg Ret (SX)", sortKey: "avgRet", align: "right", thCls: "th-sx",
    renderCell: (r) => '<td class="td-sx ' + (r.avgRet >= 0 ? "pos" : "neg") + '"><b>' + fmtPct(r.avgRet) + '</b></td>' },
  { id: "annRet", label: "Ann. Ret", sortKey: "annRet", align: "right", thCls: "th-sx",
    renderCell: (r) => '<td class="td-sx ' + (r.annRet >= 0 ? "pos" : "neg") + '">' + fmtPct(r.annRet) + '</td>' },
  { id: "winPct", label: "Win %", sortKey: "winPct", align: "right", thCls: "th-sx",
    renderCell: (r) => '<td class="td-sx"><b>' + r.winPct.toFixed(1) + '%</b> (' + r.wins + '/' + r.cnt + ')</td>' },
  { id: "sxHitRate", label: "SX Hit", sortKey: "sxHitRate", align: "right", thCls: "th-sx",
    renderCell: (r) => '<td class="td-sx" style="color:#0e7490;font-weight:700">' + (r.sxHitRate || 0).toFixed(0) + '% (' + (r.sxHitHits || 0) + '/' + (r.qHitTotal || 0) + ')</td>' },
  { id: "quantRet", label: "4Y Target", sortKey: "quantRet", align: "right", thCls: "th-al",
    renderCell: (r) => '<td class="td-al ' + (r.quantRet >= 0 ? "pos" : "neg") + '"><b>' + fmtPct(r.quantRet) + '</b></td>' },
  { id: "volFactor", label: "Vol.F", sortKey: "volFactor", align: "right", thCls: "th-al",
    renderCell: (r) => '<td class="td-al" style="color:#4f46e5;font-weight:600">' + (r.volFactor || 1).toFixed(2) + 'x</td>' },
  { id: "rOdds", label: "Real Odds", sortKey: "rOdds", align: "right", thCls: "th-al",
    renderCell: (r) => '<td class="td-al"><b>' + (r.rOdds || 0).toFixed(0) + '%</b> (' + (r.cyWins || 0) + '/' + (r.cyCnt || 0) + ')</td>' },
  { id: "qHitRate", label: "4Y Hit", sortKey: "qHitRate", align: "right", thCls: "th-al",
    renderCell: (r) => '<td class="td-al" style="color:#3730a3;font-weight:700">' + (r.qHitRate || 0).toFixed(0) + '% (' + (r.qHitHits || 0) + '/' + (r.qHitTotal || 0) + ')</td>' },
  { id: "avgTarget", label: "Comb. Target", sortKey: "avgTarget", align: "right", thCls: "th-cb",
    renderCell: (r) => '<td class="td-cb ' + (r.avgTarget >= 0 ? "pos" : "neg") + '"><b>' + fmtPct(r.avgTarget) + '</b></td>' },
  { id: "targetPriceUsd", label: "Target Price ($ / €)", sortKey: "targetPriceUsd", align: "right", thCls: "th-cb",
    renderCell: (r) => '<td class="td-cb" style="color:#0f766e;font-weight:700">' + fmtTargetPriceDual(r.targetPriceUsd, r.targetPriceEur) + '</td>' },
  { id: "combHits", label: "Comb. Hit", sortKey: "combHits", align: "right", thCls: "th-cb",
    renderCell: (r) => '<td class="td-cb" style="color:#0f766e;font-weight:700">' + (r.qHitTotal > 0 ? Math.round(((r.combHits || 0) / r.qHitTotal) * 100) : 0) + '% (' + (r.combHits || 0) + '/' + (r.qHitTotal || 0) + ')</td>' },
  { id: "avgDropPct", label: "Avg Drop", sortKey: "avgDropPct", align: "right", thCls: "",
    renderCell: (r) => '<td class="neg">-' + (r.avgDropPct || 0).toFixed(1) + '%</td>' },
  { id: "worstDropPct", label: "Max Drop", sortKey: "worstDropPct", align: "right", thCls: "",
    renderCell: (r) => '<td class="neg" style="font-weight:700">-' + (r.worstDropPct || 0).toFixed(1) + '%</td>' },
  { id: "favBuy", label: "Fav / Buy", sortKey: "", align: "center", thCls: "",
    renderCell: (r, ctx) => {
      const symEsc = r.sym.replace(/'/g, "\\'");
      const cycEsc = String(r.cycle || "all").replace(/'/g, "\\'");
      if(ctx.isFavTable){
        return '<td style="text-align:center;white-space:nowrap" onclick="event.stopPropagation()">' +
          '<button class="btn teal-solid" style="padding:2px 7px;font-size:10.5px;margin-right:3px" onclick="buyFromScreenerFavorite(\'' + symEsc + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + cycEsc + '\')">+ Buy</button>' +
          '<button class="btn" style="padding:2px 6px;font-size:10.5px;color:#e0483e" onclick="removeFromScreenerFavorites(\'' + symEsc + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + cycEsc + '\')" title="Șterge din Favorite">✕</button>' +
        '</td>';
      }
      const starCls = ctx.isFav ? "background:#fef3c7;color:#92400e;border-color:#fcd34d;font-weight:800" : "background:#fff;color:#b45309;border-color:#fde68a";
      const starTxt = ctx.isFav ? "★" : "☆";
      return '<td style="text-align:center;white-space:nowrap" onclick="event.stopPropagation()">' +
        '<button class="btn" style="padding:2px 6px;font-size:11px;margin-right:3px;' + starCls + '" onclick="toggleScreenerFavorite(\'' + symEsc + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + cycEsc + '\')" title="Adaugă / Scoate din Favorite">' + starTxt + '</button>' +
        '<button class="btn teal-solid" style="padding:2px 7px;font-size:10.5px" onclick="addFromScreenerToPortfolio(\'' + symEsc + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + cycEsc + '\')">+ Buy</button>' +
      '</td>';
    } },
  { id: "comment", label: "Comentariu Pattern", sortKey: "", align: "left", thCls: "",
    renderCell: (r) => {
      const symEsc = r.sym.replace(/'/g, "\\'");
      const cycEsc = String(r.cycle || "all").replace(/'/g, "\\'");
      const noteVal = (r.comment !== undefined && r.comment !== null && String(r.comment).trim() !== "")
        ? String(r.comment)
        : (typeof getNoteForPattern === "function" ? getNoteForPattern(r.sym, r.sDoy, r.eDoy, r.cycle) : "");
      const safeVal = noteVal.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return '<td style="text-align:left;min-width:170px;padding:3px 6px" onclick="event.stopPropagation()">' +
        '<input type="text" value="' + safeVal + '" placeholder="Scrie comentariu..." ' +
        'style="width:100%;min-width:160px;border:1px solid #e2e8f0;border-radius:4px;padding:3px 6px;font-size:11.5px;background:#fcfcfd;color:#0f172a;outline:none" ' +
        'onblur="updateFavoriteComment(\'' + symEsc + '\',this.value,' + r.sDoy + ',' + r.eDoy + ',\'' + cycEsc + '\')" ' +
        'onkeydown="if(event.key===\'Enter\'){this.blur();}">' +
      '</td>';
    } }
];

function getOrderedScreenerCols(){
  const defaultIds = SCR_COL_DEFS.map(c => c.id);
  let savedIds = null;
  try{ savedIds = JSON.parse(localStorage.getItem(SCR_COLS_LS_KEY) || "null"); }catch(e){}
  if(!Array.isArray(savedIds) || !savedIds.length) return [...SCR_COL_DEFS];
  const byId = {};
  SCR_COL_DEFS.forEach(c => { byId[c.id] = c; });
  const ordered = [], seen = new Set();
  savedIds.forEach(id => { if(byId[id] && !seen.has(id)){ ordered.push(byId[id]); seen.add(id); } });
  defaultIds.forEach(id => { if(!seen.has(id)){ ordered.push(byId[id]); seen.add(id); } });
  return ordered;
}

function saveScreenerColOrder(ids){
  try{ localStorage.setItem(SCR_COLS_LS_KEY, JSON.stringify(ids)); }catch(e){}
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters(true);
}

function resetScreenerColumns(){
  try{ localStorage.removeItem(SCR_COLS_LS_KEY); }catch(e){}
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters(true);
  renderScreenerTable();
}

let draggedScrColId = null;
function onScrColDragStart(e, colId){
  draggedScrColId = colId;
  if(e.dataTransfer){ e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", colId); }
  if(e.currentTarget) e.currentTarget.style.opacity = "0.45";
}
function onScrColDragEnd(e){
  if(e.currentTarget) e.currentTarget.style.opacity = "1";
  document.querySelectorAll("#scrTHead th").forEach(th => { th.style.boxShadow = ""; });
}
function onScrColDragOver(e){
  e.preventDefault();
  if(e.dataTransfer) e.dataTransfer.dropEffect = "move";
  const th = e.currentTarget;
  if(!th) return;
  const rect = th.getBoundingClientRect();
  const isRightHalf = (e.clientX - rect.left) > (rect.width / 2);
  document.querySelectorAll("#scrTHead th").forEach(el => { el.style.boxShadow = ""; });
  th.style.boxShadow = isRightHalf ? "inset -3px 0 0 #009bb0" : "inset 3px 0 0 #009bb0";
}
function onScrColDrop(e, targetColId){
  e.preventDefault();
  const srcId = draggedScrColId || (e.dataTransfer ? e.dataTransfer.getData("text/plain") : null);
  draggedScrColId = null;
  document.querySelectorAll("#scrTHead th").forEach(el => { el.style.boxShadow = ""; });
  if(!srcId || srcId === targetColId) return;
  const cols = getOrderedScreenerCols().map(c => c.id);
  const fromIdx = cols.indexOf(srcId), toIdx = cols.indexOf(targetColId);
  if(fromIdx === -1 || toIdx === -1) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const insertAfter = (e.clientX - rect.left) > (rect.width / 2);
  cols.splice(fromIdx, 1);
  let newToIdx = cols.indexOf(targetColId);
  if(insertAfter) newToIdx += 1;
  cols.splice(newToIdx, 0, srcId);
  saveScreenerColOrder(cols);
  renderScreenerTable();
}

function sortScreener(col){
  if(!col) return;
  if(st.scrSortCol === col) st.scrSortAsc = !st.scrSortAsc;
  else { st.scrSortCol = col; st.scrSortAsc = (col === "sym" || col === "name" || col === "sDoy" || col === "eDoy" || col === "worstDropPct" || col === "avgDropPct"); }
  st.scrPage = 1;
  renderScreenerTable();
}

function changeScrPage(delta){
  st.scrPage = Math.max(1, st.scrPage + delta);
  renderScreenerTable();
}

function getFilteredScreenerRows(){
  const raw = Array.isArray(st.scrResults) ? st.scrResults : [];
  const winF = document.getElementById("scrWinFilter")?.value || "all";
  const exactOnly = document.getElementById("scrExactYearsOnly")?.value || "exact";
  const reqYrs = parseInt(document.getElementById("scrYears")?.value || "40", 10);
  const minTarget = parseFloat(document.getElementById("scrMinTargetAvg")?.value || "-999");
  const maxDrop = parseFloat(document.getElementById("scrMaxDrop")?.value || "999");
  const maxDiv = parseFloat(document.getElementById("scrMaxTargetDiv")?.value || "999");
  const minOdds = parseFloat(document.getElementById("scrAcProb")?.value || "0");
  const minCy = parseInt(document.getElementById("scrAcMinCy")?.value || "2", 10);
  const maxMiss = parseInt(document.getElementById("scrCombHitStrict")?.value || "999", 10);
  const minMc = parseFloat(document.getElementById("scrMinMarketCap")?.value || "0");
  const topN = parseInt(document.getElementById("scrTopN")?.value || "9999", 10);

  let list = raw.filter(r => {
    if(!r) return false;
    if(winF !== "all" && (r.winPct || 0) < parseFloat(winF)) return false;
    if(exactOnly === "exact" && reqYrs < 90 && (r.availYrsCount || 0) < reqYrs) return false;
    if(!isNaN(minTarget) && (r.avgTarget || 0) < minTarget) return false;
    if(!isNaN(maxDrop) && (r.worstDropPct || 0) > maxDrop) return false;
    if(!isNaN(minOdds) && (r.rOdds || 0) < minOdds) return false;
    if(!isNaN(minCy) && (r.cnt || 0) < minCy) return false;
    if(!isNaN(maxMiss) && maxMiss < 900 && (r.combMisses || 0) > maxMiss) return false;
    if(minMc > 0 && (r.marketCapB || 0) < minMc) return false;
    if(!isNaN(maxDiv) && maxDiv < 900){
      const divPct = Math.abs((r.quantRet || 0) - (r.avgRet || 0));
      if(divPct > maxDiv) return false;
    }
    return true;
  });

  const col = st.scrSortCol || "qHitRate";
  const mult = st.scrSortAsc ? 1 : -1;
  list.sort((a, b) => {
    const va = a[col], vb = b[col];
    if(typeof va === "string" || typeof vb === "string"){
      return String(va || "").localeCompare(String(vb || "")) * mult;
    }
    const diff = (Number(va) || 0) - (Number(vb) || 0);
    if(diff !== 0) return diff * mult;
    return ((Number(b.avgTarget) || 0) - (Number(a.avgTarget) || 0));
  });

  if(topN > 0 && topN < 9000 && list.length > topN){
    list = list.slice(0, topN);
  }
  return list;
}
function buyFromScreenerFavorite(sym, sDoy, eDoy, cycle){
  const favs = typeof getScreenerFavorites === "function" ? getScreenerFavorites() : [];
  const found = favs.find(f => f && f.sym === sym && Number(f.sDoy) === Number(sDoy) && Number(f.eDoy) === Number(eDoy))
    || favs.find(f => f && f.sym === sym);
  if(found && typeof addPatternObjectToPortfolio === "function"){
    addPatternObjectToPortfolio(found);
    if(typeof removeFromScreenerFavorites === "function"){
      removeFromScreenerFavorites(sym, sDoy, eDoy, cycle);
    }
  }
}

function renderScreenerTable(){
  const thead = document.getElementById("scrTHead");
  const tbody = document.getElementById("scrTBody");
  if(!thead || !tbody) return;

  const cols = getOrderedScreenerCols();
  const favs = typeof getScreenerFavorites === "function" ? getScreenerFavorites() : [];
  const favKeys = new Set(favs.map(f => buildFavPatternKey(f.sym, f.sDoy, f.eDoy, f.cycle)));

  thead.innerHTML = '<tr>' + cols.map(c => {
    const isSorted = c.sortKey && st.scrSortCol === c.sortKey;
    const arrow = isSorted ? (st.scrSortAsc ? " ▲" : " ▼") : "";
    const clickAttr = c.sortKey ? (' onclick="sortScreener(\'' + c.sortKey + '\')"') : "";
    return '<th class="' + c.thCls + '"' + clickAttr +
      ' draggable="true"' +
      ' ondragstart="onScrColDragStart(event,\'' + c.id + '\')"' +
      ' ondragend="onScrColDragEnd(event)"' +
      ' ondragover="onScrColDragOver(event)"' +
      ' ondrop="onScrColDrop(event,\'' + c.id + '\')"' +
      ' style="text-align:' + c.align + ';cursor:grab;user-select:none">' +
      c.label + arrow + '</th>';
  }).join("") + '</tr>';

  const filtered = getFilteredScreenerRows();
  const totalFiltered = filtered.length;
  const totalScanned = Array.isArray(st.scrResults) ? st.scrResults.length : 0;
  const pageSize = st.scrPageSize || 100;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  if(st.scrPage > totalPages) st.scrPage = totalPages;

  const startIdx = (st.scrPage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);

  const countLbl = document.getElementById("scrCountLbl");
  if(countLbl && !st.scrScanning){
    const fromN = totalFiltered === 0 ? 0 : (startIdx + 1);
    const toN = Math.min(totalFiltered, startIdx + pageRows.length);
    countLbl.textContent = "Showing " + fromN + " – " + toN + " of " + totalFiltered + " seasonal patterns (din " + totalScanned + " scanate)";
  }

  const pageLbl = document.getElementById("scrPageLbl");
  if(pageLbl) pageLbl.textContent = "Page " + st.scrPage + " of " + totalPages;
  const btnPrev = document.getElementById("btnPrevPage");
  const btnNext = document.getElementById("btnNextPage");
  if(btnPrev) btnPrev.disabled = (st.scrPage <= 1);
  if(btnNext) btnNext.disabled = (st.scrPage >= totalPages);

  const sd = document.getElementById("scrStartDate")?.value || "";

  if(pageRows.length === 0){
    tbody.innerHTML = '<tr><td colspan="' + cols.length + '" style="text-align:center;padding:24px;color:#64748b">' +
      (st.scrScanning ? "⏳ Se scanează companiile..." : "Niciun pattern nu corespunde filtrelor curente.") + '</td></tr>';
  } else {
    tbody.innerHTML = pageRows.map(r => {
      const k = buildFavPatternKey(r.sym, r.sDoy, r.eDoy, r.cycle);
      const isFav = favKeys.has(k);
      const chartUrl = "?view=chart&sym=" + encodeURIComponent(r.sym) +
        "&s=" + Number(r.sDoy) +
        "&e=" + Number(r.eDoy) +
        "&dir=" + encodeURIComponent(r.dir || "long") +
        "&yrs=" + Number(r.yrsCount || 40) +
        "&cyc=" + encodeURIComponent(r.cycle || "all") +
        (sd ? ("&scrDate=" + encodeURIComponent(sd)) : "");
      const ctx = { isFav, isFavTable: false, chartUrl };
      const symEsc = r.sym.replace(/'/g, "\\'");
      const cycEsc = String(r.cycle || "all").replace(/'/g, "\\'");
      const rowClick = 'onclick="openChartFromScreenerRow(\'' + symEsc + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + (r.dir || "long") + '\',' + (r.yrsCount || 40) + ',\'' + cycEsc + '\')"';
      return '<tr ' + rowClick + ' style="cursor:pointer">' + cols.map(c => c.renderCell(r, ctx)).join("") + '</tr>';
    }).join("");
  }

  renderScreenerFavoritesTable(cols, favs, sd);
}

function renderScreenerFavoritesTable(cols, favs, sd){
  const favHead = document.getElementById("scrFavTHead");
  const favBody = document.getElementById("scrFavTBody");
  const favCnt = document.getElementById("scrFavCount");
  if(favCnt) favCnt.textContent = String(favs.length);
  if(!favHead || !favBody) return;

  favHead.innerHTML = '<tr>' + cols.map(c => '<th class="' + c.thCls + '" style="text-align:' + c.align + '">' + c.label + '</th>').join("") + '</tr>';

  if(favs.length === 0){
    favBody.innerHTML = '<tr><td colspan="' + cols.length + '" style="text-align:center;padding:14px;color:#64748b">Nu ai niciun pattern salvat la Favorite. Apasă ☆ pe orice rând pentru a-l salva aici.</td></tr>';
    return;
  }

  favBody.innerHTML = favs.map(r => {
    const chartUrl = "?view=chart&sym=" + encodeURIComponent(r.sym) +
      "&s=" + Number(r.sDoy) +
      "&e=" + Number(r.eDoy) +
      "&dir=" + encodeURIComponent(r.dir || "long") +
      "&yrs=" + Number(r.yrsCount || 40) +
      "&cyc=" + encodeURIComponent(r.cycle || "all") +
      (sd ? ("&scrDate=" + encodeURIComponent(sd)) : "");
    const ctx = { isFav: true, isFavTable: true, chartUrl };
    const symEsc = r.sym.replace(/'/g, "\\'");
    const cycEsc = String(r.cycle || "all").replace(/'/g, "\\'");
    const rowClick = 'onclick="openChartFromScreenerRow(\'' + symEsc + '\',' + r.sDoy + ',' + r.eDoy + ',\'' + (r.dir || "long") + '\',' + (r.yrsCount || 40) + ',\'' + cycEsc + '\')"';
    return '<tr ' + rowClick + ' style="cursor:pointer">' + cols.map(c => c.renderCell(r, ctx)).join("") + '</tr>';
  }).join("");
}
