function renderScreenerTable(){
  const tbody = document.getElementById("scrTBody");
  const theadRow = document.querySelector("#screenerView thead tr");
  if(!tbody) return;

  const cols = [
    {k:"rank", l:"Rank"},
    {k:"sym", l:"Symbol"},
    {k:"name", l:"Instrument"},
    {k:"ann", l:"Annualized return"},
    {k:"avg", l:"Average return"},
    {k:"qRet", l:"[4Y] Quant Return", al:true},
    {k:"vFac", l:"[4Y] Vol. Factor", al:true},
    {k:"hitP", l:"[4Y] Hit Prob.", al:true},
    {k:"rOdds", l:"[4Y] Real Odds", al:true},
    {k:"med", l:"Median return"},
    {k:"startStr", l:"Pattern start"},
    {k:"endStr", l:"Pattern end"},
    {k:"days", l:"Cal. days"},
    {k:"maxP", l:"Max. profit"},
    {k:"maxL", l:"Max. loss"},
    {k:"winners", l:"Winners"},
    {k:"trades", l:"Trades"},
    {k:"winRatio", l:"Win ratio"},
    {k:"std", l:"Std. dev"},
    {k:"sharpe", l:"Sharpe"}
  ];

  if(theadRow){
    theadRow.innerHTML = cols.map(c=>{
      const arrow = st.scrSortCol===c.k ? (st.scrSortAsc?" ▲":" ▼") : "";
      const cls = c.al ? " class='th-al'" : "";
      const click = c.k!=="rank" ? " style='cursor:pointer' onclick=\"sortScreenerBy('"+c.k+"')\"" : "";
      return "<th"+cls+click+">"+c.l+arrow+"</th>";
    }).join("");
  }

  const minWin = parseFloat(document.getElementById("scrWinFilter")?.value || "0");
  const minOdds = parseFloat(document.getElementById("scrOddsFilter")?.value || "0");
  const filtered = st.scrResults.filter(r => (r.winRatio >= minWin) && ((r.rOdds||0) >= minOdds));

  const pageSize = parseInt(document.getElementById("scrPageSize")?.value || "500", 10);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if(st.scrPage > totalPages) st.scrPage = totalPages;
  const startIdx = (st.scrPage - 1) * pageSize;
  const slice = filtered.slice(startIdx, startIdx + pageSize);

  const pgInfo = document.getElementById("scrPageInfo");
  if(pgInfo) pgInfo.textContent = "Page " + st.scrPage + " / " + totalPages;

  const lbl = document.getElementById("scrCountLbl");
  if(lbl){
    const dbCnt = Object.keys(st.cache).length;
    const statusTxt = (typeof scrLiveStatus !== "undefined" && scrLiveStatus) ? scrLiveStatus : "";
    const base = "Found " + filtered.length + " patterns (DB salvat: " + dbCnt + " companii)";
    lbl.innerHTML = statusTxt ? (base + " &nbsp;•&nbsp; <span style='color:#009bb0;font-weight:700'>" + statusTxt + "</span>") : base;
  }

  tbody.innerHTML = slice.map((r, i)=>{
    const rank = startIdx + i + 1;
    const annCls = r.ann >= 0 ? "pos" : "neg";
    const avgCls = r.avg >= 0 ? "pos" : "neg";
    const qCls = (r.qRet||0) >= 0 ? "pos" : "neg";
    const medCls = r.med >= 0 ? "pos" : "neg";
    return "<tr class='scr-row' onclick=\"openFromScreener('"+r.sym+"',"+r.sDoy+","+r.eDoy+",'"+r.dir+"',"+r.yrs+",'"+r.cycle+"')\">" +
      "<td>"+rank+"</td>" +
      "<td style='font-weight:700;color:#0f172a'>"+r.sym+"</td>" +
      "<td>"+r.name+"</td>" +
      "<td class='"+annCls+"'>"+fmtPct(r.ann)+"</td>" +
      "<td class='"+avgCls+"'>"+fmtPct(r.avg)+"</td>" +
      "<td class='td-al "+qCls+"'>"+fmtPct(r.qRet||0)+"</td>" +
      "<td class='td-al'>"+(r.vFac||1).toFixed(2)+"x</td>" +
      "<td class='td-al'>"+(r.hitP||0).toFixed(0)+"%</td>" +
      "<td class='td-al' style='font-weight:700;color:#4f46e5'>"+(r.rOdds||0).toFixed(0)+"%</td>" +
      "<td class='"+medCls+"'>"+fmtPct(r.med)+"</td>" +
      "<td>"+r.startStr+"</td>" +
      "<td>"+r.endStr+"</td>" +
      "<td>"+r.days+"</td>" +
      "<td class='pos'>"+fmtPct(r.maxP)+"</td>" +
      "<td class='neg'>"+fmtPct(r.maxL)+"</td>" +
      "<td>"+r.winners+"</td>" +
      "<td>"+r.trades+"</td>" +
      "<td>"+r.winRatio.toFixed(0)+"%</td>" +
      "<td>"+r.std.toFixed(2)+"%</td>" +
      "<td style='font-weight:700'>"+r.sharpe.toFixed(2)+"</td>" +
    "</tr>";
  }).join("");
}
