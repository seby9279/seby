function syncActiveElectionCycleUI(yrs){
  let detected = "custom";
  if(yrs && yrs.length > 0){
    const allElec = yrs.every(y => y % 4 === 0);
    const allPost = yrs.every(y => y % 4 === 1);
    const allMid  = yrs.every(y => y % 4 === 2);
    const allPre  = yrs.every(y => y % 4 === 3);
    if(allElec) detected = "elec";
    else if(allPost) detected = "post";
    else if(allMid) detected = "mid";
    else if(allPre) detected = "pre";
    else if(st.activeChartCycle === "all" || (!st.activeChartCycle && yrs.length >= 4)) detected = "all";
  }

  document.querySelectorAll("#chartCycleBar .cyc-opt").forEach(el => {
    const isAct = el.getAttribute("data-cyc") === detected;
    el.classList.toggle("active", isAct);
    el.style.fontWeight = isAct ? "800" : "400";
  });

  document.querySelectorAll("#fltBar .flt-lnk[data-cyc]").forEach(el => {
    const isAct = el.getAttribute("data-cyc") === detected;
    el.classList.toggle("on", isAct);
    el.style.fontWeight = isAct ? "800" : "400";
  });
}

function renderCompanyHeader(sym){
  const spItem = (typeof SP500_ALL !== "undefined") ? SP500_ALL.find(x => x.s === sym) : null;
  const euItem = (typeof STOXX_EU600_ALL !== "undefined") ? STOXX_EU600_ALL.find(x => x.s === sym) : null;
  const ftseItem = (typeof FTSE_INTL_LEADERS !== "undefined") ? FTSE_INTL_LEADERS.find(x => x.s === sym) : null;
  const item = spItem || euItem || ftseItem || null;

  let companyName = item ? item.n : sym;
  const macroNames = {
    "SPY": "SPDR S&P 500 ETF Trust",
    "QQQ": "Invesco QQQ Trust",
    "DIA": "SPDR Dow Jones Industrial Average ETF",
    "EUR/USD": "Euro / US Dollar",
    "GBP/USD": "British Pound / US Dollar",
    "USD/JPY": "US Dollar / Japanese Yen",
    "AUD/USD": "Australian Dollar / US Dollar",
    "USD/CHF": "US Dollar / Swiss Franc",
    "USD/CAD": "US Dollar / Canadian Dollar",
    "NZD/USD": "New Zealand Dollar / US Dollar",
    "EUR/AUD": "Euro / Australian Dollar",
    "GBP/JPY": "British Pound / Japanese Yen",
    "EUR/GBP": "Euro / British Pound",
    "XAU/USD": "Gold Spot / Futures (GC=F)",
    "XAG/USD": "Silver Spot / Futures (SI=F)",
    "PL=F": "Platinum Futures",
    "HG=F": "Copper Futures",
    "CL=F": "WTI Crude Oil Futures",
    "PA=F": "Palladium Futures",
    "NG=F": "Natural Gas Futures",
    "ZC=F":
