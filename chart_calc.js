function setTxt(id, val){ const el=document.getElementById(id); if(el) el.textContent=val; }

function renderCompanyHeader(){
  const sym = st.sym;
  const spList = (typeof SP500_ALL !== "undefined") ? SP500_ALL : [];
  const idx = spList.findIndex(x => x.s === sym);
  const info = idx >= 0 ? spList[idx] : null;
  const pack = st.cache[sym] || {};
  const meta = pack.meta || {};

  const secNames = {
    tech: "Information Technology",
    fin:  "Financials",
    hc:   "Health Care",
    cons: "Consumer Discretionary",
    ind:  "Industrials & Energy",
    comm: "Communication Services",
    mat:  "Materials & Real Estate",
    util: "Utilities"
  };

  const fullName = info ? info.n : (meta.name || sym);
  const yrsCnt = st.availYrs.length;
  const exchRaw = (meta.exchange || "NYSE/NASDAQ").replace("US (Stooq)", "NYSE/NASDAQ");
  const curr = meta.currency || "USD";
  const sector = info ? (secNames[info.sec] || info.sec) : (meta.type || "Equity");
  const capTier = idx >= 0 ? (idx < 70 ? "Mega-Cap" : (idx < 250 ? "Large-Cap" : "Mid-Cap")) : "S&P 500";

  setTxt("tN", fullName);
  setTxt("tSym", sym);

  const pillsEl = document.getElementById("tMetaPills");
  if(pillsEl){
    const pills = [yrsCnt + "y", exchRaw, curr, sector, capTier];
    pillsEl.innerHTML = pills.map(p => `<span class="meta-pill">${p}</span>`).join("");
  }
}

function buildContinuous365Series(baseYr, startViewDoy){
  const a0 = st.byYear[baseYr];
  const a1 = st.byYear[baseYr + 1];
  if(!a0 || !a0.length) return null;

  const combined = [];
  a0.forEach(pt => combined.push({ cDoy: pt.doy, c: pt.c }));
  if(a1 && a1.length){
    a1.forEach(pt => combined.push({ cDoy: pt.doy + 365, c: pt.c }));
  }

  const out = new Array(365);
  let ptr = 0;
  let lastC = combined[0].c;
  for(let k = 0; k < 365; k++){
    const target = startViewDoy + k;
    while(ptr < combined.length && combined[ptr].cDoy <= target){
      lastC = combined[ptr].c;
      ptr++;
    }
    out[k] = lastC;
  }
  return out;
}
