async function loadLive(sym, customSDoy, customEDoy, customDir, customYrsCount, customCycle){
  const badge = document.getElementById("statusBadge");
  st.sym = sym;
  st.scrYrOffset = 0;
  st.viewStartDoy = 0;

  if(customSDoy !== undefined && customEDoy !== undefined){
    st.sDoy = customSDoy;
    st.eDoy = customEDoy;
    st.noSelection = false;
  } else {
    st.sDoy = 0;
    st.eDoy = 364;
    st.noSelection = true;
  }

  if(customDir !== undefined){
    st.dir = customDir;
    updB();
  } else if(customSDoy === undefined){
    st.dir = "long";
    if(typeof updB === "function") updB();
  }

  const activeCycle = customCycle !== undefined ? customCycle : (st.activeChartCycle || "all");
  const activeYrsCnt = customYrsCount !== undefined ? customYrsCount : (st.chartExamYears || parseInt(document.getElementById("chartExamYears")?.value || "99", 10));

  st.chartExamYears = activeYrsCnt;
  st.activeChartCycle = activeCycle;
  const chartExamSel = document.getElementById("chartExamYears");
  if(chartExamSel) chartExamSel.value = String(activeYrsCnt);

  badge.style.background = "#fef3c7";
  badge.style.color = "#92400e";
  badge.textContent = "⚡ Se încarcă " + sym + "...";

  try{
    const pack = await fetchSymbolSeries(sym);
    const validYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y].length >= 140).sort((a, b) => a - b);
    st.exch = (pack.meta.exchange || "Global") + " • " + (pack.meta.currency || "USD");
    st.byYear = pack.byYr;
    st.availYrs = validYrs;

    let sliceYrs = activeYrsCnt >= 99 ? [...validYrs] : validYrs.slice(-activeYrsCnt);
    st.activeYearsSpan = sliceYrs.length;

    if(activeCycle && activeCycle !== "all"){
      sliceYrs = sliceYrs.filter(y => matchesElectionCycle(y, activeCycle));
    }

    st.selectedYrs = new Set(sliceYrs);
    st.drStart = { y: sliceYrs[0] || validYrs[0], m: 0, d: 1 };
    st.drEnd   = { y: sliceYrs[sliceYrs.length - 1] || validYrs[validYrs.length - 1], m: 11, d: 31 };

    document.getElementById("bY").textContent = sliceYrs.length + " years" + (activeCycle && activeCycle !== "all" ? " (" + activeCycle + ")" : "") + " ▾";
    document.getElementById("availCntLbl").textContent = validYrs.length + " (" + validYrs[0] + "–" + validYrs[validYrs.length - 1] + ")";

    initCalControls();
    renderYearCheckboxes();

    badge.style.background = "#dcfce7";
    badge.style.color = "#166534";
    badge.textContent = "● DB Online: " + sym + " (" + sliceYrs.length + " ani selectați)";
    if(typeof calc === "function") calc();
  }catch(err){
    badge.style.background = "#fef3c7";
    badge.style.color = "#92400e";
    badge.textContent = "⚠️ " + err.message;
  }
}
