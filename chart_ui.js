function switchView(v){
  const cv = document.getElementById("chartView");
  const sv = document.getElementById("screenerView");
  const pv = document.getElementById("portfolioView");
  const tc = document.getElementById("tabChart");
  const ts = document.getElementById("tabScreener");
  const tp = document.getElementById("tabPortfolio");

  if(cv) cv.style.display = (v === "chart") ? "block" : "none";
  if(sv) sv.style.display = (v === "screener") ? "block" : "none";
  if(pv) pv.style.display = (v === "portfolio") ? "block" : "none";

  if(tc) tc.classList.toggle("active", v === "chart");
  if(ts) ts.classList.toggle("active", v === "screener");
  if(tp) tp.classList.toggle("active", v === "portfolio");

  try{ localStorage.setItem("seasonax_last_view_v1", v); }catch(e){}

  if(v === "chart" && typeof calc === "function"){
    setTimeout(() => { try{ calc(); }catch(e){} }, 30);
  } else if(v === "portfolio" && typeof renderPortfolioView === "function"){
    renderPortfolioView();
  } else if(v === "screener"){
    const hasRows = Array.isArray(st.scrResults) && st.scrResults.length > 0;
    if(!hasRows && !st.scrScanning && typeof runScreener === "function"){
      runScreener(false);
    } else if(typeof renderScreenerTable === "function"){
      renderScreenerTable();
    }
  }
}

function togDD(id, e){
  if(e) e.stopPropagation();
  const target = document.getElementById(id);
  if(!target) return;
  const wasOpen = target.classList.contains("open");
  document.querySelectorAll(".dd").forEach(d => d.classList.remove("open"));
  if(!wasOpen) target.classList.add("open");
}

document.addEventListener("click", e => {
  if(!e.target.closest(".dd-w")){
    document.querySelectorAll(".dd").forEach(d => d.classList.remove("open"));
  }
});

function setDir(d){
  st.dir = d;
  const bL = document.getElementById("bL");
  const bS = document.getElementById("bS");
  if(bL) bL.classList.toggle("act", d === "long");
  if(bS) bS.classList.toggle("act", d === "short");
  if(typeof calc === "function") calc();
}

function updB(){
  const bL = document.getElementById("bL");
  const bS = document.getElementById("bS");
  if(bL) bL.classList.toggle("act", st.dir === "long");
  if(bS) bS.classList.toggle("act", st.dir === "short");
}

function renderYearCheckboxes(){
  const box = document.getElementById("yBox");
  if(!box || !Array.isArray(st.availYrs)) return;
  const yrsDesc = [...st.availYrs].sort((a, b) => b - a);
  box.innerHTML = yrsDesc.map(y => {
    const chk = st.selectedYrs.has(y) ? "checked" : "";
    return '<label style="display:flex;align-items:center;gap:4px;font-size:11px;cursor:pointer;padding:2px 4px;border-radius:3px">' +
      '<input type="checkbox" ' + chk + ' onchange="toggleSingleYear(' + y + ',this.checked)" style="accent-color:#009bb0"> ' + y +
    '</label>';
  }).join("");
}

function toggleSingleYear(yr, isChecked){
  if(isChecked) st.selectedYrs.add(yr);
  else st.selectedYrs.delete(yr);
  st.activeChartCycle = "custom";
  const bY = document.getElementById("bY");
  if(bY) bY.textContent = st.selectedYrs.size + " years ▾";
  if(typeof calc === "function") calc();
}

function selAllY(selectAll){
  if(!Array.isArray(st.availYrs)) return;
  if(selectAll){
    const curYr = new Date().getFullYear();
    const span = st.chartExamYears || 40;
    const filtered = (span < 90) ? st.availYrs.filter(y => y >= curYr - span) : st.availYrs;
    st.selectedYrs = new Set(filtered.length >= 2 ? filtered : st.availYrs);
    st.activeChartCycle = "all";
  } else {
    st.selectedYrs.clear();
  }
  renderYearCheckboxes();
  const bY = document.getElementById("bY");
  if(bY) bY.textContent = st.selectedYrs.size + " years ▾";
  if(typeof calc === "function") calc();
}

function selCyc(cyc, ev){
  if(ev) ev.preventDefault();
  if(!Array.isArray(st.availYrs) || !st.availYrs.length) return;
  const curYr = new Date().getFullYear();
  const span = st.chartExamYears || 40;
  let baseYrs = (span < 90) ? st.availYrs.filter(y => y >= curYr - span) : [...st.availYrs];
  if(baseYrs.length < 2) baseYrs = [...st.availYrs];

  if(cyc === "all"){
    st.selectedYrs = new Set(baseYrs);
    st.activeChartCycle = "all";
  } else {
    const filtered = baseYrs.filter(y => matchesElectionCycle(y, cyc));
    st.selectedYrs = new Set(filtered.length >= 1 ? filtered : baseYrs);
    st.activeChartCycle = cyc;
  }
  renderYearCheckboxes();
  const bY = document.getElementById("bY");
  if(bY) bY.textContent = st.selectedYrs.size + " years (" + st.activeChartCycle + ") ▾";
  if(typeof calc === "function") calc();
}

function setChartExamYears(val){
  const span = parseInt(val || "40", 10);
  st.chartExamYears = span;
  if(!Array.isArray(st.availYrs) || !st.availYrs.length) return;
  const curYr = new Date().getFullYear();
  let baseYrs = (span < 90) ? st.availYrs.filter(y => y >= curYr - span) : [...st.availYrs];
  if(baseYrs.length < 2) baseYrs = [...st.availYrs];

  if(st.activeChartCycle && st.activeChartCycle !== "all" && st.activeChartCycle !== "custom"){
    const filtered = baseYrs.filter(y => matchesElectionCycle(y, st.activeChartCycle));
    if(filtered.length >= 1) baseYrs = filtered;
  }
  st.selectedYrs = new Set(baseYrs);
  renderYearCheckboxes();
  const bY = document.getElementById("bY");
  if(bY) bY.textContent = st.selectedYrs.size + " years ▾";
  if(typeof calc === "function") calc();
}

function qW(days, ev){
  if(ev) ev.preventDefault();
  st.noSelection = false;
  if(st.sDoy === undefined || st.sDoy === null) st.sDoy = 0;
  st.eDoy = (st.sDoy + Number(days)) % 365;
  document.querySelectorAll(".dd").forEach(d => d.classList.remove("open"));
  if(typeof calc === "function") calc();
}

function apW(){
  const sm = parseInt(document.getElementById("sm")?.value || "1", 10);
  const sd = parseInt(document.getElementById("sd")?.value || "1", 10);
  const em = parseInt(document.getElementById("em")?.value || "2", 10);
  const ed = parseInt(document.getElementById("ed")?.value || "1", 10);
  st.sDoy = dateToDoy(2025, sm, sd);
  st.eDoy = dateToDoy(2025, em, ed);
  st.noSelection = false;
  document.querySelectorAll(".dd").forEach(d => d.classList.remove("open"));
  if(typeof calc === "function") calc();
}

function toggleChartLines(){
  st.hideAlLine = !document.getElementById("chkLineAl")?.checked;
  st.hideSxLine = !document.getElementById("chkLineSx")?.checked;
  if(typeof calc === "function") calc();
}

function expCSV(){
  const rows = Array.isArray(st.rows) ? st.rows : [];
  if(!rows.length){
    alert("Nu există tranzacții de exportat.");
    return;
  }
  const lines = [
    ["Symbol","StartDate","StartPrice","EndDate","EndPrice","MaxRisePct","MaxDropPct","ProfitPts","ProfitPct"].join(","),
    ...rows.map(t => [
      st.sym,
      '"' + t.sDt + '"',
      t.sP.toFixed(4),
      '"' + t.eDt + '"',
      t.eP.toFixed(4),
      t.rise.toFixed(2),
      t.drop.toFixed(2),
      t.prof.toFixed(4),
      t.pct.toFixed(2)
    ].join(","))
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  a.download = "seasonax_" + st.sym + "_trades.csv";
  a.click();
}

(function populateChartWindowSelects(){
  const sm = document.getElementById("sm"), em = document.getElementById("em");
  const sd = document.getElementById("sd"), ed = document.getElementById("ed");
  if(sm && em && !sm.options.length){
    mNames.forEach((m, i) => {
      sm.add(new Option(m, String(i + 1)));
      em.add(new Option(m, String(i + 1)));
    });
  }
  if(sd && ed && !sd.options.length){
    for(let d = 1; d <= 31; d++){
      sd.add(new Option(String(d), String(d)));
      ed.add(new Option(String(d), String(d)));
    }
  }
})();

(function initInitialViewSafe(){
  const qp = new URLSearchParams(window.location.search);
  const symParam = qp.get("sym");
  const viewParam = qp.get("view");
  if(symParam || viewParam === "chart"){
    switchView("chart");
  } else if(viewParam === "portfolio"){
    switchView("portfolio");
  } else {
    switchView("screener");
  }
})();
