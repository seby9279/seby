function renderInlineYearCheckboxes(){
  const box = document.getElementById("inlineYrCheckboxes");
  if(!box || !st || !st.availYrs) return;
  const maxSpan = st.activeYearsSpan || st.availYrs.length;
  const scopeYrs = st.availYrs.slice(-maxSpan).slice().reverse();
  box.innerHTML = scopeYrs.map(y => {
    const isChk = st.selectedYrs.includes(y);
    return `<label class="iyr-item ${isChk ? "chk" : ""}"><input type="checkbox" value="${y}" ${isChk ? "checked" : ""} onchange="toggleInlineYear(${y}, this.checked)"><span>${y}</span></label>`;
  }).join("");
}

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
  if(!st.availYrs || !st.availYrs.length){
    const targetSym = st.sym || "SPY";
    if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand(targetSym);
    if(st.cache && st.cache[targetSym] && st.cache[targetSym].byYr){
      st.byYear = st.cache[targetSym].byYr;
      st.availYrs = Object.keys(st.byYear).map(Number).filter(y => st.byYear[y].length >= 140).sort((a,b)=>a-b);
      if(!st.selectedYrs || !st.selectedYrs.length){
        const maxSpan = st.activeYearsSpan || 10;
        st.selectedYrs = st.availYrs.slice(-maxSpan);
      }
    }
  }
  if(!st.availYrs || !st.availYrs.length) return;

  const yrs = [...st.selectedYrs].sort((a, b) => a - b);
  const wLen = ((st.eDoy - st.sDoy + 365) % 365) + 1;

  if(st.viewStartDoy === undefined || st.viewStartDoy === null){
    st.viewStartDoy = (st.sDoy - 140 + 365) % 365;
  }
  const viewAnchor = st.viewStartDoy;
  const yrOffset = getEffectiveYrOffset();

  renderInlineYearCheckboxes();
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
  const annGain = wLen > 0 && wins.length ? (Math.pow(Math.max(0.01, 1 + avgGain / 100), 365 / wLen) - 1) * 100 : 0;
  const annLoss = wLen > 0 && losses.length ? (Math.pow(Math.max(0.01, 1 + avgLoss / 100), 365 / wLen) - 1) * 100 : 0;
  const maxGain = wins.length ? Math.max(...wins.map(t => t.pct)) : 0;
  const maxLoss = losses.length ? Math.min(...losses.map(t => t.pct)) : 0;
  const totProf = trades.reduce((a, b) => a + b.prof, 0);
  const avgProf = n ? totProf / n : 0;
  const avgTD = n ? Math.round(trades.reduce((a, b) => a + b.td, 0) / n) : 0;
  const maxDrop = n ? Math.min(...trades.map(t => t.drop)) : 0;
  const stdDev = n > 1 ? Math.sqrt(pcts.reduce((a, b) => a + Math.pow(b - avgPct, 2), 0) / (n - 1)) : 0;
  const sharpe = stdDev > 0 ? (avgPct / stdDev) * Math.sqrt(365 / Math.max(1, wLen)) : 0;

  const wSumTotal = trades.reduce((a, b) => a + b.wRec, 0);
  const weightedRealAvg = wSumTotal > 0 ? trades.reduce((a, b) => a + b.pct * b.wRec, 0) / wSumTotal : 0;
  const qAvgPct = weightedRealAvg * avgVolFactor;
  const combinedAvgPct = (avgPct + qAvgPct) / 2;

  const qMedPct = medPct * avgVolFactor;
  const qAnnRet = wLen > 0 ? (Math.pow(Math.max(0.01, 1 + qAvgPct / 100), 365 / wLen) - 1) * 100 : 0;
  const qAvgGain = avgGain * avgVolFactor;
  const qAvgLoss = avgLoss * avgVolFactor;
  const qAnnGain = wLen > 0 && wins.length ? (Math.pow(Math.max(0.01, 1 + qAvgGain / 100), 365 / wLen) - 1) * 100 : 0;
  const qAnnLoss = wLen > 0 && losses.length ? (Math.pow(Math.max(0.01, 1 + qAvgLoss / 100), 365 / wLen) - 1) * 100 : 0;
  const qMaxGain = maxGain * avgVolFactor;
  const qMaxLoss = maxLoss * avgVolFactor;
  const qTotProf = totProf * avgVolFactor;
  const qAvgProf = avgProf * avgVolFactor;
  const qMaxDrop = maxDrop * avgVolFactor;
  const qStdDev = stdDev * avgVolFactor;
  const qSharpe = qStdDev > 0 ? (qAvgPct / qStdDev) * Math.sqrt(365 / Math.max(1, wLen)) : 0;

  let hitCount4y = 0;
  let hitCountSx = 0;
  let evalCount = 0;

  trades.forEach((t, idx) => {
    if(idx === 0){
      t.histTarget = null;
      t.hitTarget = null;
      t.sxHistTarget = null;
      t.sxHitTarget = null;
      return;
    }
    const priorTrades = trades.slice(0, idx);

    const pastSxAvgPct = priorTrades.reduce((a, b) => a + b.pct, 0) / priorTrades.length;
    const pastSxTargetLevel = pastSxAvgPct * 0.75;
    const hitSx = pastSxTargetLevel >= 0
      ? (t.rise >= pastSxTargetLevel || t.pct >= pastSxTargetLevel)
      : (t.pct >= pastSxTargetLevel);

    const { qAvgPct: pastQAvgPct } = compute4YAlphaFromSlice(priorTrades, recMode, volMode);
    const pastTargetLevel = pastQAvgPct * 0.75;
    const hit4y = pastTargetLevel >= 0
      ? (t.rise >= pastTargetLevel || t.pct >= pastTargetLevel)
      : (t.pct >= pastTargetLevel);

    t.sxHistTarget = pastSxTargetLevel;
    t.sxHitTarget = hitSx;
    t.histTarget = pastTargetLevel;
    t.hitTarget = hit4y;

    evalCount++;
    if(hitSx) hitCountSx++;
    if(hit4y) hitCount4y++;
  });

  const sxHitRate = evalCount > 0 ? (hitCountSx / evalCount) * 100 : 0;
  const qHitRate = evalCount > 0 ? (hitCount4y / evalCount) * 100 : 0;

  const wPos = trades.filter(t => t.pct > 0).reduce((a, b) => a + b.wRec, 0);
  const rawProb = wSumTotal > 0 ? (wPos / wSumTotal) * 100 : 0;
  const realOdds = n > 0 ? ((rawProb * n + 50 * 2) / (n + 2)) : 0;

  const setTxt = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };
  const patPct = (wLen / 365) * 100;
  setTxt("dT", Math.round(winRate) + "%");
  setTxt("wP", patPct.toFixed(2) + "%");
  setTxt("lP", (100 - patPct).toFixed(2) + "%");
  const dA = document.getElementById("dA");
  if(dA) dA.setAttribute("stroke-dasharray", patPct.toFixed(1) + ",100");

  setTxt("kAnn", fmtPct(annRet));
  setTxt("kWin", winRate.toFixed(2) + "%");
  setTxt("k4Ann", fmtPct(qAnnRet) + " (4Y)");
  setTxt("k4Win", qHitRate.toFixed(2) + "% Hit");

  setTxt("kAvg", fmtPct(avgPct));
  setTxt("kMed", fmtPct(medPct));
  setTxt("kAG", fmtPct(annGain));
  setTxt("kAL", fmtPct(annLoss));
  setTxt("k4Avg", fmtPct(qAvgPct));
  setTxt("k4Med", fmtPct(qMedPct));
  setTxt("k4AG", fmtPct(qAnnGain));
  setTxt("k4AL", fmtPct(qAnnLoss));

  setTxt("kTot", (totProf >= 0 ? "+" : "") + totProf.toFixed(2));
  setTxt("kAvP", (avgProf >= 0 ? "+" : "") + avgProf.toFixed(2));
  setTxt("k4Tot", (qTotProf >= 0 ? "+" : "") + qTotProf.toFixed(2));
  setTxt("k4AvP", (qAvgProf >= 0 ? "+" : "") + qAvgProf.toFixed(2));

  setTxt("kGn", wins.length);
  setTxt("kLs", losses.length);
  setTxt("kAvG", fmtPct(avgGain));
  setTxt("kAvL", fmtPct(avgLoss));
  setTxt("kMxG", fmtPct(maxGain));
  setTxt("kMxL", fmtPct(maxLoss));

  setTxt("k4Gn", wins.length);
  setTxt("k4Ls", losses.length);
  setTxt("k4AvG", fmtPct(qAvgGain));
  setTxt("k4AvL", fmtPct(qAvgLoss));
  setTxt("k4MxG", fmtPct(qMaxGain));
  setTxt("k4MxL", fmtPct(qMaxLoss));

  setTxt("kTrd", n);
  setTxt("kTD", avgTD);
  setTxt("kDys", wLen);
  setTxt("kVol", stdDev.toFixed(2) + "%");
  setTxt("kShp", sharpe.toFixed(2));
  setTxt("kDD", fmtPct(maxDrop));

  setTxt("k4Vol", qStdDev.toFixed(2) + "%");
  setTxt("k4Shp", qSharpe.toFixed(2));
  setTxt("k4DD", fmtPct(qMaxDrop));
  setTxt("kAcQ", fmtPct(qAvgPct));
  setTxt("kAcV", avgVolFactor.toFixed(2) + "x");
  setTxt("kAcO", Math.round(realOdds) + "%");

  const recBadge = document.getElementById("recDirBadge");
  if(recBadge){
    recBadge.textContent = st.dir === "long" ? "▲ BUY (LONG)" : "▼ SELL (SHORT)";
    recBadge.style.background = st.dir === "long" ? "#009bb0" : "#e0483e";
  }
  const sxPctEl = document.getElementById("recSxPct");
  if(sxPctEl){
    sxPctEl.textContent = fmtPct(avgPct);
    sxPctEl.style.color = avgPct >= 0 ? "#009bb0" : "#e0483e";
  }
  setTxt("recSxProb", "Prob: " + Math.round(winRate) + "% • " + Math.round(sxHitRate) + "% Hit");

  const a4PctEl = document.getElementById("rec4yPct");
  if(a4PctEl){
    a4PctEl.textContent = fmtPct(qAvgPct);
    a4PctEl.style.color = qAvgPct >= 0 ? "#4f46e5" : "#e0483e";
  }
  setTxt("rec4yProb", "Odds: " + Math.round(realOdds) + "% • " + Math.round(qHitRate) + "% Hit");

  const lastPriceUsd = getChartLatestPriceUsd();
  const usdToEur = getChartUsdToEurRate();
  const dirMult = st.dir === "long" ? (1 + combinedAvgPct / 100) : (1 - combinedAvgPct / 100);
  const targetPriceEur = lastPriceUsd > 0 ? Math.max(0, lastPriceUsd * dirMult * usdToEur) : 0;
  const curPriceEur = lastPriceUsd > 0 ? (lastPriceUsd * usdToEur) : 0;

  const combPctEl = document.getElementById("recAvgPct");
  if(combPctEl){
    combPctEl.textContent = targetPriceEur > 0
      ? (fmtPct(combinedAvgPct) + " / " + targetPriceEur.toFixed(2) + " €")
      : fmtPct(combinedAvgPct);
    combPctEl.style.color = combinedAvgPct >= 0 ? "#0f766e" : "#e0483e";
  }
  const combProb = Math.round((winRate + realOdds) / 2);
  const combHit = Math.round((sxHitRate + qHitRate) / 2);
  setTxt("recAvgProb", "Avg Prob: " + combProb + "% • " + combHit + "% Hit" + (curPriceEur > 0 ? (" • Azi: " + curPriceEur.toFixed(2) + " €") : ""));

  document.getElementById("tB").innerHTML = trades.map(t => {
    const cls = t.pct >= 0 ? "pos" : "neg";

    let sxHitBadge = '<span style="color:#94a3b8;font-weight:600;font-size:10.5px">—</span>';
    if(t.sxHitTarget !== null){
      const sxTgtTxt = fmtPct(t.sxHistTarget);
      sxHitBadge = t.sxHitTarget
        ? `<span style="background:#dcfce7;color:#166534;padding:1px 6px;border-radius:3px;font-weight:700;font-size:10.5px">✅ Hit (${sxTgtTxt})</span>`
        : `<span style="background:#fee2e2;color:#991b1b;padding:1px 6px;border-radius:3px;font-weight:700;font-size:10.5px">❌ Miss (${sxTgtTxt})</span>`;
    }

    let hitBadge = '<span style="color:#94a3b8;font-weight:600;font-size:10.5px">—</span>';
    if(t.hitTarget !== null){
      const tgtTxt = fmtPct(t.histTarget);
      hitBadge = t.hitTarget
        ? `<span style="background:#dcfce7;color:#166534;padding:1px 6px;border-radius:3px;font-weight:700;font-size:10.5px">✅ Hit (${tgtTxt})</span>`
        : `<span style="background:#fee2e2;color:#991b1b;padding:1px 6px;border-radius:3px;font-weight:700;font-size:10.5px">❌ Miss (${tgtTxt})</span>`;
    }

    return `<tr>
      <td>${t.sDt}</td><td>${t.sP.toFixed(2)}</td><td>${t.eDt}</td><td>${t.eP.toFixed(2)}</td>
      <td class="pos">${fmtPct(t.rise)}</td><td class="neg">${fmtPct(t.drop)}</td>
      <td class="${cls}">${(t.prof >= 0 ? "+" : "") + t.prof.toFixed(2)}</td>
      <td class="${cls}">${fmtPct(t.pct)}</td>
      <td class="td-sx">${sxHitBadge}</td>
      <td class="td-al" style="color:#4f46e5;font-weight:600">${t.volFactor.toFixed(2)}x</td>
      <td class="td-al">${hitBadge}</td>
    </tr>`;
  }).join("");

  if(typeof drawMain === "function") drawMain(sxArr, alArr, viewAnchor);
  if(typeof drawSub === "function") drawSub(trades);
}
