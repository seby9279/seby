async function ensureAllCoreDbsLoaded(includeIntl = false){
  const tasks = [];
  if(typeof ensureSp500DbLoaded === "function") tasks.push(ensureSp500DbLoaded());
  if(typeof ensureEu600DbFast === "function"){
    tasks.push(ensureEu600DbFast());
  } else if(typeof window.ensureEuDbLoaded === "function"){
    tasks.push(window.ensureEuDbLoaded());
  }
  if(includeIntl){
    if(typeof ensureIntlDbFast === "function"){
      tasks.push(ensureIntlDbFast());
    } else if(typeof window.ensureIntlDbLoaded === "function"){
      tasks.push(window.ensureIntlDbLoaded());
    }
  }
  if(tasks.length > 0) await Promise.all(tasks);
}

async function ensureDbForSymbolIfNeeded(sym){
  if(!sym) return;
  if(typeof hydrateSymbolOnDemand === "function" && hydrateSymbolOnDemand(sym)) return;
  await ensureAllCoreDbsLoaded(false);
  if(typeof hydrateSymbolOnDemand === "function" && hydrateSymbolOnDemand(sym)) return;
  await ensureAllCoreDbsLoaded(true);
  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(sym);
}

async function startSeasonaxRouter(){
  if(window._routerStarted) return;
  window._routerStarted = true;

  if(typeof applyChartAndYearsLockState === "function") applyChartAndYearsLockState();
  if(typeof updatePortfolioTabBadge === "function") updatePortfolioTabBadge();

  const qp = new URLSearchParams(window.location.search);
  const symParam = qp.get("sym");
  const viewParam = qp.get("view") || localStorage.getItem("seasonax_last_view_v1") || "screener";
  const scrDateParam = qp.get("scrDate");

  if(scrDateParam && /^\d{4}-\d{2}-\d{2}$/.test(scrDateParam)){
    try{ sessionStorage.setItem("seasonax_scr_session_date_v1", scrDateParam); }catch(e){}
  }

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

    if(typeof switchView === "function") switchView("chart");
    await ensureDbForSymbolIfNeeded(symParam);
    if(typeof hydratePreloadedDatabases === "function") hydratePreloadedDatabases();
    if(typeof loadLive === "function") loadLive(symParam, s, e, d, yrs, cyc);
  } else if(viewParam === "portfolio"){
    try{ localStorage.setItem("seasonax_last_view_v1", "portfolio"); }catch(e){}
    if(typeof switchView === "function") switchView("portfolio");
    await ensureAllCoreDbsLoaded(false);
    if(typeof hydratePreloadedDatabases === "function") hydratePreloadedDatabases();
    if(typeof renderPortfolioView === "function") renderPortfolioView();
    if(typeof pullPortfolioFromGithub === "function") pullPortfolioFromGithub(true);
  } else if(viewParam === "chart"){
    try{ localStorage.setItem("seasonax_last_view_v1", "chart"); }catch(e){}
    st.chartExamYears = defYrs;
    st.activeChartCycle = defCyc;
    await ensureAllCoreDbsLoaded(false);
    if(typeof hydratePreloadedDatabases === "function") hydratePreloadedDatabases();
    if(typeof switchView === "function") switchView("chart");
  } else {
    try{ localStorage.setItem("seasonax_last_view_v1", "screener"); }catch(e){}
    const chartEl = document.getElementById("chartView");
    const scrEl   = document.getElementById("screenerView");
    const portEl  = document.getElementById("portfolioView");
    if(chartEl) chartEl.style.display = "none";
    if(scrEl)   scrEl.style.display   = "block";
    if(portEl)  portEl.style.display  = "none";

    const mkt = document.getElementById("scrMarket")?.value || scrSaved.market || "sp500_eu600";
    const needIntl = (mkt === "intl" || mkt === "all_intl");

    const badge = document.getElementById("statusBadge");
    if(badge){
      badge.style.background = "#e0f2fe";
      badge.style.color = "#0369a1";
      badge.textContent = "⏳ Încarc bazele de date...";
    }
    const countLbl = document.getElementById("scrCountLbl");
    if(countLbl) countLbl.textContent = "⏳ Încarc bazele de date (cache local / GitHub)...";

    await ensureAllCoreDbsLoaded(needIntl);
    if(typeof hydratePreloadedDatabases === "function") hydratePreloadedDatabases();
    if(typeof runScreener === "function") await runScreener(true);
  }

  setTimeout(() => {
    if(typeof populateGlobalSearchDatalist === "function") populateGlobalSearchDatalist();
  }, 400);
}
