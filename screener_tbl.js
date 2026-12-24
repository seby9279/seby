function renderScreenerTable(){
  const winMin = parseFloat(document.getElementById("scrWinFilter")?.value || "0");
  const oddsMin = parseFloat(document.getElementById("scrOddsFilter")?.value || "0");
  const filtered = st.scrResults.filter(r => r.winRatio >= winMin && (r.rOdds || 0) >= oddsMin);

  const pageSize = parseInt(document.getElementById("scrPageSize")?.value || "500", 10);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if((st.scrPage || 1) > totalPages) st.scrPage = totalPages;
  const startIdx = ((st.scrPage || 1) - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);

  const dbCount = Object.keys(st.cache).length;
  const statusSuffix = (typeof scrLiveStatus !== "undefined" && scrLiveStatus) ? (" • " + scrLiveStatus) : "";
  const cntEl = document.getElementById("scrCountLbl");
  if(cntEl) cntEl.innerHTML = `Found <b>${filtered.length}</b> patterns <span style="font-size:12px;color:#64748b;font-weight:400">(DB salvat: ${dbCount} companii${statusSuffix})</span>`;

  const pgEl = document.getElementById("scrPageInfo");
  if(pgEl) pgEl.textContent = `Page ${st.scrPage || 1} / ${totalPages}`;

  const cols = [
    {k:"rank", l:"Rank", al:false},
    {k:"sym", l:"Symbol", al:false},
    {k:"name", l:"Instrument", al:false},
    {k:"sxTarget", l:"Seasonax Target", al:false},
    {k:"qTarget", l:"[4Y] Alpha Target", al:true},
    {k:"avg", l:"Average return", al:false},
    {k:"qRet", l:"[4Y] Quant Return", al:true},
    {k:"rOdds", l:"[4Y] Real Odds", al:true},
    {k:"hitP", l:"[4Y] Hit Prob.", al:true},
    {k:"days", l:"Months", al:false},
    {k:"cycCnt", l:"[4Y] Cycles", al:true},
    {k:"ann", l:"Annualized return", al:false},
    {k:"vFac", l:"[4Y] Vol. Factor", al:true},
    {k:"med", l:"Median return", al:false},
    {k:"startStr", l:"Pattern start", al:false},
    {k:"endStr", l:"Pattern end", al:false},
    {k:"days", l:"Days", al:false},
    {k:"winRatio", l:"Win rate", al:false},
    {k:"winners", l:"Winners", al:false},
    {k:"trades", l:"Trades", al:false},
    {k:"sharpe", l:"Sharpe", al:false}
  ];

  const thead = document.querySelector("#screenerView thead tr");
  if(thead){
    thead.innerHTML = cols.map(c => {
      const arrow = (st.scrSortCol === c.k && c.l !== "Days") ? (st.scrSortAsc ? " ▲" : " ▼") : "";
      const cls = c.al ? " class='th-al'" : "";
      const click = c.k !== "rank" ? ` onclick="sortScreenerBy('${c.k}')"` : "";
      return `<th${cls} style="cursor:pointer"${click}>${c.l}${arrow}</th>`;
    }).join("");
  }

  const tbody = document.getElementById("scrTBody");
  if(!tbody) return;

  if(!pageRows.length){
    tbody.innerHTML = `<tr><td colspan="${cols.length}" style="text-align:center;padding:24px;color:#64748b">Niciun rezultat pentru filtrele selectate.</td></tr>`;
    return;
  }

  tbody.innerHTML = pageRows.map((r, idx) => {
    const rank = startIdx + idx + 1;
    const cAnn = r.ann >= 0 ? "pos" : "neg";
    const cAvg = r.avg >= 0 ? "pos" : "neg";
    const cQ   = (r.qRet || 0) >= 0 ? "pos" : "neg";
    const cMed = r.med >= 0 ? "pos" : "neg";
    const monthsTxt = (r.days / 30.4375).toFixed(1) + " mo";
    const cycTxt = (r.cycCnt || 0) + " cyc";
    const sxTgtTxt = r.sxTarget > 0 ? "$" + r.sxTarget.toFixed(2) : "-";
    const qTgtTxt  = r.qTarget > 0 ? "$" + r.qTarget.toFixed(2) : "-";
    return `<tr class="scr-row" onclick="openScreenerPattern('${r.sym}',${r.sDoy},${r.eDoy},'${r.dir}',${r.yrs},'${r.cycle}')">
      <td>${rank}</td>
      <td style="font-weight:700;color:#0f172a">${r.sym}</td>
      <td>${r.name}</td>
      <td style="font-weight:800;color:#009bb0;font-size:12.5px" title="Preț curent: $${(r.curPrice||0).toFixed(2)}">${sxTgtTxt}</td>
      <td class="td-al" style="font-weight:800;color:#4f46e5;font-size:12.5px" title="Preț curent: $${(r.curPrice||0).toFixed(2)}">${qTgtTxt}</td>
      <td class="${cAvg}" style="font-weight:800;font-size:12.5px">${fmtPct(r.avg)}</td>
      <td class="td-al ${cQ}" style="font-weight:800;font-size:12.5px">${fmtPct(r.qRet || 0)}</td>
      <td class="td-al" style="font-weight:700;color:#4f46e5">${(r.rOdds || 50).toFixed(0)}%</td>
      <td class="td-al">${(r.hitP || 0).toFixed(0)}%</td>
      <td style="font-weight:700;color:#009bb0">${monthsTxt}</td>
      <td class="td-al" style="font-weight:700;color:#3730a3">${cycTxt}</td>
      <td class="${cAnn}">${fmtPct(r.ann)}</td>
      <td class="td-al">${(r.vFac || 1).toFixed(2)}x</td>
      <td class="${cMed}">${fmtPct(r.med)}</td>
      <td>${r.startStr}</td>
      <td>${r.endStr}</td>
      <td>${r.days}</td>
      <td style="font-weight:600">${r.winRatio.toFixed(1)}%</td>
      <td>${r.winners}</td>
      <td>${r.trades}</td>
      <td>${r.sharpe.toFixed(2)}</td>
    </tr>`;
  }).join("");
}

function openScreenerPattern(sym, sDoy, eDoy, dir, yrs, cycle){
  const url = `${window.location.pathname}?sym=${encodeURIComponent(sym)}&sDoy=${sDoy}&eDoy=${eDoy}&dir=${dir}&yrs=${yrs}&cycle=${cycle}`;
  window.open(url, "_blank");
}
