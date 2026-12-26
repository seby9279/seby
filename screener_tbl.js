if(typeof st !== "undefined"){
  st.scrSortCol = "qHitRate";
  st.scrSortAsc = false;
}

function toggleScrSort(col){
  if(st.scrSortCol === col) st.scrSortAsc = !st.scrSortAsc;
  else {
    st.scrSortCol = col;
    st.scrSortAsc = (col === "months" || col === "days");
  }
  st.scrPage = 1;
  renderScreenerTable();
}

function sortScr(col){
  toggleScrSort(col);
}

function formatMarketCapB(mcB){
  if(!mcB || mcB <= 0) return "—";
  if(mcB >= 1000) return (mcB / 1000).toFixed(2) + " T$";
  if(mcB >= 10) return Math.round(mcB) + " B$";
  return mcB.toFixed(1) + " B$";
}

function calcTargetDivergencePct(r){
  const avgR = Number(r.avgRet) || 0;
  const alphaR = Number(r.quantRet) || 0;
  const denom = Math.max(Math.abs(avgR), Math.abs(alphaR), 0.1);
  return (Math.abs(alphaR - avgR) / denom) * 100;
}

function getFilteredScreenerRows(){
  const minWin = parseFloat(document.getElementById("scrWinFilter")?.value || "0");
  const minHit = parseFloat((document.getElementById("scrMin4yHit") || document.getElementById("scrHitFilter"))?.value || "80");
  const minOdds = parseFloat(document.getElementById("scrOddsFilter")?.value || "0");
  const minCyc = parseInt(document.getElementById("scrMinCycles")?.value || "5", 10);
  const minMc = parseFloat(document.getElementById("scrMinMarketCap")?.value || "100");
  const maxDiv = parseFloat((document.getElementById("scrMaxDivPct") || document.getElementById("scrMaxDivFilter"))?.value || "25");
  const rawMinT = document.getElementById("scrMinTargetAvg")?.value;
  const minTargetAvg = (rawMinT !== undefined && rawMinT !== "") ? parseFloat(rawMinT) : -9999;
  const maxResults = parseInt((document.getElementById("scrMaxResults") || document.getElementById("scrMaxCompanies"))?.value || "100", 10);

  const col = st.scrSortCol || "qHitRate";
  const mult = st.scrSortAsc ? 1 : -1;

  const sorted = (st.scrResults || [])
    .map(r => {
      if(r.targetDivPct === undefined) r.targetDivPct = calcTargetDivergencePct(r);
      return r;
    })
    .filter(r => {
      const cycVal = r.cyCnt !== undefined ? r.cyCnt : r.cnt;
      const avgTVal = r.avgTarget !== undefined ? r.avgTarget : ((r.avgRet + (r.quantRet || 0)) / 2);
      const mcVal = r.marketCapB || 0;
      const passesMc = (minMc <= 0) || (mcVal >= minMc) || (mcVal === 0 && minMc <= 10);
      const passesDiv = (r.targetDivPct || 0) <= maxDiv;
      const passesHit = (r.qHitRate || 0) >= minHit;
      return passesMc && passesDiv && passesHit && r.winPct >= minWin && (r.rOdds || 0) >= minOdds && cycVal >= minCyc && avgTVal >= minTargetAvg;
    })
    .sort((a,b) => {
      const va = a[col] !== undefined ? a[col] : 0;
      const vb = b[col] !== undefined ? b[col] : 0;
      if(typeof va === "string") return va.localeCompare(vb) * mult;
      const diff = (va - vb) * mult;
      if(diff !== 0) return diff;
      const tA = a.avgTarget !== undefined ? a.avgTarget : 0;
      const tB = b.avgTarget !== undefined ? b.avgTarget : 0;
      return tB - tA;
    });

  return maxResults > 0 ? sorted.slice(0, maxResults) : sorted;
}

function changeScrPage(delta){
  const rows = getFilteredScreenerRows();
  const pgSize = parseInt((document.getElementById("scrPerPage") || document.getElementById("scrPageSize"))?.value || "100", 10);
  const maxP = Math.max(1, Math.ceil(rows.length / pgSize));
  st.scrPage = Math.max(1, Math.min(maxP, (st.scrPage || 1) + delta));
  renderScreenerTable();
}

function scrPrevPage(){ changeScrPage(-1); }
function scrNextPage(){ changeScrPage(1); }

function openScreenerPattern(sym, sDoy, eDoy, dir, yrsCount, cycle, yrOffset){
  const exactYrs = yrsCount !== undefined ? yrsCount : parseInt(document.getElementById("scrYears")?.value || "30", 10);
  const exactCycle = cycle !== undefined ? cycle : (document.getElementById("scrCycle")?.value || "all");
  const refDate = document.getElementById("scrStartDate")?.value || "";
  const params = new URLSearchParams({
    sym: sym,
    s: sDoy,
    e: eDoy,
    dir: dir,
    yrs: exactYrs,
    cyc: exactCycle,
    yoff: yrOffset || 0,
    ref: refDate
  });
  const url = window.location.pathname + "?" + params.toString();
  window.open(url, "_blank");
}

function renderScreenerTable(){
  const rows = getFilteredScreenerRows();
  const pgSize = parseInt((document.getElementById("scrPerPage") || document.getElementById("scrPageSize"))?.value || "100", 10);
  const maxP = Math.max(1, Math.ceil(rows.length / pgSize));
  if((st.scrPage || 1) > maxP) st.scrPage = maxP;
  if(!st.scrPage || st.scrPage < 1) st.scrPage = 1;

  const totalScanned = (st.scrResults || []).length;
  const countEl = document.getElementById("scrCountLbl");
  if(countEl) countEl.textContent = "Showing Top " + rows.length + " patterns (din " + totalScanned + " simboluri scanate)";
  const pageEl = document.getElementById("scrPageLbl") || document.getElementById("scrPageInfo");
  if(pageEl) pageEl.textContent = "Page " + st.scrPage + " of " + maxP;

  const arrow = col => st.scrSortCol === col ? (st.scrSortAsc ? " ▲" : " ▼") : "";
  const thead = document.querySelector("#screenerView thead tr");
  if(thead){
    thead.innerHTML = `
      <th>Rank</th>
      <th style="cursor:pointer" onclick="toggleScrSort('sym')">Symbol${arrow('sym')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('name')">Instrument${arrow('name')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('marketCapB')">Market Cap${arrow('marketCapB')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('avgRet')">Average return${arrow('avgRet')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('quantRet')">[4Y] Alpha Target${arrow('quantRet')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('targetDivPct')" title="Divergență procentuală relativă între Average Return și [4Y] Alpha Target">Target Div %${arrow('targetDivPct')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('qHitRate')" title="Point-in-Time 4Y Alpha Hit Rate">[4Y] Hit %${arrow('qHitRate')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('avgTarget')">Target Avg${arrow('avgTarget')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('rOdds')">[4Y] Real Odds${arrow('rOdds')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('volFactor')">[4Y] Vol. Factor${arrow('volFactor')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('months')">Months${arrow('months')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('cyCnt')">Cycles${arrow('cyCnt')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('targetPriceUsd')">Target Price ($ / €)${arrow('targetPriceUsd')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('annRet')">Annualized return${arrow('annRet')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('winPct')">Win %${arrow('winPct')}</th>
      <th>Wins</th>
      <th style="cursor:pointer" onclick="toggleScrSort('sDoy')">Start date${arrow('sDoy')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('eDoy')">End date${arrow('eDoy')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('days')">Days${arrow('days')}</th>
    `;
  }

  const startIdx = (st.scrPage - 1) * pgSize;
  const slice = rows.slice(startIdx, startIdx + pgSize);
  const tbody = document.getElementById("scrTBody");
  if(!tbody) return;

  const usdToEur = (typeof getChartUsdToEurRate === "function")
    ? getChartUsdToEurRate()
    : ((typeof getUsdToEurRate === "function") ? getUsdToEurRate() : 0.92);
  const fmtP = v => (typeof fmtPriceVal === "function") ? fmtPriceVal(v) : (Math.abs(v) < 10 ? v.toFixed(4) : v.toFixed(2));

  tbody.innerHTML = slice.map((r, idx) => {
    const cls = r.avgRet >= 0 ? "pos" : "neg";
    const aCls = r.annRet >= 0 ? "pos" : "neg";
    const qCls = (r.quantRet || 0) >= 0 ? "pos" : "neg";
    const avgTVal = r.avgTarget !== undefined ? r.avgTarget : ((r.avgRet + (r.quantRet || 0)) / 2);
    const tCls = avgTVal >= 0 ? "pos" : "neg";

    const tpUsd = (r.targetPriceUsd && r.targetPriceUsd > 0)
      ? r.targetPriceUsd
      : ((r.targetPriceEur && r.targetPriceEur > 0) ? (r.targetPriceEur / usdToEur) : 0);
    const tpEur = (r.targetPriceEur && r.targetPriceEur > 0)
      ? r.targetPriceEur
      : (tpUsd * usdToEur);
    const tpStr = tpUsd > 0 ? (fmtP(tpUsd) + " $ / " + fmtP(tpEur) + " €") : "—";

    const odds = Math.round(r.rOdds || 0);
    const oddsCol = odds >= 75 ? "#166534" : (odds >= 60 ? "#3730a3" : "#64748b");
    const oddsBg = odds >= 75 ? "#dcfce7" : (odds >= 60 ? "#eef2ff" : "#f1f5f9");
    const qHit = Math.round(r.qHitRate || 0);
    const cyCnt = r.cyCnt !== undefined ? r.cyCnt : r.cnt;
    const monthsVal = r.months !== undefined ? r.months : (r.days / 30.4375);
    const mcStr = formatMarketCapB(r.marketCapB);

    const divPct = r.targetDivPct !== undefined ? r.targetDivPct : calcTargetDivergencePct(r);
    const divRounded = Math.round(divPct);
    const divBg = divPct >= 50 ? "#fee2e2" : (divPct >= 25 ? "#fef3c7" : "#dcfce7");
    const divCol = divPct >= 50 ? "#991b1b" : (divPct >= 25 ? "#92400e" : "#166534");

    return `<tr class="scr-row" onclick="openScreenerPattern('${r.sym}',${r.sDoy},${r.eDoy},'${r.dir}',${r.yrsCount},'${r.cycle}',${r.yrOffset||0})">
      <td>${startIdx + idx + 1}</td>
      <td><b>${r.sym}</b></td>
      <td>${r.name}</td>
      <td style="color:#475569;font-weight:600">${mcStr}</td>
      <td class="${cls}">${fmtPct(r.avgRet)}</td>
      <td class="td-al ${qCls}">${fmtPct(r.quantRet || 0)}</td>
      <td class="td-al"><span style="background:${divBg};color:${divCol};padding:2px 7px;border-radius:10px;font-weight:700;font-size:11px">${divRounded}%</span></td>
      <td class="td-al" style="font-weight:700;color:#4f46e5">${qHit}%</td>
      <td class="td-al ${tCls}" style="font-weight:800"><b>${fmtPct(avgTVal)}</b></td>
      <td class="td-al"><span style="background:${oddsBg};color:${oddsCol};padding:2px 7px;border-radius:10px;font-weight:700;font-size:11px">${odds}%</span></td>
      <td class="td-al" style="color:#4f46e5;font-weight:600">${(r.volFactor || 1).toFixed(2)}x</td>
      <td style="font-weight:600;color:#0f172a">${monthsVal.toFixed(1)} mo</td>
      <td style="font-weight:600;color:#334155">${cyCnt} cyc</td>
      <td class="td-al" style="color:#0f766e;font-weight:800"><b>${tpStr}</b></td>
      <td class="${aCls}">${fmtPct(r.annRet)}</td>
      <td><b>${r.winPct.toFixed(2)}%</b></td>
      <td>${r.wins} / ${r.cnt}</td>
      <td>${r.sStr}</td>
      <td>${r.eStr}</td>
      <td>${r.days}d</td>
    </tr>`;
  }).join("");
}

function exportScreenerCSV(){
  const rows = getFilteredScreenerRows();
  let csv = "Rank,Symbol,Instrument,Market Cap (B USD),Average Return %,4Y Alpha Target %,Target Div %,4Y Hit %,Target Avg %,4Y Real Odds %,4Y Vol Factor,Months,Cycles,Target Price USD,Target Price EUR,Annualized Return %,Win %,Wins,Start Date,End Date,Days\n" +
    rows.map((r,i)=>{
      const cyCnt = r.cyCnt !== undefined ? r.cyCnt : r.cnt;
      const monthsVal = r.months !== undefined ? r.months : (r.days / 30.4375);
      const avgTVal = r.avgTarget !== undefined ? r.avgTarget : ((r.avgRet + (r.quantRet || 0)) / 2);
      const tpUsd = (r.targetPriceUsd && r.targetPriceUsd > 0) ? r.targetPriceUsd.toFixed(2) : "";
      const tpEur = (r.targetPriceEur && r.targetPriceEur > 0) ? r.targetPriceEur.toFixed(2) : "";
      const mcVal = (r.marketCapB && r.marketCapB > 0) ? r.marketCapB.toFixed(2) : "";
      const divVal = Math.round(r.targetDivPct !== undefined ? r.targetDivPct : calcTargetDivergencePct(r));
      return `${i+1},${r.sym},"${r.name}",${mcVal},${r.avgRet.toFixed(2)},${(r.quantRet||0).toFixed(2)},${divVal},${Math.round(r.qHitRate||0)},${avgTVal.toFixed(2)},${Math.round(r.rOdds||0)},${(r.volFactor||1).toFixed(2)},${monthsVal.toFixed(1)},${cyCnt},${tpUsd},${tpEur},${r.annRet.toFixed(2)},${r.winPct.toFixed(2)},${r.wins}/${r.cnt},${r.sStr},${r.eStr},${r.days}`;
    }).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], {type:"text/csv"}));
  a.download = "seasonax_4y_screener.csv";
  a.click();
}
