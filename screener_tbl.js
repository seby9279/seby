/* ============================================================================
   SCREENER TABLE & FAVORITES RENDERER (STRICT MIN CYCLES + DRAG & DROP)
============================================================================ */
window._scrColsDefault = [
  { id: "act",       label: "Fav / Buy",            sortKey: null },
  { id: "sym",       label: "Symbol",               sortKey: "sym" },
  { id: "name",      label: "Company",              sortKey: "name" },
  { id: "mc",        label: "Mkt Cap",              sortKey: "mc" },
  { id: "start",     label: "Start",                sortKey: "startDoy" },
  { id: "end",       label: "End",                  sortKey: "endDoy" },
  { id: "days",      label: "Period",               sortKey: "days" },
  { id: "avgRet",    label: "Avg Ret (SX)",         sortKey: "avgRet" },
  { id: "annRet",    label: "Ann. Ret",             sortKey: "annRet" },
  { id: "winRate",   label: "Win %",                sortKey: "winRate" },
  { id: "sxHit",     label: "SX Hit",               sortKey: "winRate" },/* ============================================================================
   SCREENER TABLE & FAVORITES RENDERER (STRICT MAX DROP + MIN CYCLES + DRAG & DROP)
============================================================================ */
window._scrColsDefault = [
  { id: "act",       label: "Fav / Buy",            sortKey: null },
  { id: "sym",       label: "Symbol",               sortKey: "sym" },
  { id: "name",      label: "Company",              sortKey: "name" },
  { id: "mc",        label: "Mkt Cap",              sortKey: "mc" },
  { id: "start",     label: "Start",                sortKey: "startDoy" },
  { id: "end",       label: "End",                  sortKey: "endDoy" },
  { id: "days",      label: "Period",               sortKey: "days" },
  { id: "avgRet",    label: "Avg Ret (SX)",         sortKey: "avgRet" },
  { id: "annRet",    label: "Ann. Ret",             sortKey: "annRet" },
  { id: "winRate",   label: "Win %",                sortKey: "winRate" },
  { id: "sxHit",     label: "SX Hit",               sortKey: "winRate" },
  { id: "target4Y",  label: "4Y Target",            sortKey: "target4Y" },
  { id: "volF",      label: "Vol.F",                sortKey: "volF" },
  { id: "realOdds",  label: "Real Odds",            sortKey: "realOdds" },
  { id: "cycHit",    label: "4Y Hit",               sortKey: "cycHit" },
  { id: "combTarget",label: "Comb. Target",         sortKey: "combTarget" },
  { id: "tgtPrice",  label: "Target Price ($ / €)", sortKey: "targetPriceUsd" },
  { id: "combHit",   label: "Comb. Hit",            sortKey: "combHit" },
  { id: "avgDrop",   label: "Avg Drop",             sortKey: "avgDrop" },
  { id: "maxDrop",   label: "Max Drop",             sortKey: "maxDrop" },
  { id: "comment",   label: "Comentariu Pattern",   sortKey: null }
];

window._scrDragColId = null;

function getActiveScreenerCols(){
  try{
    const saved = JSON.parse(localStorage.getItem("seasonax_scr_col_order_v1") || "null");
    if(Array.isArray(saved) && saved.length > 5){
      const map = new Map(window._scrColsDefault.map(c => [c.id, c]));
      const ordered = [];
      for(const id of saved){
        if(map.has(id)){ ordered.push(map.get(id)); map.delete(id); }
      }
      for(const rem of map.values()) ordered.push(rem);
      return ordered;
    }
  }catch(e){}
  return window._scrColsDefault;
}

function onScrColDragStart(ev, colId){
  window._scrDragColId = colId;
  if(ev && ev.dataTransfer){
    ev.dataTransfer.effectAllowed = "move";
    try{ ev.dataTransfer.setData("text/plain", colId); }catch(e){}
  }
  if(ev && ev.currentTarget){
    ev.currentTarget.style.opacity = "0.5";
  }
}

function onScrColDragOver(ev){
  if(ev) ev.preventDefault();
  if(ev && ev.dataTransfer) ev.dataTransfer.dropEffect = "move";
  if(ev && ev.currentTarget){
    ev.currentTarget.style.borderLeft = "2.5px solid #009bb0";
  }
}

function onScrColDragLeave(ev){
  if(ev && ev.currentTarget){
    ev.currentTarget.style.borderLeft = "";
  }
}

function onScrColDragEnd(ev){
  if(ev && ev.currentTarget){
    ev.currentTarget.style.opacity = "1";
    ev.currentTarget.style.borderLeft = "";
  }
}

function onScrColDrop(ev, targetColId){
  if(ev){
    ev.preventDefault();
    if(ev.currentTarget){
      ev.currentTarget.style.borderLeft = "";
      ev.currentTarget.style.opacity = "1";
    }
  }
  const srcId = window._scrDragColId || (ev && ev.dataTransfer ? ev.dataTransfer.getData("text/plain") : "");
  window._scrDragColId = null;
  if(!srcId || !targetColId || srcId === targetColId) return;

  const currentCols = getActiveScreenerCols().map(c => c.id);
  const fromIdx = currentCols.indexOf(srcId);
  const toIdx = currentCols.indexOf(targetColId);
  if(fromIdx === -1 || toIdx === -1) return;

  currentCols.splice(fromIdx, 1);
  currentCols.splice(toIdx, 0, srcId);

  try{
    localStorage.setItem("seasonax_scr_col_order_v1", JSON.stringify(currentCols));
  }catch(e){}

  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();
  renderScreenerTable();
}

function resetScreenerColumns(){
  try{ localStorage.removeItem("seasonax_scr_col_order_v1"); }catch(e){}
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();
  renderScreenerTable();
}

function sortScreenerBy(key){
  if(!key) return;
  if(st.scrSortCol === key){
    st.scrSortAsc = !st.scrSortAsc;
  } else {
    st.scrSortCol = key;
    st.scrSortAsc = (key === "sym" || key === "name" || key === "avgDrop" || key === "maxDrop");
  }
  st.scrPage = 1;
  renderScreenerTable();
}

function changeScrPage(delta){
  const rows = getFilteredScreenerRows();
  const pageSize = parseInt(document.getElementById("scrPageSize")?.value || "100", 10) || 100;
  const maxPage = Math.max(1, Math.ceil(rows.length / pageSize));
  st.scrPage = Math.max(1, Math.min(maxPage, (st.scrPage || 1) + delta));
  renderScreenerTable();
}

function normalizeScreenerRow(r){
  if(!r) return null;
  const sym = r.sym || r.s || "";
  const name = r.name || r.n || sym;
  const sDoy = (r.sDoy !== undefined) ? r.sDoy : (r.startDoy || 0);
  const eDoy = (r.eDoy !== undefined) ? r.eDoy : (r.endDoy || 0);
  const days = r.days || r.durDays || 15;
  const avgRet = Number(r.avgRet) || 0;
  const annRet = Number(r.annRet) || 0;
  const winRate = Number(r.winRate !== undefined ? r.winRate : r.winPct) || 0;
  const wins = Number(r.wins !== undefined ? r.wins : r.sxWins) || 0;
  const total = Number(r.total !== undefined ? r.total : (r.N || r.cnt)) || 0;
  const target4Y = Number(r.target4Y !== undefined ? r.target4Y : (r.quantRet !== undefined ? r.quantRet : avgRet)) || 0;
  const combTarget = Number(r.combTarget !== undefined ? r.combTarget : (r.target !== undefined ? r.target : target4Y)) || 0;
  const volF = Number(r.volF !== undefined ? r.volF : (r.volFactor || 1)) || 1;
  const realOdds = Number(r.realOdds !== undefined ? r.realOdds : (r.rOdds !== undefined ? r.rOdds : winRate)) || 0;
  const cycHit = Number(r.cycHit !== undefined ? r.cycHit : r.hitCycles) || 0;
  const cycTotal = Number(r.cycTotal !== undefined ? r.cycTotal : r.totalCycles) || 0;
  const combHit = Number(r.combHit !== undefined ? r.combHit : r.simHits) || wins;
  const combTotal = Number(r.combTotal !== undefined ? r.combTotal : r.simTotal) || total;
  const avgDrop = Math.abs(Number(r.avgDrop !== undefined ? r.avgDrop : r.avgDropPct) || 0);
  const maxDrop = Math.abs(Number(r.maxDrop !== undefined ? r.maxDrop : r.worstDropPct) || 0);
  const lastPriceUsd = Number(r.lastPriceUsd !== undefined ? r.lastPriceUsd : r.lastPrice) || 0;
  const lastPriceEur = Number(r.lastPriceEur !== undefined ? r.lastPriceEur : (lastPriceUsd / 1.08)) || 0;
  const targetPriceUsd = Number(r.targetPriceUsd !== undefined ? r.targetPriceUsd : r.targetPrice) || 0;
  const targetPriceEur = Number(r.targetPriceEur !== undefined ? r.targetPriceEur : (targetPriceUsd / 1.08)) || 0;

  return Object.assign({}, r, {
    s: sym,
    sym: sym,
    n: name,
    name: name,
    sec: r.sec || r.sector || "Other",
    dir: r.dir || "long",
    sDoy: sDoy,
    eDoy: eDoy,
    startDoy: sDoy,
    endDoy: eDoy,
    sStr: r.sStr || r.start || r.startStr || (typeof doyToStr === "function" ? doyToStr(sDoy) : ""),
    eStr: r.eStr || r.end || r.endStr || (typeof doyToStr === "function" ? doyToStr(eDoy) : ""),
    days: days,
    months: r.months || (days / 30.4375),
    mc: Number(r.mc) || 0,
    avgRet: avgRet,
    annRet: annRet,
    winRate: winRate,
    winPct: winRate,
    wins: wins,
    total: total,
    cnt: total,
    misses: Math.max(0, total - wins),
    target4Y: target4Y,
    quantRet: target4Y,
    combTarget: combTarget,
    avgTarget: combTarget,
    volF: volF,
    volFactor: volF,
    realOdds: realOdds,
    rOdds: realOdds,
    cycHit: cycHit,
    cycTotal: cycTotal,
    combHit: combHit,
    combTotal: combTotal,
    avgDrop: avgDrop,
    avgDropPct: avgDrop,
    maxDrop: maxDrop,
    worstDropPct: maxDrop,
    lastPriceUsd: lastPriceUsd,
    lastPriceEur: lastPriceEur,
    targetPriceUsd: targetPriceUsd,
    targetPriceEur: targetPriceEur,
    cycle: r.cycle || (document.getElementById("scrCycle")?.value || "all")
  });
}

function parseFilterPositive(raw, fallback){
  if(raw === undefined || raw === null) return fallback;
  const s = String(raw).trim().toLowerCase();
  if(!s || s === "all" || s === "any" || s === "none" || s === "999" || s === "9999") return fallback;
  const n = Math.abs(parseFloat(s.replace(/[^0-9.\-]/g, "")));
  return isNaN(n) ? fallback : n;
}

function getFilteredScreenerRows(){
  const raw = Array.isArray(st.scrResults) ? st.scrResults : [];
  const winFilter = parseFilterPositive(document.getElementById("scrWinFilter")?.value, 0);
  const maxMissesRaw = document.getElementById("scrCombHitStrict")?.value || "999";
  const maxMisses = maxMissesRaw === "all" ? 999 : parseInt(maxMissesRaw, 10);
  const minTarget = parseFilterPositive(document.getElementById("scrMinTargetAvg")?.value, 0);
  const maxDrop = parseFilterPositive(document.getElementById("scrMaxDropLimit")?.value, Infinity);
  const minMcap = parseFilterPositive(document.getElementById("scrMinMarketCap")?.value, 0);
  const maxDivPct = parseFilterPositive(document.getElementById("scrMaxDivPct")?.value, 999);
  const minRealOdds = parseFilterPositive(document.getElementById("scrOddsFilter")?.value, 0);
  const minCycles = parseInt(document.getElementById("scrMinCycles")?.value || "0", 10) || 0;
  const strictHist = (document.getElementById("scrStrictHist")?.value || "0") === "1";
  const examYears = parseInt(document.getElementById("scrYears")?.value || "40", 10) || 40;
  const maxResults = parseInt(document.getElementById("scrMaxResults")?.value || "9999", 10) || 9999;

  const out = [];
  for(let i = 0; i < raw.length; i++){
    const r = normalizeScreenerRow(raw[i]);
    if(!r) continue;
    if(winFilter > 0 && r.winRate < winFilter) continue;
    if(!isNaN(maxMisses) && maxMisses < 900 && r.misses > maxMisses) continue;
    if(minTarget > 0 && r.combTarget < minTarget) continue;
    if(maxDrop < 900 && r.maxDrop > maxDrop) continue;
    if(minMcap > 0 && r.mc > 0 && r.mc < minMcap) continue;
    if(maxDivPct < 900 && Math.abs(r.combTarget - r.avgRet) > maxDivPct) continue;
    if(minRealOdds > 0 && r.realOdds < minRealOdds) continue;
    if(minCycles > 0 && r.cycHit < minCycles) continue;
    if(strictHist && examYears < 90 && r.total < Math.min(examYears, 10)) continue;
    out.push(r);
  }

  const sortCol = st.scrSortCol || "combTarget";
  const asc = !!st.scrSortAsc;
  out.sort((a, b) => {
    const va = a[sortCol];
    const vb = b[sortCol];
    if(typeof va === "string" || typeof vb === "string"){
      return asc ? String(va || "").localeCompare(String(vb || "")) : String(vb || "").localeCompare(String(va || ""));
    }
    const na = Number(va) || 0;
    const nb = Number(vb) || 0;
    return asc ? (na - nb) : (nb - na);
  });

  return out.slice(0, maxResults);
}

function openChartFromScreener(sym, sDoy, eDoy){
  const cyc = document.getElementById("scrCycle")?.value || "all";
  const yrs = document.getElementById("scrYears")?.value || "40";
  const dateParam = document.getElementById("scrStartDate")?.value || "";
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("view", "chart");
  url.searchParams.set("sym", sym);
  if(sDoy !== undefined && sDoy !== null) url.searchParams.set("s", String(sDoy));
  if(eDoy !== undefined && eDoy !== null) url.searchParams.set("e", String(eDoy));
  url.searchParams.set("dir", "long");
  url.searchParams.set("yrs", String(yrs));
  url.searchParams.set("cyc", String(cyc));
  if(dateParam) url.searchParams.set("scrDate", dateParam);
  window.open(url.toString(), "_blank");
}

function openBuyFromScreener(sym, sDoy, eDoy){
  const list = Array.isArray(st.scrResults) ? st.scrResults : [];
  const favs = (typeof getScreenerFavorites === "function") ? getScreenerFavorites() : [];
  const rawRow = list.find(r => (r.sym === sym || r.s === sym) && Number(r.sDoy ?? r.startDoy) === Number(sDoy))
              || favs.find(r => (r.sym === sym || r.s === sym) && Number(r.sDoy ?? r.startDoy) === Number(sDoy))
              || list.find(r => (r.sym === sym || r.s === sym));
  const row = normalizeScreenerRow(rawRow);
  if(!row){
    alert("Nu s-au găsit datele pentru " + sym);
    return;
  }

  if(typeof addPositionToPortfolio === "function"){
    addPositionToPortfolio(row);
    return;
  }

  try{
    const slotKey = "seasonax_portfolio_v1";
    const port = JSON.parse(localStorage.getItem(slotKey) || "{}") || {};
    if(!Array.isArray(port.positions)) port.positions = [];
    const cmt = (typeof getScreenerNoteForSym === "function" ? getScreenerNoteForSym(sym) : "") || row.comment || "";
    port.positions.push({
      id: "pos_" + Date.now(),
      sym: row.sym,
      name: row.name,
      sDoy: row.sDoy,
      eDoy: row.eDoy,
      startStr: row.sStr,
      endStr: row.eStr,
      entryDate: new Date().toISOString().slice(0, 10),
      entryPriceUsd: row.lastPriceUsd || 0,
      entryPriceEur: row.lastPriceEur || 0,
      targetPct: row.combTarget || row.avgRet,
      targetPriceUsd: row.targetPriceUsd || 0,
      targetPriceEur: row.targetPriceEur || 0,
      comment: cmt
    });
    localStorage.setItem(slotKey, JSON.stringify(port));
    if(typeof updatePortfolioTabBadge === "function") updatePortfolioTabBadge();
    const badge = document.getElementById("statusBadge");
    if(badge){
      badge.style.background = "#dcfce7";
      badge.style.color = "#166534";
      badge.textContent = "✅ Adăugat " + row.sym + " în Portfolio!";
    }
  }catch(e){}
}

function buildScreenerRowCellsHtml(r, cols, isFavRow){
  const favs = (typeof getScreenerFavorites === "function") ? getScreenerFavorites() : [];
  const favKey = (typeof buildFavPatternKey === "function")
    ? buildFavPatternKey(r.sym, r.sDoy, r.eDoy, r.cycle)
    : (r.sym + "_" + r.sDoy + "_" + r.eDoy + "_" + (r.cycle || "all"));
  const isFav = isFavRow || favs.some(f => f && (f.favKey === favKey || (f.sym === r.sym && Number(f.sDoy) === Number(r.sDoy) && Number(f.eDoy) === Number(r.eDoy))));
  const cmtVal = (isFavRow ? r.comment : ((typeof getScreenerNoteForSym === "function" ? getScreenerNoteForSym(r.sym) : "") || r.comment || "")) || "";

  const cycParam = document.getElementById("scrCycle")?.value || "all";
  const yrsParam = document.getElementById("scrYears")?.value || "40";
  const dateParam = document.getElementById("scrStartDate")?.value || "";
  const chartUrl = "?view=chart&sym=" + encodeURIComponent(r.sym) + "&s=" + r.sDoy + "&e=" + r.eDoy + "&dir=long&yrs=" + yrsParam + "&cyc=" + cycParam + "&scrDate=" + dateParam;

  return cols.map(col => {
    switch(col.id){
      case "act":
        if(isFavRow){
          return `<td style="white-space:nowrap">
            <button onclick="removeFromScreenerFavorites('${favKey}')" style="background:#fee2e2;color:#dc2626;border:1px solid #fecaca;border-radius:4px;padding:2px 6px;font-size:11px;font-weight:700;cursor:pointer" title="Elimină din Favorite">✕</button>
            <button onclick="openBuyFromScreener('${r.sym}',${r.sDoy},${r.eDoy})" style="background:#009bb0;color:#fff;border:none;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:700;cursor:pointer;margin-left:3px">+ Buy</button>
          </td>`;
        }
        return `<td style="white-space:nowrap">
          <button onclick="toggleScreenerFavorite('${r.sym}',${r.sDoy},${r.eDoy},'${r.cycle || "all"}')" style="border:none;background:none;cursor:pointer;font-size:14px;color:${isFav ? "#f59e0b" : "#cbd5e1"}" title="Salvează la Favorite">${isFav ? "★" : "☆"}</button>
          <button onclick="openBuyFromScreener('${r.sym}',${r.sDoy},${r.eDoy})" style="background:#009bb0;color:#fff;border:none;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:700;cursor:pointer;margin-left:2px">+ Buy</button>
        </td>`;
      case "sym":
        return `<td><a href="${chartUrl}" target="_blank" rel="noopener noreferrer" onclick="event.preventDefault();openChartFromScreener('${r.sym}',${r.sDoy},${r.eDoy})" style="font-weight:800;color:#0369a1;text-decoration:none">${r.sym}</a></td>`;
      case "name":
        return `<td style="max-width:175px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${(r.name || "").replace(/"/g, "&quot;")}">${r.name}</td>`;
      case "mc":
        return `<td style="font-weight:600;color:#475569">${r.mc > 0 ? "$" + Math.round(r.mc) + "B" : "—"}</td>`;
      case "start":
        return `<td style="white-space:nowrap">${r.sStr}</td>`;
      case "end":
        return `<td style="white-space:nowrap">${r.eStr}</td>`;
      case "days":
        return `<td style="white-space:nowrap">${(r.days / 30.4375).toFixed(1)}m <span style="color:#94a3b8;font-size:10px">(${r.days}d)</span></td>`;
      case "avgRet":
        return `<td style="color:#15803d;font-weight:700">+${r.avgRet.toFixed(2)}%</td>`;
      case "annRet":
        return `<td style="color:#0284c7;font-weight:700">+${r.annRet.toFixed(2)}%</td>`;
      case "winRate":
        return `<td style="white-space:nowrap"><b>${r.winRate.toFixed(1)}%</b> <span style="color:#64748b;font-size:11px">(${r.wins}/${r.total})</span></td>`;
      case "sxHit":
        return `<td>${r.winRate.toFixed(0)}%</td>`;
      case "target4Y":
        return `<td style="color:#0369a1;font-weight:700">+${r.target4Y.toFixed(2)}%</td>`;
      case "volF":
        return `<td>${r.volF.toFixed(2)}x</td>`;
      case "realOdds":
        return `<td><b>${r.realOdds.toFixed(0)}%</b></td>`;
      case "cycHit":
        return `<td>${r.cycHit}/${r.cycTotal}</td>`;
      case "combTarget":
        return `<td style="color:#0f766e;font-weight:800;background:#f0fdfa">+${r.combTarget.toFixed(2)}%</td>`;
      case "tgtPrice":
        return `<td style="font-size:11px;white-space:nowrap"><b>${r.targetPriceUsd.toFixed(2)} $</b> / ${r.targetPriceEur.toFixed(2)} €<div style="color:#64748b;font-size:10px">Azi: ${r.lastPriceUsd.toFixed(2)} $ / ${r.lastPriceEur.toFixed(2)} €</div></td>`;
      case "combHit":
        return `<td>${r.combHit}/${r.combTotal}</td>`;
      case "avgDrop":
        return `<td style="color:#dc2626">${r.avgDrop > 0 ? "-" + r.avgDrop.toFixed(2) + "%" : "0.00%"}</td>`;
      case "maxDrop":
        return `<td style="color:#b91c1c;font-weight:700">${r.maxDrop > 0 ? "-" + r.maxDrop.toFixed(2) + "%" : "0.00%"}</td>`;
      case "comment":
        if(isFavRow){
          return `<td><input type="text" value="${cmtVal.replace(/"/g, "&quot;")}" placeholder="Comentariu pattern..." oninput="updateFavoriteComment('${favKey}', this.value)" style="width:145px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:11px"></td>`;
        }
        return `<td><input type="text" value="${cmtVal.replace(/"/g, "&quot;")}" placeholder="Notă..." oninput="saveScreenerNoteForSym('${r.sym}', this.value)" style="width:130px;padding:3px 6px;border:1px solid #e2e8f0;border-radius:4px;font-size:11px"></td>`;
      default:
        return `<td>—</td>`;
    }
  }).join("");
}

function buildDraggableHeaderRowHtml(cols, sortable){
  return `<tr>${cols.map(c => {
    const arrow = (sortable && c.sortKey && st.scrSortCol === c.sortKey) ? (st.scrSortAsc ? " ▲" : " ▼") : "";
    const clickAttr = (sortable && c.sortKey) ? `onclick="sortScreenerBy('${c.sortKey}')"` : "";
    return `<th ${clickAttr}
      draggable="true"
      ondragstart="onScrColDragStart(event,'${c.id}')"
      ondragover="onScrColDragOver(event)"
      ondragleave="onScrColDragLeave(event)"
      ondragend="onScrColDragEnd(event)"
      ondrop="onScrColDrop(event,'${c.id}')"
      title="Trage pentru a muta coloana"
      style="cursor:grab;white-space:nowrap;user-select:none">${c.label}${arrow}</th>`;
  }).join("")}</tr>`;
}

function renderScreenerFavorites(){
  const favTHead = document.getElementById("scrFavTHead");
  const favTBody = document.getElementById("scrFavTBody");
  const favLbl   = document.getElementById("scrFavCountLbl");
  const favs = (typeof getScreenerFavorites === "function") ? getScreenerFavorites() : [];

  if(favLbl) favLbl.textContent = `⭐ Lista Favorite (${favs.length})`;
  const cols = getActiveScreenerCols();

  if(favTHead){
    favTHead.innerHTML = buildDraggableHeaderRowHtml(cols, false);
  }
  if(favTBody){
    if(favs.length === 0){
      favTBody.innerHTML = `<tr><td colspan="${cols.length}" style="text-align:center;padding:12px;color:#94a3b8;font-size:12px">Niciun pattern salvat la favorite încă. Apasă ☆ pe orice rând din tabel.</td></tr>`;
    } else {
      favTBody.innerHTML = favs.map(f => {
        const norm = normalizeScreenerRow(f);
        return `<tr>${buildScreenerRowCellsHtml(norm, cols, true)}</tr>`;
      }).join("");
    }
  }
}

function renderScreenerTable(){
  const thead = document.getElementById("scrTHead");
  const tbody = document.getElementById("scrTBody");
  const countLbl = document.getElementById("scrCountLbl");
  const pageLbl = document.getElementById("scrPageLbl");

  const cols = getActiveScreenerCols();
  const rows = getFilteredScreenerRows();
  const totalScanned = st.scrScannedCount || (Array.isArray(st.scrResults) ? st.scrResults.length : 0);

  const pageSize = parseInt(document.getElementById("scrPageSize")?.value || "100", 10) || 100;
  const maxPage = Math.max(1, Math.ceil(rows.length / pageSize));
  if((st.scrPage || 1) > maxPage) st.scrPage = 1;
  const page = st.scrPage || 1;
  const startIdx = (page - 1) * pageSize;
  const slice = rows.slice(startIdx, startIdx + pageSize);

  if(countLbl){
    countLbl.textContent = `${rows.length} pattern-uri afișate din ${totalScanned} scanate` + (rows.length === 0 && totalScanned > 0 ? " (relaxează filtrele)" : "");
  }
  if(pageLbl){
    pageLbl.textContent = `Page ${page} of ${maxPage}`;
  }

  if(thead){
    thead.innerHTML = buildDraggableHeaderRowHtml(cols, true);
  }

  if(tbody){
    if(slice.length === 0){
      tbody.innerHTML = `<tr><td colspan="${cols.length}" style="text-align:center;padding:22px;color:#64748b;font-size:13px">Nicio oportunitate găsită cu filtrele curente. Încearcă să mărești <b>Max Ratări</b>, să alegi <b>U.S. election cycle: All years</b> sau să scazi <b>Min. Comb. Target (%)</b>.</td></tr>`;
    } else {
      tbody.innerHTML = slice.map(r => `<tr>${buildScreenerRowCellsHtml(r, cols, false)}</tr>`).join("");
    }
  }

  renderScreenerFavorites();
}

function expScreenerCSV(){
  if(typeof exportScreenerCSV === "function") exportScreenerCSV();
}

  { id: "target4Y",  label: "4Y Target",            sortKey: "target4Y" },
  { id: "volF",      label: "Vol.F",                sortKey: "volF" },
  { id: "realOdds",  label: "Real Odds",            sortKey: "realOdds" },
  { id: "cycHit",    label: "4Y Hit",               sortKey: "cycHit" },
  { id: "combTarget",label: "Comb. Target",         sortKey: "combTarget" },
  { id: "tgtPrice",  label: "Target Price ($ / €)", sortKey: "targetPriceUsd" },
  { id: "combHit",   label: "Comb. Hit",            sortKey: "combHit" },
  { id: "avgDrop",   label: "Avg Drop",             sortKey: "avgDrop" },
  { id: "maxDrop",   label: "Max Drop",             sortKey: "maxDrop" },
  { id: "comment",   label: "Comentariu Pattern",   sortKey: null }
];

window._scrDragColId = null;

function getActiveScreenerCols(){
  try{
    const saved = JSON.parse(localStorage.getItem("seasonax_scr_col_order_v1") || "null");
    if(Array.isArray(saved) && saved.length > 5){
      const map = new Map(window._scrColsDefault.map(c => [c.id, c]));
      const ordered = [];
      for(const id of saved){
        if(map.has(id)){ ordered.push(map.get(id)); map.delete(id); }
      }
      for(const rem of map.values()) ordered.push(rem);
      return ordered;
    }
  }catch(e){}
  return window._scrColsDefault;
}

function onScrColDragStart(ev, colId){
  window._scrDragColId = colId;
  if(ev && ev.dataTransfer){
    ev.dataTransfer.effectAllowed = "move";
    try{ ev.dataTransfer.setData("text/plain", colId); }catch(e){}
  }
  if(ev && ev.currentTarget){
    ev.currentTarget.style.opacity = "0.5";
  }
}

function onScrColDragOver(ev){
  if(ev) ev.preventDefault();
  if(ev && ev.dataTransfer) ev.dataTransfer.dropEffect = "move";
  if(ev && ev.currentTarget){
    ev.currentTarget.style.borderLeft = "2.5px solid #009bb0";
  }
}

function onScrColDragLeave(ev){
  if(ev && ev.currentTarget){
    ev.currentTarget.style.borderLeft = "";
  }
}

function onScrColDragEnd(ev){
  if(ev && ev.currentTarget){
    ev.currentTarget.style.opacity = "1";
    ev.currentTarget.style.borderLeft = "";
  }
}

function onScrColDrop(ev, targetColId){
  if(ev){
    ev.preventDefault();
    if(ev.currentTarget){
      ev.currentTarget.style.borderLeft = "";
      ev.currentTarget.style.opacity = "1";
    }
  }
  const srcId = window._scrDragColId || (ev && ev.dataTransfer ? ev.dataTransfer.getData("text/plain") : "");
  window._scrDragColId = null;
  if(!srcId || !targetColId || srcId === targetColId) return;

  const currentCols = getActiveScreenerCols().map(c => c.id);
  const fromIdx = currentCols.indexOf(srcId);
  const toIdx = currentCols.indexOf(targetColId);
  if(fromIdx === -1 || toIdx === -1) return;

  currentCols.splice(fromIdx, 1);
  currentCols.splice(toIdx, 0, srcId);

  try{
    localStorage.setItem("seasonax_scr_col_order_v1", JSON.stringify(currentCols));
  }catch(e){}

  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();
  renderScreenerTable();
}

function resetScreenerColumns(){
  try{ localStorage.removeItem("seasonax_scr_col_order_v1"); }catch(e){}
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();
  renderScreenerTable();
}

function sortScreenerBy(key){
  if(!key) return;
  if(st.scrSortCol === key){
    st.scrSortAsc = !st.scrSortAsc;
  } else {
    st.scrSortCol = key;
    st.scrSortAsc = (key === "sym" || key === "name" || key === "avgDrop" || key === "maxDrop");
  }
  st.scrPage = 1;
  renderScreenerTable();
}

function changeScrPage(delta){
  const rows = getFilteredScreenerRows();
  const pageSize = parseInt(document.getElementById("scrPageSize")?.value || "100", 10) || 100;
  const maxPage = Math.max(1, Math.ceil(rows.length / pageSize));
  st.scrPage = Math.max(1, Math.min(maxPage, (st.scrPage || 1) + delta));
  renderScreenerTable();
}

function normalizeScreenerRow(r){
  if(!r) return null;
  const sym = r.sym || r.s || "";
  const name = r.name || r.n || sym;
  const sDoy = (r.sDoy !== undefined) ? r.sDoy : (r.startDoy || 0);
  const eDoy = (r.eDoy !== undefined) ? r.eDoy : (r.endDoy || 0);
  const days = r.days || r.durDays || 15;
  const avgRet = Number(r.avgRet) || 0;
  const annRet = Number(r.annRet) || 0;
  const winRate = Number(r.winRate !== undefined ? r.winRate : r.winPct) || 0;
  const wins = Number(r.wins !== undefined ? r.wins : r.sxWins) || 0;
  const total = Number(r.total !== undefined ? r.total : (r.N || r.cnt)) || 0;
  const target4Y = Number(r.target4Y !== undefined ? r.target4Y : (r.quantRet !== undefined ? r.quantRet : avgRet)) || 0;
  const combTarget = Number(r.combTarget !== undefined ? r.combTarget : (r.target !== undefined ? r.target : target4Y)) || 0;
  const volF = Number(r.volF !== undefined ? r.volF : (r.volFactor || 1)) || 1;
  const realOdds = Number(r.realOdds !== undefined ? r.realOdds : (r.rOdds !== undefined ? r.rOdds : winRate)) || 0;
  const cycHit = Number(r.cycHit !== undefined ? r.cycHit : r.hitCycles) || 0;
  const cycTotal = Number(r.cycTotal !== undefined ? r.cycTotal : r.totalCycles) || 0;
  const combHit = Number(r.combHit !== undefined ? r.combHit : r.simHits) || wins;
  const combTotal = Number(r.combTotal !== undefined ? r.combTotal : r.simTotal) || total;
  const avgDrop = Math.abs(Number(r.avgDrop !== undefined ? r.avgDrop : r.avgDropPct) || 0);
  const maxDrop = Math.abs(Number(r.maxDrop !== undefined ? r.maxDrop : r.worstDropPct) || 0);
  const lastPriceUsd = Number(r.lastPriceUsd !== undefined ? r.lastPriceUsd : r.lastPrice) || 0;
  const lastPriceEur = Number(r.lastPriceEur !== undefined ? r.lastPriceEur : (lastPriceUsd / 1.08)) || 0;
  const targetPriceUsd = Number(r.targetPriceUsd !== undefined ? r.targetPriceUsd : r.targetPrice) || 0;
  const targetPriceEur = Number(r.targetPriceEur !== undefined ? r.targetPriceEur : (targetPriceUsd / 1.08)) || 0;

  return Object.assign({}, r, {
    s: sym,
    sym: sym,
    n: name,
    name: name,
    sec: r.sec || r.sector || "Other",
    dir: r.dir || "long",
    sDoy: sDoy,
    eDoy: eDoy,
    startDoy: sDoy,
    endDoy: eDoy,
    sStr: r.sStr || r.start || r.startStr || (typeof doyToStr === "function" ? doyToStr(sDoy) : ""),
    eStr: r.eStr || r.end || r.endStr || (typeof doyToStr === "function" ? doyToStr(eDoy) : ""),
    days: days,
    months: r.months || (days / 30.4375),
    mc: Number(r.mc) || 0,
    avgRet: avgRet,
    annRet: annRet,
    winRate: winRate,
    winPct: winRate,
    wins: wins,
    total: total,
    cnt: total,
    misses: Math.max(0, total - wins),
    target4Y: target4Y,
    quantRet: target4Y,
    combTarget: combTarget,
    avgTarget: combTarget,
    volF: volF,
    volFactor: volF,
    realOdds: realOdds,
    rOdds: realOdds,
    cycHit: cycHit,
    cycTotal: cycTotal,
    combHit: combHit,
    combTotal: combTotal,
    avgDrop: avgDrop,
    avgDropPct: avgDrop,
    maxDrop: maxDrop,
    worstDropPct: maxDrop,
    lastPriceUsd: lastPriceUsd,
    lastPriceEur: lastPriceEur,
    targetPriceUsd: targetPriceUsd,
    targetPriceEur: targetPriceEur,
    cycle: r.cycle || (document.getElementById("scrCycle")?.value || "all")
  });
}

function getFilteredScreenerRows(){
  const raw = Array.isArray(st.scrResults) ? st.scrResults : [];
  const winFilter = parseFloat(document.getElementById("scrWinFilter")?.value || "0") || 0;
  const maxMissesRaw = document.getElementById("scrCombHitStrict")?.value || "999";
  const maxMisses = parseInt(maxMissesRaw, 10);
  const minTarget = parseFloat(document.getElementById("scrMinTargetAvg")?.value || "0") || 0;
  const maxDropRaw = document.getElementById("scrMaxDropLimit")?.value || "";
  const maxDrop = maxDropRaw !== "" ? parseFloat(maxDropRaw) : Infinity;
  const minMcap = parseFloat(document.getElementById("scrMinMarketCap")?.value || "0") || 0;
  const maxDivPct = parseFloat(document.getElementById("scrMaxDivPct")?.value || "999") || 999;
  const minRealOdds = parseFloat(document.getElementById("scrOddsFilter")?.value || "0") || 0;
  const minCycles = parseInt(document.getElementById("scrMinCycles")?.value || "0", 10) || 0;
  const strictHist = (document.getElementById("scrStrictHist")?.value || "0") === "1";
  const examYears = parseInt(document.getElementById("scrYears")?.value || "40", 10) || 40;
  const maxResults = parseInt(document.getElementById("scrMaxResults")?.value || "9999", 10) || 9999;

  const out = [];
  for(let i = 0; i < raw.length; i++){
    const r = normalizeScreenerRow(raw[i]);
    if(!r) continue;
    if(winFilter > 0 && r.winRate < winFilter) continue;
    if(!isNaN(maxMisses) && maxMisses < 900 && r.misses > maxMisses) continue;
    if(minTarget > 0 && r.combTarget < minTarget) continue;
    if(!isNaN(maxDrop) && maxDrop < 900 && r.maxDrop > maxDrop) continue;
    if(minMcap > 0 && r.mc > 0 && r.mc < minMcap) continue;
    if(maxDivPct < 900 && Math.abs(r.combTarget - r.avgRet) > maxDivPct) continue;
    if(minRealOdds > 0 && r.realOdds < minRealOdds) continue;
    if(minCycles > 0 && r.cycHit < minCycles) continue;
    if(strictHist && examYears < 90 && r.total < Math.min(examYears, 10)) continue;
    out.push(r);
  }

  const sortCol = st.scrSortCol || "combTarget";
  const asc = !!st.scrSortAsc;
  out.sort((a, b) => {
    const va = a[sortCol];
    const vb = b[sortCol];
    if(typeof va === "string" || typeof vb === "string"){
      return asc ? String(va || "").localeCompare(String(vb || "")) : String(vb || "").localeCompare(String(va || ""));
    }
    const na = Number(va) || 0;
    const nb = Number(vb) || 0;
    return asc ? (na - nb) : (nb - na);
  });

  return out.slice(0, maxResults);
}

function openChartFromScreener(sym, sDoy, eDoy){
  const cyc = document.getElementById("scrCycle")?.value || "all";
  const yrs = document.getElementById("scrYears")?.value || "40";
  const dateParam = document.getElementById("scrStartDate")?.value || "";
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("view", "chart");
  url.searchParams.set("sym", sym);
  if(sDoy !== undefined && sDoy !== null) url.searchParams.set("s", String(sDoy));
  if(eDoy !== undefined && eDoy !== null) url.searchParams.set("e", String(eDoy));
  url.searchParams.set("dir", "long");
  url.searchParams.set("yrs", String(yrs));
  url.searchParams.set("cyc", String(cyc));
  if(dateParam) url.searchParams.set("scrDate", dateParam);
  window.open(url.toString(), "_blank");
}

function openBuyFromScreener(sym, sDoy, eDoy){
  const list = Array.isArray(st.scrResults) ? st.scrResults : [];
  const favs = (typeof getScreenerFavorites === "function") ? getScreenerFavorites() : [];
  const rawRow = list.find(r => (r.sym === sym || r.s === sym) && Number(r.sDoy ?? r.startDoy) === Number(sDoy))
              || favs.find(r => (r.sym === sym || r.s === sym) && Number(r.sDoy ?? r.startDoy) === Number(sDoy))
              || list.find(r => (r.sym === sym || r.s === sym));
  const row = normalizeScreenerRow(rawRow);
  if(!row){
    alert("Nu s-au găsit datele pentru " + sym);
    return;
  }

  if(typeof addPositionToPortfolio === "function"){
    addPositionToPortfolio(row);
    return;
  }

  try{
    const slotKey = "seasonax_portfolio_v1";
    const port = JSON.parse(localStorage.getItem(slotKey) || "{}") || {};
    if(!Array.isArray(port.positions)) port.positions = [];
    const cmt = (typeof getScreenerNoteForSym === "function" ? getScreenerNoteForSym(sym) : "") || row.comment || "";
    port.positions.push({
      id: "pos_" + Date.now(),
      sym: row.sym,
      name: row.name,
      sDoy: row.sDoy,
      eDoy: row.eDoy,
      startStr: row.sStr,
      endStr: row.eStr,
      entryDate: new Date().toISOString().slice(0, 10),
      entryPriceUsd: row.lastPriceUsd || 0,
      entryPriceEur: row.lastPriceEur || 0,
      targetPct: row.combTarget || row.avgRet,
      targetPriceUsd: row.targetPriceUsd || 0,
      targetPriceEur: row.targetPriceEur || 0,
      comment: cmt
    });
    localStorage.setItem(slotKey, JSON.stringify(port));
    if(typeof updatePortfolioTabBadge === "function") updatePortfolioTabBadge();
    const badge = document.getElementById("statusBadge");
    if(badge){
      badge.style.background = "#dcfce7";
      badge.style.color = "#166534";
      badge.textContent = "✅ Adăugat " + row.sym + " în Portfolio!";
    }
  }catch(e){}
}

function buildScreenerRowCellsHtml(r, cols, isFavRow){
  const favs = (typeof getScreenerFavorites === "function") ? getScreenerFavorites() : [];
  const favKey = (typeof buildFavPatternKey === "function")
    ? buildFavPatternKey(r.sym, r.sDoy, r.eDoy, r.cycle)
    : (r.sym + "_" + r.sDoy + "_" + r.eDoy + "_" + (r.cycle || "all"));
  const isFav = isFavRow || favs.some(f => f && (f.favKey === favKey || (f.sym === r.sym && Number(f.sDoy) === Number(r.sDoy) && Number(f.eDoy) === Number(r.eDoy))));
  const cmtVal = (isFavRow ? r.comment : ((typeof getScreenerNoteForSym === "function" ? getScreenerNoteForSym(r.sym) : "") || r.comment || "")) || "";

  const cycParam = document.getElementById("scrCycle")?.value || "all";
  const yrsParam = document.getElementById("scrYears")?.value || "40";
  const dateParam = document.getElementById("scrStartDate")?.value || "";
  const chartUrl = "?view=chart&sym=" + encodeURIComponent(r.sym) + "&s=" + r.sDoy + "&e=" + r.eDoy + "&dir=long&yrs=" + yrsParam + "&cyc=" + cycParam + "&scrDate=" + dateParam;

  return cols.map(col => {
    switch(col.id){
      case "act":
        if(isFavRow){
          return `<td style="white-space:nowrap">
            <button onclick="removeFromScreenerFavorites('${favKey}')" style="background:#fee2e2;color:#dc2626;border:1px solid #fecaca;border-radius:4px;padding:2px 6px;font-size:11px;font-weight:700;cursor:pointer" title="Elimină din Favorite">✕</button>
            <button onclick="openBuyFromScreener('${r.sym}',${r.sDoy},${r.eDoy})" style="background:#009bb0;color:#fff;border:none;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:700;cursor:pointer;margin-left:3px">+ Buy</button>
          </td>`;
        }
        return `<td style="white-space:nowrap">
          <button onclick="toggleScreenerFavorite('${r.sym}',${r.sDoy},${r.eDoy},'${r.cycle || "all"}')" style="border:none;background:none;cursor:pointer;font-size:14px;color:${isFav ? "#f59e0b" : "#cbd5e1"}" title="Salvează la Favorite">${isFav ? "★" : "☆"}</button>
          <button onclick="openBuyFromScreener('${r.sym}',${r.sDoy},${r.eDoy})" style="background:#009bb0;color:#fff;border:none;border-radius:4px;padding:2px 7px;font-size:11px;font-weight:700;cursor:pointer;margin-left:2px">+ Buy</button>
        </td>`;
      case "sym":
        return `<td><a href="${chartUrl}" target="_blank" rel="noopener noreferrer" onclick="event.preventDefault();openChartFromScreener('${r.sym}',${r.sDoy},${r.eDoy})" style="font-weight:800;color:#0369a1;text-decoration:none">${r.sym}</a></td>`;
      case "name":
        return `<td style="max-width:175px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${(r.name || "").replace(/"/g, "&quot;")}">${r.name}</td>`;
      case "mc":
        return `<td style="font-weight:600;color:#475569">${r.mc > 0 ? "$" + Math.round(r.mc) + "B" : "—"}</td>`;
      case "start":
        return `<td style="white-space:nowrap">${r.sStr}</td>`;
      case "end":
        return `<td style="white-space:nowrap">${r.eStr}</td>`;
      case "days":
        return `<td style="white-space:nowrap">${(r.days / 30.4375).toFixed(1)}m <span style="color:#94a3b8;font-size:10px">(${r.days}d)</span></td>`;
      case "avgRet":
        return `<td style="color:#15803d;font-weight:700">+${r.avgRet.toFixed(2)}%</td>`;
      case "annRet":
        return `<td style="color:#0284c7;font-weight:700">+${r.annRet.toFixed(2)}%</td>`;
      case "winRate":
        return `<td style="white-space:nowrap"><b>${r.winRate.toFixed(1)}%</b> <span style="color:#64748b;font-size:11px">(${r.wins}/${r.total})</span></td>`;
      case "sxHit":
        return `<td>${r.winRate.toFixed(0)}%</td>`;
      case "target4Y":
        return `<td style="color:#0369a1;font-weight:700">+${r.target4Y.toFixed(2)}%</td>`;
      case "volF":
        return `<td>${r.volF.toFixed(2)}x</td>`;
      case "realOdds":
        return `<td><b>${r.realOdds.toFixed(0)}%</b></td>`;
      case "cycHit":
        return `<td>${r.cycHit}/${r.cycTotal}</td>`;
      case "combTarget":
        return `<td style="color:#0f766e;font-weight:800;background:#f0fdfa">+${r.combTarget.toFixed(2)}%</td>`;
      case "tgtPrice":
        return `<td style="font-size:11px;white-space:nowrap"><b>${r.targetPriceUsd.toFixed(2)} $</b> / ${r.targetPriceEur.toFixed(2)} €<div style="color:#64748b;font-size:10px">Azi: ${r.lastPriceUsd.toFixed(2)} $ / ${r.lastPriceEur.toFixed(2)} €</div></td>`;
      case "combHit":
        return `<td>${r.combHit}/${r.combTotal}</td>`;
      case "avgDrop":
        return `<td style="color:#dc2626">-${r.avgDrop.toFixed(1)}%</td>`;
      case "maxDrop":
        return `<td style="color:#b91c1c;font-weight:700">${r.maxDrop.toFixed(1)}%</td>`;
      case "comment":
        if(isFavRow){
          return `<td><input type="text" value="${cmtVal.replace(/"/g, "&quot;")}" placeholder="Comentariu pattern..." oninput="updateFavoriteComment('${favKey}', this.value)" style="width:145px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:11px"></td>`;
        }
        return `<td><input type="text" value="${cmtVal.replace(/"/g, "&quot;")}" placeholder="Notă..." oninput="saveScreenerNoteForSym('${r.sym}', this.value)" style="width:130px;padding:3px 6px;border:1px solid #e2e8f0;border-radius:4px;font-size:11px"></td>`;
      default:
        return `<td>—</td>`;
    }
  }).join("");
}

function buildDraggableHeaderRowHtml(cols, sortable){
  return `<tr>${cols.map(c => {
    const arrow = (sortable && c.sortKey && st.scrSortCol === c.sortKey) ? (st.scrSortAsc ? " ▲" : " ▼") : "";
    const clickAttr = (sortable && c.sortKey) ? `onclick="sortScreenerBy('${c.sortKey}')"` : "";
    return `<th ${clickAttr}
      draggable="true"
      ondragstart="onScrColDragStart(event,'${c.id}')"
      ondragover="onScrColDragOver(event)"
      ondragleave="onScrColDragLeave(event)"
      ondragend="onScrColDragEnd(event)"
      ondrop="onScrColDrop(event,'${c.id}')"
      title="Trage pentru a muta coloana"
      style="cursor:grab;white-space:nowrap;user-select:none">${c.label}${arrow}</th>`;
  }).join("")}</tr>`;
}

function renderScreenerFavorites(){
  const favTHead = document.getElementById("scrFavTHead");
  const favTBody = document.getElementById("scrFavTBody");
  const favLbl   = document.getElementById("scrFavCountLbl");
  const favs = (typeof getScreenerFavorites === "function") ? getScreenerFavorites() : [];

  if(favLbl) favLbl.textContent = `⭐ Lista Favorite (${favs.length})`;
  const cols = getActiveScreenerCols();

  if(favTHead){
    favTHead.innerHTML = buildDraggableHeaderRowHtml(cols, false);
  }
  if(favTBody){
    if(favs.length === 0){
      favTBody.innerHTML = `<tr><td colspan="${cols.length}" style="text-align:center;padding:12px;color:#94a3b8;font-size:12px">Niciun pattern salvat la favorite încă. Apasă ☆ pe orice rând din tabel.</td></tr>`;
    } else {
      favTBody.innerHTML = favs.map(f => {
        const norm = normalizeScreenerRow(f);
        return `<tr>${buildScreenerRowCellsHtml(norm, cols, true)}</tr>`;
      }).join("");
    }
  }
}

function renderScreenerTable(){
  const thead = document.getElementById("scrTHead");
  const tbody = document.getElementById("scrTBody");
  const countLbl = document.getElementById("scrCountLbl");
  const pageLbl = document.getElementById("scrPageLbl");

  const cols = getActiveScreenerCols();
  const rows = getFilteredScreenerRows();
  const totalScanned = st.scrScannedCount || (Array.isArray(st.scrResults) ? st.scrResults.length : 0);

  const pageSize = parseInt(document.getElementById("scrPageSize")?.value || "100", 10) || 100;
  const maxPage = Math.max(1, Math.ceil(rows.length / pageSize));
  if((st.scrPage || 1) > maxPage) st.scrPage = 1;
  const page = st.scrPage || 1;
  const startIdx = (page - 1) * pageSize;
  const slice = rows.slice(startIdx, startIdx + pageSize);

  if(countLbl){
    countLbl.textContent = `${rows.length} pattern-uri afișate din ${totalScanned} scanate` + (rows.length === 0 && totalScanned > 0 ? " (relaxează filtrele)" : "");
  }
  if(pageLbl){
    pageLbl.textContent = `Page ${page} of ${maxPage}`;
  }

  if(thead){
    thead.innerHTML = buildDraggableHeaderRowHtml(cols, true);
  }

  if(tbody){
    if(slice.length === 0){
      tbody.innerHTML = `<tr><td colspan="${cols.length}" style="text-align:center;padding:22px;color:#64748b;font-size:13px">Nicio oportunitate găsită cu filtrele curente. Încearcă să mărești <b>Max Ratări</b>, să alegi <b>U.S. election cycle: All years</b> sau să scazi <b>Min. Comb. Target (%)</b>.</td></tr>`;
    } else {
      tbody.innerHTML = slice.map(r => `<tr>${buildScreenerRowCellsHtml(r, cols, false)}</tr>`).join("");
    }
  }

  renderScreenerFavorites();
}

function expScreenerCSV(){
  if(typeof exportScreenerCSV === "function") exportScreenerCSV();
}
