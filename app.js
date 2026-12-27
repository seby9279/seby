(function(){
  if(typeof hydratePreloadedDatabases === "function") hydratePreloadedDatabases();
  if(typeof populateGlobalSearchDatalist === "function") populateGlobalSearchDatalist();

  const qp = new URLSearchParams(window.location.search);
  const symParam = qp.get("sym");
  const viewParam = qp.get("view") || localStorage.getItem("seasonax_last_view_v1") || "portfolio";

  let scrSaved = {};
  try{
    scrSaved = JSON.parse(localStorage.getItem("seasonax_scr_sticky_filters_v1") || "{}") || {};
  }catch(e){}

  const defYrs = parseInt(document.getElementById("scrYears")?.value || scrSaved.years || "40", 10);
  const defCyc = document.getElementById("scrCycle")?.value || scrSaved.cycle || "all";

  if(symParam){
    const s = qp.get("s") ? parseInt(qp.get("s"), 10) : undefined;
    const e = qp.get("e") ? parseInt(qp.get("e"), 10) : undefined;
    const d = qp.get("dir") || "long";
    const yrs = qp.get("yrs") ? parseInt(qp.get("yrs"), 10) : defYrs;
    const cyc = qp.get("cyc") || defCyc;
    if(typeof switchView === "function") switchView("chart");
    if(typeof loadLive === "function") loadLive(symParam, s, e, d, yrs, cyc);
  } else if(viewParam === "screener"){
    if(typeof switchView === "function") switchView("screener");
  } else if(viewParam === "chart"){
    st.chartExamYears = defYrs;
    st.activeChartCycle = defCyc;
    if(typeof switchView === "function") switchView("chart");
  } else {
    if(typeof switchView === "function") switchView("portfolio");
  }
})();
