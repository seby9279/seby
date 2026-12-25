if(typeof st !== "undefined"){
  st.scrSortCol = "months";
  st.scrSortAsc = true;
}

function getInvestEurAmount(){
  const raw = document.getElementById("scrInvestEur")?.value;
  const val = raw !== undefined && raw !== "" ? parseFloat(raw) : 1000;
  return isNaN(val) || val <= 0 ? 1000 : val;
}

function fmtEurProfit(pct, invEur){
  const eur = invEur * (pct / 100);
  return (eur >= 0 ? "+" : "") + eur.toFixed(2) + " €";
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

function getFilteredScreenerRows(){
  const minWin = parseFloat(document.getElementById("scrWinFilter")?.value || "0");
  const minOdds = parseFloat(document.getElementById("scrOddsFilter")?.value || "0");
  const minCyc = parseInt(document.getElementById("scrMinCycles")?.value || "3", 10);
  const rawMinT = document.getElementById("scrMinTargetAvg")?.value;
  const minTargetAvg = (rawMinT !== undefined && rawMinT !== "") ? parseFloat(rawMinT) : -9999;

  const col = st.scrSortCol || "months";
  const mult = st.scrSortAsc ? 1 : -1;

  return st.scrResults
    .filter(r => {
      const cycVal = r.cyCnt !== undefined ? r.cyCnt : r.cnt;
      const avgTVal = r.avgTarget !== undefined ? r.avgTarget : ((r.avgRet + (r.quantRet || 0)) / 2);
      return r.winPct >= minWin && (r.rOdds || 0) >= minOdds && cycVal >= minCyc && avgTVal >= minTargetAvg;
    })
    .sort((a,b) => {
      const sortKey = col === "avgTargetEur" ? "avgTarget" : col;
      const va = a[sortKey] !== undefined ? a[sortKey] : 0;
      const vb = b[sortKey] !== undefined ? b[sortKey] : 0;
      if(typeof va === "string") return va.localeCompare(vb) * mult;
      const diff = (va - vb) * mult;
      if(diff !== 0) return diff;
      const tA = a.avgTarget !== undefined ? a.avgTarget : 0;
      const tB = b.avgTarget !== undefined ? b.avgTarget : 0;
      return tB - tA;
    });
}

function changeScrPage(delta){
  const rows = getFilteredScreenerRows();
  const pgSize = parseInt(document.getElementById("scrPageSize").value, 10);
  const maxP = Math.max(1, Math.ceil(rows.length / pgSize));
  st.scrPage = Math.max(1, Math.min(maxP, st.scrPage + delta));
  renderScreenerTable();
}

function openScreenerPattern(sym, sDoy, eDoy, dir, yrsCount, cycle){
  const exactYrs = yrsCount !== undefined ? yrsCount : parseInt(document.getElementById("scrYears")?.value || "35", 10);
  const exactCycle = cycle !== undefined ? cycle : (document.getElementById("scrCycle")?.value || "all");
  const invEur = getInvestEurAmount();
  const params = new URLSearchParams({
    sym: sym,
    s: sDoy,
    e: eDoy,
    dir: dir,
    yrs: exactYrs,
    cyc: exactCycle,
    inv: invEur
  });
  const url = window.location.pathname + "?" + params.toString();
  window.open(url, "_blank");
}

function renderScreenerTable(){
  const rows = getFilteredScreenerRows();
  const invEur = getInvestEurAmount();
  const pgSize = parseInt(document.getElementById("scrPageSize").value, 10);
  const maxP = Math.max(1, Math.ceil(rows.length / pgSize));
  if(st.scrPage > maxP) st.scrPage = maxP;

  document.getElementById("scrCountLbl").textContent = "Found " + rows.length + " patterns";
  document.getElementById("scrPageInfo").textContent = "Page " + st.scrPage + " of " + maxP;

  const arrow = col => st.scrSortCol === col ? (st.scrSortAsc ? " ▲" : " ▼") : "";
  const thead = document.querySelector("#screenerView thead tr");
  if(thead){
    thead.innerHTML = `
      <th>Rank</th>
      <th style="cursor:pointer" onclick="toggleScrSort('sym')">Symbol${arrow('sym')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('name')">Instrument${arrow('name')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('avgRet')">Average return${arrow('avgRet')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('quantRet')">[4Y] Alpha Target${arrow('quantRet')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('avgTarget')">Target Avg${arrow('avgTarget')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('rOdds')">[4Y] Real Odds${arrow('rOdds')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('volFactor')">[4Y] Vol. Factor${arrow('volFactor')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('months')">Months${arrow('months')}</th>
      <th style="cursor:pointer" onclick="toggleScrSort('cyCnt')">Cycles${arrow('cyCnt')}</th>
      <th class="th-al" style="cursor:pointer" onclick="toggleScrSort('avgTargetEur')">Target Avg (€)${arrow('avgTargetEur')}</th>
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
  document.getElementById("scrTBody").innerHTML = slice.map((r, idx) => {
    const cls = r.avgRet >= 0 ? "pos" : "neg";
    const aCls = r.annRet >= 0 ? "pos" : "neg";
    const qCls = (r.quantRet || 0) >= 0 ? "pos" : "neg";
    const avgTVal = r.avgTarget !== undefined ? r.avgTarget : ((r.avgRet + (r.quantRet || 0)) / 2);
    const tCls = avgTVal >= 0 ? "pos" : "neg";
    const eurStr = fmtEurProfit(avgTVal, invEur);
    const odds = Math.round(r.rOdds || 0);
    const oddsCol = odds >= 75 ? "#166534" : (odds >= 60 ? "#3730a3" : "#64748b");
    const oddsBg = odds >= 75 ? "#dcfce7" : (odds >= 60 ? "#eef2ff" : "#f1f5f9");
    const cyCnt = r.cyCnt !== undefined ? r.cyCnt : r.cnt;
    const monthsVal = r.months !== undefined ? r.months : (r.days / 30.4375);
    return `<tr class="scr-row" onclick="openScreenerPattern('${r.sym}',${r.sDoy},${r.eDoy},'${r.dir}',${r.yrsCount},'${r.cycle}')">
      <td>${startIdx + idx + 1}</td>
      <td><b>${r.sym}</b></td>
      <td>${r.name}</td>
      <td class="${cls}">${fmtPct(r.avgRet)}</td>
      <td class="td-al ${qCls}">${fmtPct(r.quantRet || 0)}</td>
      <td class="td-al ${tCls}" style="font-weight:800"><b>${fmtPct(avgTVal)}</b></td>
      <td class="td-al"><span style="background:${oddsBg};color:${oddsCol};padding:2px 7px;border-radius:10px;font-weight:700;font-size:11px">${odds}%</span></td>
      <td class="td-al" style="color:#4f46e5;font-weight:600">${(r.volFactor || 1).toFixed(2)}x</td>
      <td style="font-weight:600;color:#0f172a">${monthsVal.toFixed(1)} mo</td>
      <td style="font-weight:600;color:#334155">${cyCnt} cyc</td>
      <td class="td-al ${tCls}" style="font-weight:800"><b>${eurStr}</b></td>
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
  const invEur = getInvestEurAmount();
  let csv = `Rank,Symbol,Instrument,Average Return %,4Y Alpha Target %,Target Avg %,4Y Real Odds %,4Y Vol Factor,Months,Cycles,Target Avg EUR (${invEur} EUR),Annualized Return %,Win %,Wins,Start Date,End Date,Days\n` +
    rows.map((r,i)=>{
      const cyCnt = r.cyCnt !== undefined ? r.cyCnt : r.cnt;
      const monthsVal = r.months !== undefined ? r.months : (r.days / 30.4375);
      const avgTVal = r.avgTarget !== undefined ? r.avgTarget : ((r.avgRet + (r.quantRet || 0)) / 2);
      const eurVal = (invEur * (avgTVal / 100)).toFixed(2);
      return `${i+1},${r.sym},"${r.name}",${r.avgRet.toFixed(2)},${(r.quantRet||0).toFixed(2)},${avgTVal.toFixed(2)},${Math.round(r.rOdds||0)},${(r.volFactor||1).toFixed(2)},${monthsVal.toFixed(1)},${cyCnt},${eurVal},${r.annRet.toFixed(2)},${r.winPct.toFixed(2)},${r.wins}/${r.cnt},${r.sStr},${r.eStr},${r.days}`;
    }).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], {type:"text/csv"}));
  a.download = "seasonax_4y_screener.csv";
  a.click();
}
