async function ensureAllDatabasesLoaded(){
  const tasks = [];
  if(typeof window.ensureMegaDbLoaded === "function") tasks.push(window.ensureMegaDbLoaded());
  if(typeof window.ensureSp500DbLoaded === "function") tasks.push(window.ensureSp500DbLoaded());
  if(typeof window.ensureEuDbLoaded === "function") tasks.push(window.ensureEuDbLoaded());
  if(typeof window.ensureIntlDbLoaded === "function") tasks.push(window.ensureIntlDbLoaded());
  if(tasks.length > 0) await Promise.all(tasks);
}

async function ensureDbForSymbolIfNeeded(sym){
  if(!sym) return false;
  if(typeof hydrateSymbolOnDemand === "function" && hydrateSymbolOnDemand(sym)) return true;

  if(typeof window.ensureMegaDbLoaded === "function"){
    await window.ensureMegaDbLoaded();
    if(typeof hydrateSymbolOnDemand === "function" && hydrateSymbolOnDemand(sym)) return true;
  }

  const isEu = /\.(PA|DE|MI|ST|AS|L|SW|MC|CO|OL|HE|BR|VI|LS|IR)$/i.test(sym);
  if(isEu){
    if(typeof window.ensureEuDbLoaded === "function") await window.ensureEuDbLoaded();
    if(typeof hydrateSymbolOnDemand === "function" && hydrateSymbolOnDemand(sym)) return true;
  } else {
    if(typeof window.ensureSp500DbLoaded === "function") await window.ensureSp500DbLoaded();
    if(typeof hydrateSymbolOnDemand === "function" && hydrateSymbolOnDemand(sym)) return true;
  }

  if(typeof window.ensureIntlDbLoaded === "function"){
    await window.ensureIntlDbLoaded();
    if(typeof hydrateSymbolOnDemand === "function" && hydrateSymbolOnDemand(sym)) return true;
  }

  if(typeof window.fetchSingleSymbolJson === "function"){
    const gotJson = await window.fetchSingleSymbolJson(sym);
    if(gotJson) return true;
  }

  return false;
}

async function startSeasonaxRouter(){
  if(window._routerStarted) return;
  window._routerStarted = true;

  if(typeof applyChartAndYearsLockState === "function") applyChartAndYearsLockState();
  if(typeof updatePortfolioTabBadge === "function") updatePortfolioTabBadge();

  const qp = new URLSearchParams(window.location.search);
  const symParam = qp.get("sym");
  const viewParam = symParam ? "chart" : (qp.get("view") || "screener");
  const scrDateParam = qp.get("scrDate");

  if(scrDateParam && /^\d{4}-\d{2}-\d{2}$/.test(scrDateParam)){
    try{ sessionStorage.setItem("seasonax_scr_session_date_v1", scrDateParam); }catch(e){}
  }

  let scrSaved = {};
  try{ scrSaved = JSON.parse(localStorage.getItem("seasonax_scr_sticky_filters_v1") || "{}") || {}; }catch(e){}

  const defYrs = parseInt(document.getElementById("scrYears")?.value || scrSaved.years || "40", 10);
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

    try{ localStorage.setItem("seasonax_last_view_v1", "chart"); }catch(e){}
    if(typeof switchView === "function") switchView("chart");
    await ensureDbForSymbolIfNeeded(symParam);
    if(typeof loadLive === "function") loadLive(symParam, s, e, d, yrs, cyc);
  } else if(viewParam === "portfolio"){
    try{ localStorage.setItem("seasonax_last_view_v1", "portfolio"); }catch(e){}
    if(typeof switchView === "function") switchView("portfolio");
    if(typeof renderPortfolioView === "function") renderPortfolioView();
    if(typeof pullPortfolioFromGithub === "function") pullPortfolioFromGithub(true);
    await ensureAllDatabasesLoaded();
    if(typeof hydratePreloadedDatabases === "function") hydratePreloadedDatabases();
    if(typeof renderPortfolioView === "function") renderPortfolioView();
  } else if(viewParam === "chart"){
    try{ localStorage.setItem("seasonax_last_view_v1", "chart"); }catch(e){}
    st.chartExamYears = defYrs;
    st.activeChartCycle = defCyc;
    if(typeof switchView === "function") switchView("chart");
    await ensureDbForSymbolIfNeeded("^GSPC");
    if(typeof loadLive === "function") loadLive("^GSPC", undefined, undefined, "long", defYrs, defCyc);
  } else {
    try{ localStorage.setItem("seasonax_last_view_v1", "screener"); }catch(e){}
    if(typeof switchView === "function") switchView("screener");
    if(typeof runScreener === "function") runScreener(false);
  }

  setTimeout(() => {
    if(typeof populateGlobalSearchDatalist === "function") populateGlobalSearchDatalist();
  }, 500);
}
