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
    "XAU/USD": "Gold Spot / US Dollar",
    "EUR/USD": "Euro / US Dollar",
    "BTC/USD": "Bitcoin / US Dollar"
  };
  if(macroNames[sym]) companyName = macroNames[sym];

  const tN = document.getElementById("tN");
  const tSym = document.getElementById("tSym");
  const tPills = document.getElementById("tMetaPills");
  if(tN) tN.textContent = companyName;
  if(tSym) tSym.textContent = sym;

  const cv = document.getElementById("chartView");
  if(cv && cv.style.display !== "none"){
    document.title = (companyName && companyName !== sym)
      ? `${companyName} (${sym}) — Seasonax Live`
      : `${sym} — Seasonax Live`;
  }

  if(tPills){
    const pills = [];
    if(item && item.sec) pills.push("Sector: " + item.sec);
    if(sym === "XAU/USD" || sym === "EUR/USD" || sym === "BTC/USD") pills.push("Asset: Macro / Spot");
    else if(sym === "SPY" || sym === "QQQ" || sym === "DIA") pills.push("Asset: Index ETF");
    else if(euItem) pills.push("Index: STOXX Europe 600");
    else if(ftseItem) pills.push("Index: FTSE All-World");
    else pills.push("Index: S&P 500");

    const rawExch = (st.exch || "Global • USD").split("•")[0].trim();
    pills.push("Exchange: " + rawExch);
    pills.push("Currency: USD");
    tPills.innerHTML = pills.map(p => `<span class="meta-pill">${p}</span>`).join("");
  }
}
