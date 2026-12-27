const SCR_COLS_LS_KEY = "seasonax_scr_col_order_v1";

function getCombHitCountsForRow(r){
  const tot = r.qHitTotal > 0 ? r.qHitTotal : Math.max(1, (r.cnt || 1) - 1);
  const hits = r.combHits !== undefined ? r.combHits : (r.qHitHits || 0);
  return { hits, tot, misses: Math.max(0, tot - hits) };
}

const SCR_COL_DEFS = [
  {
    id: "rank", label: "Rank / Buy", sortKey: null, align: "center", thCls: "",
    renderCell: (r, idx) => {
      const safeName = (r.name || r.sym).replace(/'/g, "\\'");
      return `<td style="text-align:center;white-space:nowrap" onclick="event.stopPropagation()">` +
        `<span style="color:#94a3b8;font-weight:700;margin-right:5px">${idx + 1}</span>` +
        `<button class="btn teal-solid" style="padding:1px 6px;font-size:10.5px" onclick="quickAddToPortfolioFromScreener('${r.sym}','${safeName}','${r.dir}',${r.sDoy},${r.eDoy},${r.lastPriceEur||0},${r.targetPriceEur||0},${r.avgTarget||0},${r.qHitRate||0})" title="Cumpără 5% din buget în Portfolio">+ Buy</button>` +
      `</td>`;
    },
    csvVal: (r, idx) => idx + 1
  },
  {
    id: "sym", label: "Symbol", sortKey: "sym", align: "left", thCls: "",
    renderCell: (r) => `<td style="text-align:left"><a href="?sym=${encodeURIComponent(r.sym)}&s=${r.sDoy}&e=${r.eDoy}&dir=${r.dir}&yrs=${r.yrsCount}&cyc=${r.cycle}&yoff=${r.yrOffset || 0}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" style="color:#009bb0;font-weight:700;text-decoration:none" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">${r.sym}</a></td>`,
    csvVal: (r) => r.sym
  },
  {
    id: "name", label: "Instrument", sortKey: "name", align: "left", thCls: "",
    renderCell: (r) => `<td style="text-align:left;max-width:170px;overflow:hidden;text-overflow:ellipsis" title="${(r.name || "").replace(/"/g, "&quot;")}">${r.name}</td>`,
    csvVal: (r) => `"${(r.name || "").replace(/"/g, '""')}"`
  },
  {
    id: "marketCapB", label: "Market Cap", sortKey: "marketCapB", align: "right", thCls: "",
    renderCell: (r) => {
      const mcTxt = r.marketCapB > 0
        ? (r.marketCapB >= 1000 ? (r.marketCapB / 1000).toFixed(2) + " T$" : Math.round(r.marketCapB) + " B$")
        : "—";
      return `<td style="color:#475569;font-weight:600">${mcTxt}</td>`;
    },
    csvVal: (r) => r.marketCapB || 0
  },
  {
    id: "avgRet", label: "Average return", sortKey: "avgRet", align: "right", thCls: "th-sx",
    renderCell: (r) => `<td class="td-sx ${r.avgRet >= 0 ? "pos" : "neg"}"><b>${fmtPct(r.avgRet)}</b></td>`,
    csvVal: (r) => r.avgRet.toFixed(2)
  },
  {
    id: "quantRet", label: "[4Y] Alpha Target", sortKey: "quantRet", align: "right", thCls: "th-al",
    renderCell: (r) => `<td class="td-al ${r.quantRet >= 0 ? "pos" : "neg"}" style="color:${r.quantRet >= 0 ? "#4f46e5" : "#e0483e"}"><b>${fmtPct(r.quantRet)}</b></td>`,
    csvVal: (r) => r.quantRet.toFixed(2)
  },
  {
    id: "avgTarget", label: "Comb. Target (Next)", sortKey: "avgTarget", align: "right", thCls: "th-cb",
    renderCell: (r) => `<td class="td-cb" style="color:${r.avgTarget >= 0 ? "#0f766e" : "#e0483e"}"><b>${fmtPct(r.avgTarget)}</b></td>`,
    csvVal: (r) => r.avgTarget.toFixed(2)
  },
  {
    id: "combHit", label: "Comb. Hit (All Yrs)", sortKey: "combHit", align: "right", thCls: "th-cb",
    renderCell: (r) => {
      const { hits, tot, misses } = getCombHitCountsForRow(r);
      const hitBg = misses === 0 ? "#dcfce7" : (misses === 1 ? "#fef3c7" : "#fee2e2");
      const hitCol = misses === 0 ? "#166534" : (misses === 1 ? "#92400e" : "#991b1b");
      return `<td class="td-cb"><span style="background:${hitBg};color:${hitCol};padding:1px 6px;border-radius:3px;font-weight:800">${hits}/${tot}</span></td>`;
    },
    csvVal: (r) => {
      const { hits, tot } = getCombHitCountsForRow(r);
      return `${hits}/${tot}`;
    }
  },
  {
    id: "worstDropPct", label: "Max Drop", sortKey: "worstDropPct", align: "right", thCls: "",
    renderCell: (r) => {
      const wd = Number(r.worstDropPct) || 0;
      const avgD = Number(r.avgDropPct) || 0;
      const bg = wd <= 5 ? "#dcfce7" : (wd <= 10 ? "#fef3c7" : "#fee2e2");
      const col = wd <= 5 ? "#166534" : (wd <= 10 ? "#92400e" : "#991b1b");
      return `<td title="Cel mai slab drawdown intra-fereastră: -${wd.toFixed(2)}% • Medie Max Drop: -${avgD.toFixed(2)}%"><span style="background:${bg};color:${col};padding:1px 6px;border-radius:3px;font-weight:700">-${wd.toFixed(1)}%</span></td>`;
    },
    csvVal: (r) => "-" + (Number(r.worstDropPct) || 0).toFixed(2)
  },
  {
    id: "targetDivPct", label: "Target Div %", sortKey: "targetDivPct", align: "right", thCls: "th-al",
    renderCell: (r) => {
      const divPct = Math.abs(r.quantRet - r.avgRet);
      const divBg = divPct <= 5 ? "#dcfce7" : (divPct <= 12 ? "#fef3c7" : "#fee2e2");
      const divCol = divPct <= 5 ? "#166534" : (divPct <= 12 ? "#92400e" : "#991b1b");
      return `<td class="td-al"><span style="background:${divBg};color:${divCol};padding:1px 6px;border-radius:3px;font-weight:700">${divPct.toFixed(0)}%</span></td>`;
    },
    csvVal: (r) => Math.abs(r.quantRet - r.avgRet).toFixed(1)
  },
  {
    id: "rOdds", label: "[4Y] Real Odds", sortKey: "rOdds", align: "right", thCls: "th-al",
    renderCell: (r) => {
      const oddsBg = r.rOdds >= 75 ? "#dcfce7" : (r.rOdds >= 60 ? "#eef2ff" : "#f1f5f9");
      const oddsCol = r.rOdds >= 75 ? "#166534" : (r.rOdds >= 60 ? "#3730a3" : "#475569");
      return `<td class="td-al"><span style="background:${oddsBg};color:${oddsCol};padding:1px 6px;border-radius:3px;font-weight:700">${Math.round(r.rOdds)}%</span></td>`;
    },
    csvVal: (r) => Math.round(r.rOdds)
  },
  {
    id: "volFactor", label: "[4Y] Vol. Factor", sortKey: "volFactor", align: "right", thCls: "th-al",
    renderCell: (r) => `<td class="td-al" style="color:#4f46e5;font-weight:600">${r.volFactor.toFixed(2)}x</td>`,
    csvVal: (r) => r.volFactor.toFixed(2)
  },
  {
    id: "months", label: "Months", sortKey: "months", align: "right", thCls: "",
    renderCell: (r) => `<td>${r.months.toFixed(1)} mo</td>`,
    csvVal: (r) => r.months.toFixed(1)
  },
  {
    id: "cyCnt", label: "Cycles", sortKey: "cyCnt", align: "right", thCls: "",
    renderCell: (r) => `<td>${r.cyCnt} cyc</td>`,
    csvVal: (r) => r.cyCnt
  },
  {
    id: "targetPriceUsd", label: "Target Price ($ / €)", sortKey: "targetPriceUsd", align: "right", thCls: "th-al",
    renderCell: (r) => {
      const fmtP = v => v > 0 ? (v < 10 ? v.toFixed(4) : v.toFixed(2)) : "—";
      const tpTxt = r.targetPriceUsd > 0 ? `${fmtP(r.targetPriceUsd)} $ / ${fmtP(r.targetPriceEur)} €` : "—";
      const curTip = r.lastPriceUsd > 0 ? `Preț curent: ${fmtP(r.lastPriceUsd)} $ / ${fmtP(r.lastPriceEur)} €` : "";
      return `<td class="td-al" style="color:#0f172a;font-weight:700" title="${curTip}">${tpTxt}</td>`;
    },
    csvVal: (r) => r.targetPriceUsd > 0 ? `${r.targetPriceUsd.toFixed(2)} / ${r.targetPriceEur.toFixed(2)}` : ""
  },
  {
    id: "annRet", label: "Annualized return", sortKey: "annRet", align: "right", thCls: "",
    renderCell: (r) => `<td class="${r.annRet >= 0 ? "pos" : "neg"}">${fmtPct(r.annRet)}</td>`,
    csvVal: (r) => r.annRet.toFixed(2)
  },
  {
    id: "winPct", label: "Win %", sortKey: "winPct", align: "right", thCls: "",
    renderCell: (r) => `<td><b>${r.winPct.toFixed(2)}%</b></td>`,
    csvVal: (r) => r.winPct.toFixed(2)
  },
  {
    id: "wins", label: "Wins", sortKey: "wins", align: "right", thCls: "",
    renderCell: (r) => `<td>${r.wins} / ${r.cnt}</td>`,
    csvVal: (r) => `${r.wins}/${r.cnt}`
  },
  {
    id: "sDoy", label: "Start date", sortKey: "sDoy", align: "right", thCls: "",
    renderCell: (r) => `<td>${r.sStr}</td>`,
    csvVal: (r) => r.sStr
  },
  {
    id: "eDoy", label: "End date", sortKey: "eDoy", align: "right", thCls: "",
    renderCell: (r) => `<td>${r.eStr}</td>`,
    csvVal: (r) => r.eStr
  },
  {
    id: "days", label: "Days", sortKey: "days", align: "right", thCls: "",
    renderCell: (r) => `<td>${r.days}d</td>`,
    csvVal: (r) => r.days
  },
  {
    id: "wTrendScore", label: "Wachstum Trend", sortKey: "wTrendScore", align: "right", thCls: "th-al",
    renderCell: (r) => {
      const m = r.wTrendMeta;
      if(!m || r.wTrendScore < 0) return `<td class="td-al">—</td>`;
      const sc = r.wTrendScore;
      const bg = sc >= 4 ? "#dcfce7" : (sc === 3 ? "#fef3c7" : "#fee2e2");
      const col = sc >= 4 ? "#166534" : (sc === 3 ? "#92400e" : "#991b1b");
      const tfSym = encodeURIComponent(r.sym.split(".")[0]);
      const tfUrl = `https://traderfox.com{tfSym}`;
      const tip = `Wachstums-Check Trend: ${sc}/5&#10;` +
        `• Perf. 3M: ${fmtPct(m.perf3m)}&#10;` +
        `• Perf. 12M: ${fmtPct(m.perf12m)}&#10;` +
        `• Dist. 52W High: ${m.distHigh52w.toFixed(1)}%&#10;` +
        `• Dist. GD200: ${fmtPct(m.distGd200)}&#10;` +
        `• Stabilitate 1Y: ${m.stab1y.toFixed(0)}%&#10;` +
        `(Click pentru pagina Wachstums-Check pe TraderFox)`;
      return `<td class="td-al" title="${tip}" onclick="event.stopPropagation()">` +
        `<a href="${tfUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">` +
          `<span style="background:${bg};color:${col};padding:1px 6px;border-radius:3px;font-weight:800">${sc}/5</span>` +
        `</a></td>`;
    },
    csvVal: (r) => r.wTrendScore >= 0 ? `${r.wTrendScore}/5` : ""
  }
];

function getOrderedScreenerCols(){
  const defaultIds = SCR_COL_DEFS.map(c => c.id);
  let savedIds = null;
  try{
    savedIds = JSON.parse(localStorage.getItem(SCR_COLS_LS_KEY) || "null");
  }catch(e){}

  if(!Array.isArray(savedIds) || !savedIds.length) return [...SCR_COL_DEFS];

  const byId = {};
  SCR_COL_DEFS.forEach(c => { byId[c.id] = c; });

  const ordered = [];
  const seen = new Set();
  savedIds.forEach(id => {
    if(byId[id] && !seen.has(id)){
      ordered.push(byId[id]);
      seen.add(id);
    }
  });
  defaultIds.forEach(id => {
    if(!seen.has(id)){
      ordered.push(byId[id]);
      seen.add(id);
    }
  });
  return ordered;
}

function saveScreenerColOrder(ids){
  try{
    localStorage.setItem(SCR_COLS_LS_KEY, JSON.stringify(ids));
  }catch(e){}
}

function resetScreenerColumns(){
  try{
    localStorage.removeItem(SCR_COLS_LS_KEY);
  }catch(e){}
  renderScreenerTable();
}

let draggedScrColId = null;

function onScrColDragStart(e, colId){
  draggedScrColId = colId;
  if(e.dataTransfer){
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", colId);
  }
  if(e.currentTarget) e.currentTarget.style.opacity = "0.45";
}

function onScrColDragEnd(e){
  if(e.currentTarget) e.currentTarget.style.opacity = "1";
  document.querySelectorAll("#scrTHead th").forEach(th => {
    th.style.boxShadow = "";
  });
}

function onScrColDragOver(e){
  e.preventDefault();
  if(e.dataTransfer) e.dataTransfer.dropEffect = "move";
  const th = e.currentTarget;
  if(!th) return;
  const rect = th.getBoundingClientRect();
  const isRightHalf = (e.clientX - rect.left) > (rect.width / 2);
  document.querySelectorAll("#scrTHead th").forEach(el => { el.style.boxShadow = ""; });
  th.style.boxShadow = isRightHalf
    ? "inset -3px 0 0 #009bb0"
    : "inset 3px 0 0 #009bb0";
}

function onScrColDrop(e, targetColId){
  e.preventDefault();
  const srcId = draggedScrColId || (e.dataTransfer ? e.dataTransfer.getData("text/plain") : null);
  draggedScrColId = null;
  document.querySelectorAll("#scrTHead th").forEach(el => { el.style.boxShadow = ""; });
  if(!srcId || srcId === targetColId) return;

  const cols = getOrderedScreenerCols().map(c => c.id);
  const fromIdx = cols.indexOf(srcId);
  const toIdx = cols.indexOf(targetColId);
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

function renderScreenerHeader(cols){
  const thead = document.getElementById("scrTHead");
  if(!thead) return;

  const ths = cols.map(c => {
    const isSorted = c.sortKey && st.scrSortCol === c.sortKey;
    const arrow = isSorted ? (st.scrSortAsc ? " ▲" : " ▼") : "";
    const clickAttr = c.sortKey ? ` onclick="sortScreener('${c.sortKey}')"` : "";
    return `<th class="${c.thCls}" draggable="true" ` +
      `ondragstart="onScrColDragStart(event,'${c.id}')" ` +
      `ondragend="onScrColDragEnd(event)" ` +
      `ondragover="onScrColDragOver(event)" ` +
      `ondrop="onScrColDrop(event,'${c.id}')" ` +
      `${clickAttr} ` +
      `title="Click pentru sortare • Trage cu mouse-ul pentru a muta coloana" ` +
      `style="text-align:${c.align};cursor:grab;user-select:none">${c.label}${arrow}</th>`;
  }).join("");

  thead.innerHTML = `<tr>${ths}</tr>`;
}

function sortScreener(col){
  if(st.scrSortCol===col) st.scrSortAsc=!st.scrSortAsc;
  else { st.scrSortCol=col; st.scrSortAsc=(col === "worstDropPct"); }
  renderScreenerTable();
}

function changeScrPage(delta){
  st.scrPage=Math.max(1,st.scrPage+delta);
  renderScreenerTable();
}

function getFilteredScreenerRows(){
  const winF = parseFloat(document.getElementById("scrWinFilter")?.value || "0");
  const oddsF = parseFloat(document.getElementById("scrOddsFilter")?.value || "0");
  const minTgt = parseFloat(document.getElementById("scrMinTargetAvg")?.value ?? "-999");
  const maxDropLim = parseFloat(document.getElementById("scrMaxDropLimit")?.value || "");
  const maxDiv = parseFloat(document.getElementById("scrMaxDivPct")?.value || "999");
  const maxCombMisses = parseInt(document.getElementById("scrCombHitStrict")?.value ?? "0", 10);
  const minCyc = parseInt(document.getElementById("scrMinCycles")?.value || "1", 10);
  const minMc = parseFloat(document.getElementById("scrMinMarketCap")?.value || "0");

  let rows = st.scrResults.filter(r => {
    if(r.winPct < winF) return false;
    if(r.rOdds < oddsF) return false;
    if(!isNaN(minTgt) && r.avgTarget < minTgt) return false;
    if(!isNaN(maxDropLim) && maxDropLim >= 0 && (Number(r.worstDropPct) || 0) > maxDropLim) return false;
    if(!isNaN(maxCombMisses) && maxCombMisses < 999){
      const { misses, tot } = getCombHitCountsForRow(r);
      if(tot < 1 || misses > maxCombMisses) return false;
    }
    if((r.cyCnt || 0) < minCyc) return false;
    if(minMc > 0 && (r.marketCapB || 0) > 0 && r.marketCapB < minMc) return false;
    const divPct = Math.abs(r.quantRet - r.avgRet);
    if(divPct > maxDiv) return false;
    return true;
  });

  const col = st.scrSortCol, asc = st.scrSortAsc ? 1 : -1;
  rows.sort((a,b)=>{
    if(col === "targetDivPct"){
      return (Math.abs(a.quantRet - a.avgRet) - Math.abs(b.quantRet - b.avgRet)) * asc;
    }
    if(col === "combHit"){
      const ha = getCombHitCountsForRow(a);
      const hb = getCombHitCountsForRow(b);
      const ra = ha.hits / Math.max(1, ha.tot);
      const rb = hb.hits / Math.max(1, hb.tot);
      if(Math.abs(ra - rb) > 0.0001) return (ra - rb) * asc;
      return (ha.tot - hb.tot) * asc;
    }
    if(typeof a[col]==="string") return a[col].localeCompare(b[col])*asc;
    return ((a[col] || 0) - (b[col] || 0))*asc;
  });

  const maxRes = parseInt(document.getElementById("scrMaxResults")?.value || "100", 10);
  if(maxRes > 0 && rows.length > maxRes){
    rows = rows.slice(0, maxRes);
  }
  return rows;
}

function renderScreenerTable(){
  const tbody = document.getElementById("scrTBody");
  if(!tbody) return;
  const cols = getOrderedScreenerCols();
  renderScreenerHeader(cols);

  const rows = getFilteredScreenerRows();
  const pSize = parseInt(document.getElementById("scrPageSize")?.value || "100", 10);
  const maxPg = Math.max(1, Math.ceil(rows.length / pSize));
  if(st.scrPage > maxPg) st.scrPage = maxPg;
  const slice = rows.slice((st.scrPage - 1) * pSize, st.scrPage * pSize);

  const maxRes = parseInt(document.getElementById("scrMaxResults")?.value || "100", 10);
  const topLabel = maxRes < 9999 ? `Top ${rows.length}` : `${rows.length}`;
  document.getElementById("scrCountLbl").textContent = `Showing ${topLabel} patterns (din ${st.scrResults.length} simboluri scanate)`;
  document.getElementById("scrPageLbl").textContent = `Page ${st.scrPage} of ${maxPg}`;

  tbody.innerHTML = slice.map((r, i) => {
    const globalIdx = (st.scrPage - 1) * pSize + i;
    const chartUrl = `?sym=${encodeURIComponent(r.sym)}&s=${r.sDoy}&e=${r.eDoy}&dir=${r.dir}&yrs=${r.yrsCount}&cyc=${r.cycle}&yoff=${r.yrOffset || 0}`;
    const cellsHtml = cols.map(c => c.renderCell(r, globalIdx)).join("");
    return `<tr class="scr-row" onclick="window.open('${chartUrl}', '_blank', 'noopener,noreferrer')" title="Click pentru a deschide graficul în tab nou">${cellsHtml}</tr>`;
  }).join("");
}

function expScreenerCSV(){
  const cols = getOrderedScreenerCols();
  const rows = getFilteredScreenerRows();
  const header = cols.map(c => c.label).join(",");
  const csv = header + "\n" +
    rows.map((r, i) => cols.map(c => c.csvVal(r, i)).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], {type: "text/csv"}));
  a.download = "seasonax_4y_screener.csv";
  a.click();
}
