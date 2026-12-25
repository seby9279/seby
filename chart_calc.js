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

function getEffectiveYrOffset(){
  const qp = new URLSearchParams(window.location.search);
  const explicitOff = parseInt(qp.get("yoff") || "0", 10);
  if(explicitOff === 1 && st.sDoy < 150 && st.eDoy >= st.sDoy) return 1;

  const origS = parseInt(qp.get("s") || "-1", 10);
  const origE = parseInt(qp.get("e") || "-1", 10);
  const refStr = qp.get("ref") || "";
  const refMonth = refStr ? Number(refStr.split("-")[1] || 0) : 0;

  const crossedYearBoundary = (origS >= 0 && origE >= 0 && origE < origS);
  const viewCrossesNewYear = (st.viewStartDoy !== undefined && st.viewStartDoy !== null && st.viewStartDoy > 180);

  if((crossedYearBoundary || refMonth >= 7 || viewCrossesNewYear) && st.sDoy < 150 && st.eDoy >= st.sDoy){
    return 1;
  }
  return 0;
}

function buildContinuous365Series(yrs, anchorDoy, recMode, volMode){
  const totalYrs = yrs.length;
  const useRec = (recMode !== "off");
  const decayRate = totalYrs <= 8 ? 0.35 : 0.08;
  const wArr = yrs.map((_, i) => useRec ? Math.exp(-decayRate * (totalYrs - 1 - i)) : 1.0);

  const yrVolScale = yrs.map((yr, i) => {
    if(volMode === "off") return 1.0;
    const arr = st.byYear[yr];
    if(!arr || arr.length < 2) return 1.0;
    const age = totalYrs - 1 - i;
    return 0.75 + 0.55 * Math.exp(-0.30 * age);
  });

  const dailyByYear = {};
  Object.keys(st.byYear).forEach(yStr => {
    const arr = st.byYear[yStr];
    if(!arr || !arr.length) return;
    const maxDoy = arr[arr.length - 1].doy;
    const dArr = new Array(365).fill(null);
    let lastC = arr[0].c;
    let ptr = 0;
    for(let d = 0; d <= maxDoy; d++){
      while(ptr < arr.length && arr[ptr].doy <= d){
        lastC = arr[ptr].c;
        ptr++;
      }
      dArr[d] = lastC;
    }
    dailyByYear[Number(yStr)] = dArr;
  });

  const sxArr = new Array(365).fill(100);
  const alArr = new Array(365).fill(100);

  for(let k = 1; k < 365; k++){
    const prevAbs = anchorDoy + k - 1;
    const currAbs = anchorDoy + k;
    const prevDoy = prevAbs % 365;
    const currDoy = currAbs % 365;
    const prevStep = Math.floor(prevAbs / 365);
    const currStep = Math.floor(currAbs / 365);

    let sumSx = 0, cntSx = 0;
    let sumAl = 0, wSumAl = 0;

    for(let i = 0; i < totalYrs; i++){
      const yPrev = yrs[i] + prevStep;
      const yCurr = yrs[i] + currStep;
      const dPrev = dailyByYear[yPrev];
      const dCurr = dailyByYear[yCurr];
      if(!dPrev || !dCurr) continue;

      const p0 = dPrev[prevDoy];
      const p1 = dCurr[currDoy];
      if(p0 != null && p1 != null && p0 > 0 && p1 > 0){
        const r = (p1 / p0) - 1;
        sumSx += r;
        cntSx++;
        sumAl += (r * yrVolScale[i]) * wArr[i];
        wSumAl += wArr[i];
      }
    }

    const avgSx = cntSx > 0 ? (sumSx / cntSx) : 0;
    const avgAl = wSumAl > 0 ? (sumAl / wSumAl) : avgSx;
    sxArr[k] = sxArr[k - 1] * (1 + avgSx);
    alArr[k] = alArr[k - 1] * (1 + avgAl);
  }

  return { sxArr, alArr };
}

function getChartLatestPriceUsd(){
  if(!st.byYear) return 0;
  const yrs = Object.keys(st.byYear).map(Number).sort((a, b) => b - a);
  for(let i = 0; i < yrs.length; i++){
    const arr = st.byYear[yrs[i]];
    if(arr && arr.length > 0) return arr[arr.length - 1].c || 0;
  }
  return 0;
}

function getChartUsdToEurRate(){
  if(st.cache && st.cache["EUR/USD"] && st.cache["EUR/USD"].byYr){
    const yrs = Object.keys(st.cache["EUR/USD"].byYr).map(Number).sort((a, b) => b - a);
    for(let i = 0; i < yrs.length; i++){
      const arr = st.cache["EUR/USD"].byYr[yrs[i]];
      if(arr && arr.length > 0){
        const rate = arr[arr.length - 1].c;
        if(rate > 0.5 && rate < 2.5) return 1 / rate;
      }
    }
  }
  return 0.92;
}

function compute4YAlphaFromSlice(sliceTrades, recMode, volMode){
  const m = sliceTrades.length;
  if(m === 0) return { qAvgPct: 0, avgVolFactor: 1.0 };

  const decayRate = m <= 8 ? 0.35 : 0.08;
  const absMoves = sliceTrades.map(t => Math.abs(t.pct)).filter(v => v > 0.01);
  const meanMove = absMoves.length ? absMoves.reduce((a, b) => a + b, 0) / absMoves.length : 1;

  let wSum = 0;
  let wRealSum = 0;
  let wVolSum = 0;

  for(let i = 0; i < m; i++){
    const age = m - 1 - i;
    const wRec = (recMode !== "off") ? Math.exp(-decayRate * age) : 1.0;
    const ratio = meanMove > 0 ? Math.abs(sliceTrades[i].pct) / meanMove : 1;
    const clampedRatio = Math.max(0.55, Math.min(1.65, ratio));
    const decayWeight = Math.exp(-0.18 * age);
    const vf = (volMode === "on") ? (1.0 + (clampedRatio - 1.0) * decayWeight) : 1.0;

    wSum += wRec;
    wRealSum += sliceTrades[i].pct * wRec;
    wVolSum += vf * wRec;
  }

  const weightedRealAvg = wSum > 0 ? (wRealSum / wSum) : 0;
  const avgVolFactor = wSum > 0 ? (wVolSum / wSum) : 1.0;
  return {
    qAvgPct: weightedRealAvg * avgVolFactor,
    avgVolFactor
  };
}

function calc(){
  if(!st.availYrs || !st.availYrs.length) return;
  const yrs = [...st.selectedYrs].sort((a, b) => a - b);
  const wLen = ((st.eDoy - st.sDoy + 365) % 365) + 1;

  if(st.viewStartDoy === undefined || st.viewStartDoy === null){
    st.viewStartDoy = (st.sDoy - 140 + 365) % 365;
  }
  const viewAnchor = st.viewStartDoy;
  const yrOffset = getEffectiveYrOffset();

  syncActiveElectionCycleUI(yrs);
  renderCompanyHeader(st.sym);

  document.getElementById("wLbl").textContent = doyToStr(st.sDoy) + " – " + doyToStr(st.eDoy) + (yrOffset ? " (+1Y)" : "");
  document.getElementById("sW").textContent = doyToStr(st.sDoy) + " – " + doyToStr(st.eDoy) + (yrOffset ? " (+1Y) ▾" : " ▾");

  const dispFirstYr = (yrs[0] || 0);
  const dispLastYr = (yrs[yrs.length - 1] || 0);
  document.getElementById("cSub").textContent = "Seasonal trend of " + st.sym + " over " + yrs.length + " years (" + dispFirstYr + " – " + dispLastYr + ")";

  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";

  const { sxArr, alArr } = buildContinuous365Series(yrs, viewAnchor, recMode, volMode);

  const trades = [];
  const totalYrs = yrs.length;

  yrs.forEach((baseYr, yrIdx) => {
    const yr = baseYr + yrOffset;
    const arr = st.byYear[yr];
    if(!arr) return;
    let sPt = arr.find(p => p.doy >= st.sDoy);
    if(!sPt) return;

    let ePt = null, sub = [], endYr = yr;
    if(st.eDoy >= st.sDoy){
      sub = arr.filter(p => p.doy >= st.sDoy && p.doy <= st.eDoy);
      ePt = sub[sub.length - 1];
      endYr = yr;
    } else {
      const nextArr = st.byYear[yr + 1];
      if(!nextArr) return;
      sub = [...arr.filter(p => p.doy >= st.sDoy), ...nextArr.filter(p => p.doy <= st.eDoy)];
      ePt = sub[sub.length - 1];
      endYr = yr + 1;
    }
    if(!ePt || sub.length < 2) return;

    const sign = st.dir === "long" ? 1 : -1;
    const rawPct = ((ePt.c - sPt.c) / sPt.c) * 100 * sign;
    const profPts = (ePt.c - sPt.c) * sign;

    let mxR = 0, mxD = 0;
    const pathPcts = [];
    sub.forEach(p => {
      const mv = ((p.c - sPt.c) / sPt.c) * 100 * sign;
      if(mv > mxR) mxR = mv;
      if(mv < mxD) mxD = mv;
      pathPcts.push(mv);
    });

    const decayRate = totalYrs <= 8 ? 0.35 : 0.08;
    const wRec = (recMode !== "off")
      ? Math.exp(-decayRate * (totalYrs - 1 - yrIdx))
      : 1.0;

    trades.push({
      yr, endYr, sDt: sPt.dt, sP: sPt.c, eDt: ePt.dt, eP: ePt.c,
      pct: rawPct, prof: profPts, rise: mxR, drop: mxD, td: sub.length,
      wRec, pathPcts
    });
  });

  let avgVolFactor = 1.0;
  if(trades.length > 0){
    const absMoves = trades.map(t => Math.abs(t.pct)).filter(v => v > 0.01);
    const meanMove = absMoves.length ? absMoves.reduce((a, b) => a + b, 0) / absMoves.length : 1;
    trades.forEach((t, idx) => {
      const age = trades.length - 1 - idx;
      const ratio = meanMove > 0 ? Math.abs(t.pct) / meanMove : 1;
      const clampedRatio = Math.max(0.55, Math.min(1.65, ratio));
      const decayWeight = Math.exp(-0.18 * age);
      t.volFactor = volMode === "on" ? (1.0 + (clampedRatio - 1.0) * decayWeight) : 1.0;
      t.quantPct = t.pct;
    });
    const wVolSum = trades.reduce((a, b) => a + b.wRec, 0);
    avgVolFactor = wVolSum > 0
      ? trades.reduce((a, b) => a + b.volFactor * b.wRec, 0) / wVolSum
      : 1.0;
  }

  st.rows = trades;
  const n = trades.length;

  const pcts = trades.map(t => t.pct);
  const wins = trades.filter(t => t.pct > 0);
  const losses = trades.filter(t => t.pct <= 0);
  const avgPct = n ? pcts.reduce((a, b) => a + b, 0) / n : 0;
  const sortedP = [...pcts].sort((a, b) => a - b);
  const medPct = n ? (n % 2 ? sortedP[(n - 1) / 2] : (sortedP[n / 2 - 1] + sortedP[n / 2]) / 2) : 0;
  const winRate = n ? (wins.length / n) * 100 : 0;
  const annRet = wLen > 0 ? (Math.pow(Math.max(0.01, 1 + avgPct / 100), 365 / wLen) - 1) * 100 : 0;
  const avgGain = wins.length ? wins.reduce((a, b) => a + b.pct, 0) / wins.length : 0;
  const avgLoss = losses.length ? losses.reduce((a, b) => a + b.pct, 0) / losses.length : 0;
  const annGain = wLen > 0 && wins.length ? (Math.pow(Math.max(0.01, 1 + avgGain / 100), 
