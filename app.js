function startSeasonaxRouter(){
  if(window._routerStarted) return;
  window._routerStarted = true;

  if(typeof hydratePreloadedDatabases === "function") hydratePreloadedDatabases();
  if(typeof populateGlobalSearchDatalist === "function") populateGlobalSearchDatalist();

  const qp = new URLSearchParams(window.location.search);
  const symParam = qp.get("sym");
  const viewParam = qp.get("view") || "screener";

  let scrSaved = {};
  try{
    scrSaved = JSON.parse(localStorage.getItem("seasonax_scr_sticky_filters_v1") || "{}") || {};
  }catch(e){}

  const defYrs = parseInt(document.getElementById("scrYears")?.value || scrSaved.years || "99", 10);
  const defCyc = document.getElementById("scrCycle")?.value || scrSaved.cycle || "all";

  if(symParam){
    const s = qp.get("s") ? parseInt(qp.get("s"), 10) : undefined;
    const e = qp.get("e") ? parseInt(qp.get("e"), 10) : undefined;
    const d = qp.get("dir") || "long";
    const yrs = qp.get("yrs") ? parseInt(qp.get("yrs"), 10) : defYrs;
    const cyc = qp.get("cyc") || defCyc;

    st.sym = symParam;
    st.byYear = {};
    st.availYrs = [];
    st.selectedYrs = new Set();

    if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(symParam);
    if(typeof switchView === "function") switchView("chart");
    if(typeof loadLive === "function") loadLive(symParam, s, e, d, yrs, cyc);
  } else if(viewParam === "portfolio"){
    if(typeof switchView === "function") switchView("portfolio");
  } else if(viewParam === "chart"){
    st.chartExamYears = defYrs;
    st.activeChartCycle = defCyc;
    if(typeof switchView === "function") switchView("chart");
  } else {
    if(typeof switchView === "function") switchView("screener");
  }
}

(function(){
  if(typeof isUserAuthenticated !== "function" || isUserAuthenticated()){
    startSeasonaxRouter();
  }
})();
