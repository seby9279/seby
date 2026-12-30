const CHART_COLS_LS_KEY = "seasonax_chart_col_order_v1";

function renderHitBadgeHtml(hitFlag, tgtVal){
  if(hitFlag === null || hitFlag === undefined){
    return '<span style="color:#94a3b8;font-weight:600;font-size:10.5px">—</span>';
  }
  const tgtTxt = fmtPct(tgtVal);
  return hitFlag
    ? '<span style="background:#dcfce7;color:#166534;padding:1px 6px;border-radius:3px;font-weight:700;font-size:10.5px">✅ Hit (' + tgtTxt + ')</span>'
    : '<span style="background:#fee2e2;color:#991b1b;padding:1px 6px;border-radius:3px;font-weight:700;font-size:10.5px">❌ Miss (' + tgtTxt + ')</span>';
}

const CHART_COL_DEFS = [
  {
    id: "sDt", label: "Start date", align: "left", thCls: "", title: "",
    renderCell: (t) => '<td style="text-align:left">' + t.sDt + '</td>'
  },
  {
    id: "sP", label: "Start price", align: "right", thCls: "", title: "",
    renderCell: (t) => '<td>' + fmtPriceVal(t.sP) + '</td>'
  },
  {
    id: "eDt", label: "End date", align: "right", thCls: "", title: "",
    renderCell: (t) => '<td>' + t.eDt + '</td>'
  },
  {
    id: "eP", label: "End price", align: "right", thCls: "", title: "",
    renderCell: (t) => '<td>' + fmtPriceVal(t.eP) + '</td>'
  },
  {
    id: "rise", label: "Max rise", align: "right", thCls: "", title: "",
    renderCell: (t) => '<td class="pos">' + fmtPct(t.rise) + '</td>'
  },
  {
    id: "drop", label: "Max drop", align: "right", thCls: "", title: "",
    renderCell: (t) => '<td class="neg">' + fmtPct(t.drop) + '</td>'
  },
  {
    id: "prof", label: "Profit", align: "right", thCls: "", title: "",
    renderCell: (t) => {
      const cls = t.pct >= 0 ? "pos" : "neg";
      const profStr = (t.prof >= 0 ? "+" : "") + fmtPriceVal(t.prof);
      return '<td class="' + cls + '">' + profStr + '</td>';
    }
  },
  {
    id: "pct", label: "Profit %", align: "right", thCls: "", title: "",
    renderCell: (t) => {
      const cls = t.pct >= 0 ? "pos" : "neg";
      return '<td class="' + cls + '"><b>' + fmtPct(t.pct) + '</b></td>';
    }
  },
  {
    id: "sxHit", label: "SX Hit Target (PiT)", align: "right", thCls: "th-sx",
    title: "Point-in-Time: evaluat strict față de targetul Seasonax calculat din anii anteriori",
    renderCell: (t) => '<td class="td-sx">' + renderHitBadgeHtml(t.sxHitTarget, t.sxHistTarget) + '</td>'
  },
  {
    id: "volFactor", label: "4Y Vol. Factor", align: "right", thCls: "th-al", title: "",
    renderCell: (t) => '<td class="td-al" style="color:#4f46e5;font-weight:600">' + t.volFactor.toFixed(2) + 'x</td>'
  },
  {
    id: "hit4y", label: "4Y Hit Target (PiT)", align: "right", thCls: "th-al",
    title: "Point-in-Time: evaluat strict față de targetul 4Y Alpha calculat din anii anteriori",
    renderCell: (t) => '<td class="td-al">' + renderHitBadgeHtml(t.hitTarget, t.histTarget) + '</td>'
  },
  {
    id: "combHit", label: "Comb. Hit Target (PiT)", align: "right", thCls: "th-cb",
    title: "Point-in-Time: evaluat strict față de Combined Avg Return calculat din anii anteriori",
    renderCell: (t) => '<td class="td-cb">' + renderHitBadgeHtml(t.combHitTarget, t.combHistTarget) + '</td>'
  }
];

function getOrderedChartCols(){
  const defaultIds = CHART_COL_DEFS.map(c => c.id);
  let savedIds = null;
  try{
    savedIds = JSON.parse(localStorage.getItem(CHART_COLS_LS_KEY) || "null");
  }catch(e){}

  if(!Array.isArray(savedIds) || !savedIds.length) return [...CHART_COL_DEFS];

  const byId = {};
  CHART_COL_DEFS.forEach(c => { byId[c.id] = c; });

  const ordered = [];
  const seen = new Set();
  savedIds.forEach(id => {
    if(byId[id] && !seen.has(id)){
      ordered.push(byId[id]);
      seen.add(id);
    }
  });
  defaultIds.forEach(id => {
    if(!seen.has(id)){
      ordered.push(byId[id]);
      seen.add(id);
    }
  });
  return ordered;
}

function saveChartColOrder(ids){
  try{
    localStorage.setItem(CHART_COLS_LS_KEY, JSON.stringify(ids));
  }catch(e){}
}

function resetChartColumns(){
  try{
    localStorage.removeItem(CHART_COLS_LS_KEY);
  }catch(e){}
  if(typeof calc === "function") calc();
}

let draggedChartColId = null;

function onChartColDragStart(e, colId){
  draggedChartColId = colId;
  if(e.dataTransfer){
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", colId);
  }
  if(e.currentTarget) e.currentTarget.style.opacity = "0.45";
}

function onChartColDragEnd(e){
  if(e.currentTarget) e.currentTarget.style.opacity = "1";
  document.querySelectorAll("#chartTHead th").forEach(th => {
    th.style.boxShadow = "";
  });
}

function onChartColDragOver(e){
  e.preventDefault();
  if(e.dataTransfer) e.dataTransfer.dropEffect = "move";
  const th = e.currentTarget;
  if(!th) return;
  const rect = th.getBoundingClientRect();
  const isRightHalf = (e.clientX - rect.left) > (rect.width / 2);
  document.querySelectorAll("#chartTHead th").forEach(el => { el.style.boxShadow = ""; });
  th.style.boxShadow = isRightHalf
    ? "inset -3px 0 0 #009bb0"
    : "inset 3px 0 0 #009bb0";
}

function onChartColDrop(e, targetColId){
  e.preventDefault();
  const srcId = draggedChartColId || (e.dataTransfer ? e.dataTransfer.getData("text/plain") : null);
  draggedChartColId = null;
  document.querySelectorAll("#chartTHead th").forEach(el => { el.style.boxShadow = ""; });
  if(!srcId || srcId === targetColId) return;

  const cols = getOrderedChartCols().map(c => c.id);
  const fromIdx = cols.indexOf(srcId);
  const toIdx = cols.indexOf(targetColId);
  if(fromIdx === -1 || toIdx === -1) return;

  const rect = e.currentTarget.getBoundingClientRect();
  const insertAfter = (e.clientX - rect.left) > (rect.width / 2);

  cols.splice(fromIdx, 1);
  let newToIdx = cols.indexOf(targetColId);
  if(insertAfter) newToIdx += 1;
  cols.splice(newToIdx, 0, srcId);

  saveChartColOrder(cols);
  if(typeof calc === "function") calc();
}

function renderChartTableHeader(cols){
  const thead = document.getElementById("chartTHead");
  if(!thead) return;
  const ths = cols.map(c => {
    const tip = c.title ? (c.title + " • Trage cu mouse-ul pentru a muta coloana") : "Trage cu mouse-ul pentru a muta coloana";
    return '<th class="' + c.thCls + '" draggable="true" ' +
      'ondragstart="onChartColDragStart(event,\'' + c.id + '\')" ' +
      'ondragend="onChartColDragEnd(event)" ' +
      'ondragover="onChartColDragOver(event)" ' +
      'ondrop="onChartColDrop(event,\'' + c.id + '\')" ' +
      'title="' + tip + '" ' +
      'style="text-align:' + c.align + ';cursor:grab;user-select:none">' + c.label + '</th>';
  }).join("");
  thead.innerHTML = '<tr>' + ths + '</tr>';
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
    "ZC=F": "Corn Futures",
    "ZS=F": "Soybeans Futures",
    "ZW=F": "Wheat Futures",
    "BTC/USD": "Bitcoin (BTC)",
    "ETH/USD": "Ethereum (ETH)",
    "XRP/USD": "XRP (XRP)",
    "BNB/USD": "BNB (BNB)",
    "SOL/USD": "Solana (SOL)",
    "DOGE/USD": "Dogecoin (DOGE)",
    "ADA/USD": "Cardano (ADA)",
    "TRX/USD": "TRON (TRX)",
    "AVAX/USD": "Avalanche (AVAX)",
    "LINK/USD": "Chainlink (LINK)",
    "^GSPC": "S&P 500 Index",
    "^DJI": "Dow Jones Industrial Average",
    "^IXIC": "NASDAQ Composite / 100",
    "^GDAXI": "DAX Performance Index",
    "^STOXX50E": "EURO STOXX 50",
    "^FCHI": "CAC 40 Index",
    "^N225": "Nikkei 225 Index",
    "^VIX": "CBOE Volatility Index (VIX)",
    "DX-Y.NYB": "U.S. Dollar Index (DXY)"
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
      ? companyName + " (" + sym + ") - Seasonax Live"
      : sym + " - Seasonax Live";
  }

  if(tPills){
    const pills = [];
    if(item && item.sec) pills.push("Sector: " + item.sec);
    if((sym.includes("/") && !sym.endsWith("/USD")) || sym.startsWith("USD/") || sym === "EUR/USD" || sym === "GBP/USD" || sym === "AUD/USD" || sym === "NZD/USD") pills.push("Asset: Currency (FX)");
    else if(sym.endsWith("=F") || sym === "XAU/USD" || sym === "XAG/USD") pills.push("Asset: Commodity");
    else if(sym.endsWith("/USD")) pills.push("Asset: Crypto");
    else if(sym.startsWith("^") || sym === "DX-Y.NYB") pills.push("Asset: Market Index");
    else if(sym === "SPY" || sym === "QQQ" || sym === "DIA") pills.push("Asset: Index ETF");
    else if(euItem) pills.push("Index: STOXX Europe 600");
    else if(ftseItem) pills.push("Index: FTSE All-World");
    else pills.push("Index: S&P 500");

    const rawExch = (st.exch || "Global • USD").split("•")[0].trim();
    pills.push("Exchange: " + rawExch);
    pills.push("Currency: USD");
    tPills.innerHTML = pills.map(p => '<span class="meta-pill">' + p + '</span>').join("");
  }
}

function getEffectiveYrOffset(){
  return st.scrYrOffset || 0;
}

function fmtPriceVal(v){
  return Math.abs(v) < 10 ? v.toFixed(4) : v.toFixed(2);
}

function extractSeasonaxWindow(yr, sDoy, eDoy){
  const arr = st.byYear[yr];
  if(!arr || !arr.length) return null;
  const sIdx = arr.findIndex(p => p.doy >= sDoy);

  if(eDoy >= sDoy){
    if(sIdx === -1) return null;
    const sPt = arr[sIdx];
    let eIdx = arr.findIndex((p, idx) => idx >= sIdx && p.doy >= eDoy);
    if(eIdx === -1) eIdx = arr.length - 1;
    const sub = arr.slice(sIdx, eIdx + 1);
    if(sub.length < 2) return null;
    return { sPt, ePt: sub[sub.length - 1], sub, endYr: yr };
  } else {
    const nextArr = st.byYear[yr + 1];
    if(!nextArr || !nextArr.length) return null;
    let eIdxNext = nextArr.findIndex(p => p.doy >= eDoy);
    if(eIdxNext === -1) eIdxNext = nextArr.length - 1;

    if(sIdx === -1){
      if(sDoy < 350) return null;
      const sub = nextArr.slice(0, eIdxNext + 1);
      if(sub.length < 2) return null;
      return { sPt: sub[0], ePt: sub[sub.length - 1], sub, endYr: yr + 1 };
    }

    const sPt = arr[sIdx];
    const sub = [...arr.slice(sIdx), ...nextArr.slice(0, eIdxNext + 1)];
    if(sub.length < 2) return null;
    return { sPt, ePt: sub[sub.length - 1], sub, endYr: yr + 1 };
  }
}

function computeMonthlyAndWeekdayStats(yrs){
  const sign = st.dir === "short" ? -1 : 1;
  const monthSums = new Array(12).fill(0);
  const monthCnts = new Array(12).fill(0);
  const dowSums = [0, 0, 0, 0, 0];
  const dowCnts = [0, 0, 0, 0, 0];

  const mStartDoy = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const mEndDoy   = [30, 58, 89, 119, 150, 180, 211, 242, 272, 303, 333, 364];

  yrs.forEach(yr => {
    const arr = st.byYear[yr];
    if(!arr || arr.length < 2) return;

    for(let m = 0; m < 12; m++){
      const sD = mStartDoy[m];
      const eD = mEndDoy[m];
      let sIdx = arr.findIndex(p => p.doy >= sD && p.doy <= eD);
      if(sIdx === -1) continue;
      let eIdx = -1;
      for(let j = arr.length - 1; j >= sIdx; j--){
        if(arr[j].doy <= eD){ eIdx = j; break; }
      }
      if(eIdx > sIdx){
        const p0 = arr[sIdx].c;
        const p1 = arr[eIdx].c;
        if(p0 > 0 && p1 > 0){
          monthSums[m] += ((p1 - p0) / p0) * 100 * sign;
          monthCnts[m]++;
        }
      }
    }

    for(let i = 1; i < arr.length; i++){
      const pPrev = arr[i - 1].c;
      const pCurr = arr[i].c;
      if(pPrev <= 0 || pCurr <= 0) continue;
      const d = new Date(Date.UTC(yr, 0, 1 + arr[i].doy));
      const dow = d.getUTCDay();
      if(dow >= 1 && dow <= 5){
        dowSums[dow - 1] += ((pCurr - pPrev) / pPrev) * 100 * sign;
        dowCnts[dow - 1]++;
      }
    }
  });

  const months = mNames.map((lbl, idx) => ({
    label: lbl,
    mIdx: idx,
    sDoy: mStartDoy[idx],
    eDoy: mEndDoy[idx],
    val: monthCnts[idx] > 0 ? (monthSums[idx] / monthCnts[idx]) : 0
  }));

  const wdLabels = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const weekdays = wdLabels.map((lbl, idx) => ({
    label: lbl,
    val: dowCnts[idx] > 0 ? (dowSums[idx] / dowCnts[idx]) : 0
  }));

  return { months, weekdays };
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

function getLatestPriceForByYr(byYr){
  if(!byYr) return 0;
  const yrs = Object.keys(byYr).map(Number).sort((a, b) => b - a);
  for(let i = 0; i < yrs.length; i++){
    const arr = byYr[yrs[i]];
    if(arr && arr.length > 0) return arr[arr.length - 1].c || 0;
  }
  return 0;
}

function getChartLatestPriceUsd(){
  return getLatestPriceForByYr(st.byYear);
}

function getChartUsdToEurRate(){
  if(typeof hydrateSymbolOnDemand === "function") hydrateSymbolOnDemand("EUR/USD");
  if(st.cache && st.cache["EUR/USD"] && st.cache["EUR/USD"].byYr){
    const rate = getLatestPriceForByYr(st.cache["EUR/USD"].byYr);
    if(rate > 0.5 && rate < 2.5) return 1 / rate;
  }
  return 0.92;
}

function computeUnifiedTargetPrices(lastPriceUsd, combinedAvgPct, dir){
  if(!lastPriceUsd || lastPriceUsd <= 0){
    return { curUsd: 0, curEur: 0, targetUsd: 0, targetEur: 0 };
  }
  const usdToEur = getChartUsdToEurRate();
  const dirMult = (dir === "short") ? (1 - combinedAvgPct / 100) : (1 + combinedAvgPct / 100);
  const targetUsd = Math.max(0, lastPriceUsd * dirMult);
  const targetEur = targetUsd * usdToEur;
  const curEur = lastPriceUsd * usdToEur;
  return {
    curUsd: lastPriceUsd,
    curEur,
    targetUsd,
    targetEur
  };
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

let pat4YSelectedYr = "all";
let pat4YCachedSym = "";
let pat4YCachedExamSpan = 0;
let pat4YCachedList = [];

function setPat4YYearTab(yr){
  pat4YSelectedYr = yr;
  document.querySelectorAll("#pat4yYearTabs .p4y-tab").forEach(btn => {
    btn.classList.toggle("act", String(btn.getAttribute("data-yr")) === String(yr));
  });
  renderNext4YPatterns();
}
function buildMiniBarsSVG(pcts){
  if(!pcts || !pcts.length) return "";
  const W = 270, H = 44, padX = 8, padY = 4;
  const maxAbs = Math.max(2, ...pcts.map(v => Math.abs(v)));
  const zeroY = H * 0.68;
  const topSpace = zeroY - padY;
  const botSpace = H - zeroY - padY;
  const n = pcts.length;
  const slotW = (W - padX * 2) / n;
  const barW = Math.max(4, Math.min(20, slotW * 0.68));

  let rects = '<line x1="' + padX + '" y1="' + zeroY.toFixed(1) + '" x2="' + (W - padX) + '" y2="' + zeroY.toFixed(1) + '" stroke="#e2e8f0" stroke-width="1"/>';
  pcts.forEach((v, idx) => {
    const cx = padX + (idx + 0.5) * slotW;
    const x = (cx - barW / 2).toFixed(1);
    if(v >= 0){
      const h = Math.max(1.5, (v / maxAbs) * topSpace);
      const y = (zeroY - h).toFixed(1);
      rects += '<rect x="' + x + '" y="' + y + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="#1da1b8" rx="0.8"/>';
    } else {
      const h = Math.max(1.5, (Math.abs(v) / maxAbs) * botSpace);
      rects += '<rect x="' + x + '" y="' + zeroY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="#e0483e" rx="0.8"/>';
    }
  });
  return '<svg width="100%" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="display:block">' + rects + '</svg>';
}

function computeNext4YPatterns(){
  if(!st.availYrs || st.availYrs.length < 2) return [];
  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";

  const now = new Date();
  const curYear = now.getFullYear();
  const todayDoy = dateToDoy(curYear, now.getMonth() + 1, now.getDate());

  const examSpan = (st.chartExamYears && st.chartExamYears < 99) ? st.chartExamYears : st.availYrs.length;

  const futureYears = [curYear, curYear + 1, curYear + 2, curYear + 3];
  const cycNames = { 0: "Election", 1: "Post-Elec", 2: "Midterm", 3: "Pre-Elec" };
  const results = [];

  futureYears.forEach(fYr => {
    const mod = fYr % 4;
    const baseYrs = st.availYrs.slice(-examSpan).filter(y => (y % 4) === mod);
    if(baseYrs.length < 2) return;

    const minStartDoy = (fYr === curYear) ? todayDoy : 0;

    ["long", "short"].forEach(dir => {
      const sign = dir === "long" ? 1 : -1;
      const candidates = [];

      for(let sDoy = minStartDoy; sDoy < 365; sDoy += 3){
        for(let dur = 14; dur <= 90; dur += 7){
          const eDoy = (sDoy + dur) % 365;
          const trades = [];

          for(let i = 0; i < baseYrs.length; i++){
            const yr = baseYrs[i];
            const win = extractSeasonaxWindow(yr, sDoy, eDoy);
            if(!win) continue;
            const { sPt, ePt, sub } = win;
            const pct = ((ePt.c - sPt.c) / sPt.c) * 100 * sign;
            let rise = 0;
            for(let j = 0; j < sub.length; j++){
              const mv = ((sub[j].c - sPt.c) / sPt.c) * 100 * sign;
              if(mv > rise) rise = mv;
            }
            trades.push({ yr, pct, rise });
          }

          if(trades.length < 2) continue;
          const wins = trades.filter(t => t.pct > 0).length;
          const winPct = (wins / trades.length) * 100;
          if(winPct < 55) continue;

          const avgRet = trades.reduce((a, b) => a + b.pct, 0) / trades.length;
          if(avgRet <= 0.5) continue;

          const { qAvgPct } = compute4YAlphaFromSlice(trades, recMode, volMode);
          const avgTarget = (avgRet + qAvgPct) / 2;
          const score = avgTarget * Math.pow(winPct / 100, 1.5);

          candidates.push({
            fYr,
            cycLabel: cycNames[mod],
            dir,
            sDoy,
            eDoy,
            dur,
            sStr: doyToStr(sDoy),
            eStr: doyToStr(eDoy),
            avgRet,
            qAvgPct,
            avgTarget,
            winPct,
            wins,
            cnt: trades.length,
            pcts: trades.map(t => t.pct),
            yrsUsed: trades.map(t => t.yr),
            score
          });
        }
      }

      candidates.sort((a, b) => b.score - a.score);
      const picked = [];
      for(let c of candidates){
        const overlaps = picked.some(p => {
          const d1 = Math.abs(p.sDoy - c.sDoy);
          const wrapDist = Math.min(d1, 365 - d1);
          return wrapDist < 18;
        });
        if(!overlaps){
          picked.push(c);
          if(picked.length >= 8) break;
        }
      }
      results.push(...picked);
    });
  });

  return results.sort((a, b) => {
    if(a.fYr !== b.fYr) return a.fYr - b.fYr;
    return a.sDoy - b.sDoy;
  });
}

function applyPat4YItem(idx){
  const item = pat4YCachedList[idx];
  if(!item) return;
  st.scrYrOffset = 0;
  st.sDoy = item.sDoy;
  st.eDoy = item.eDoy;
  st.dir = item.dir;
  st.noSelection = false;
  st.viewStartDoy = 0;
  st.selectedYrs = new Set(item.yrsUsed);
  st.activeChartCycle = ["elec", "post", "mid", "pre"][item.fYr % 4];

  if(typeof updB === "function") updB();
  const bY = document.getElementById("bY");
  if(bY) bY.textContent = st.selectedYrs.size + " years (" + st.activeChartCycle + ") ▾";
  if(typeof renderYearCheckboxes === "function") renderYearCheckboxes();
  calc();
}

function selectMonthFromOverview(mIdx){
  const mStartDoy = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const mEndDoy   = [30, 58, 89, 119, 150, 180, 211, 242, 272, 303, 333, 364];
  st.noSelection = false;
  st.sDoy = mStartDoy[mIdx] || 0;
  st.eDoy = mEndDoy[mIdx] || 30;
  calc();
}

function renderNext4YPatterns(){
  const box = document.getElementById("pat4yList");
  if(!box) return;

  const curSpan = st.chartExamYears || 99;
  if(pat4YCachedSym !== st.sym || pat4YCachedExamSpan !== curSpan){
    pat4YCachedSym = st.sym;
    pat4YCachedExamSpan = curSpan;
    pat4YCachedList = computeNext4YPatterns();
  }

  const dirFilter = document.getElementById("pat4yDirFilter")?.value || "long";
  const filtered = pat4YCachedList
    .map((item, origIdx) => ({ ...item, origIdx }))
    .filter(item => {
      const yrOk = (pat4YSelectedYr === "all") || (Number(item.fYr) === Number(pat4YSelectedYr));
      const dirOk = (dirFilter === "both") || (item.dir === dirFilter);
      return yrOk && dirOk;
    });

  if(!filtered.length){
    box.innerHTML = '<div style="padding:14px;text-align:center;color:#64748b;font-size:11px">Nu s-au găsit pattern-uri viitoare (≤ 3 luni) cu Win ≥ 55% pentru acest an.</div>';
    return;
  }

  box.innerHTML = filtered.map(item => {
    const isAct = !st.noSelection && (st.sDoy === item.sDoy && st.eDoy === item.eDoy && st.dir === item.dir);
    const dirTag = item.dir === "long"
      ? '<span style="color:#009bb0;font-weight:800">▲ BUY</span>'
      : '<span style="color:#e0483e;font-weight:800">▼ SELL</span>';
    const retCol = item.avgTarget >= 0 ? "#009bb0" : "#e0483e";

    return '<div class="pat4y-item' + (isAct ? " active-pat" : "") + '" onclick="applyPat4YItem(' + item.origIdx + ')" title="Click pentru a încărca acest pattern în grafic">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;margin-bottom:2px">' +
        '<span style="background:#eef2ff;color:#3730a3;font-weight:800;padding:1px 5px;border-radius:3px">' + item.fYr + ' • ' + item.cycLabel + '</span>' +
        dirTag +
        '<span style="color:#64748b;font-weight:600">' + item.dur + 'd (' + (item.dur/30.4).toFixed(1) + 'm)</span>' +
      '</div>' +
      buildMiniBarsSVG(item.pcts) +
      '<div class="pat4y-date">' + item.sStr + ' – ' + item.eStr + '</div>' +
      '<div class="pat4y-meta">' +
        '<span>Avg: <b style="color:' + retCol + '">' + fmtPct(item.avgRet) + '</b></span>' +
        '<span>4Y: <b style="color:#4f46e5">' + fmtPct(item.qAvgPct) + '</b></span>' +
        '<span>Win: <b>' + Math.round(item.winPct) + '%</b> (' + item.wins + '/' + item.cnt + ')</span>' +
      '</div>' +
    '</div>';
  }).join("");
}

function calc(){
  if(!st.availYrs || !st.availYrs.length) return;
  const yrs = [...st.selectedYrs].sort((a, b) => a - b);

  if(st._initJan1Sym !== st.sym){
    st._initJan1Sym = st.sym;
    if(st.viewStartDoy === undefined || st.viewStartDoy === null){
      st.viewStartDoy = 0;
    }
  }
  const viewAnchor = (st.viewStartDoy !== undefined && st.viewStartDoy !== null) ? st.viewStartDoy : 0;
  const yrOffset = getEffectiveYrOffset();

  syncActiveElectionCycleUI(yrs);
  renderCompanyHeader(st.sym);

  const isDeselected = !!st.noSelection || (st.sDoy === st.eDoy);

  const durDays = ((st.eDoy - st.sDoy + 365) % 365) + 1;
  const durMonths = (durDays / 30.4375).toFixed(1) + "m";
  const rangeTxt = isDeselected
    ? "01 Jan – 31 Dec (12.0m)"
    : (doyToStr(st.sDoy) + " – " + doyToStr(st.eDoy) + " (" + durMonths + ")");
  document.getElementById("wLbl").textContent = rangeTxt;
  document.getElementById("sW").textContent = rangeTxt + " ▾";

  const dispFirstYr = (yrs[0] || 0) + yrOffset;
  const dispLastYr = (yrs[yrs.length - 1] || 0) + yrOffset;
  document.getElementById("cSub").textContent = "Seasonal trend of " + st.sym + " over " + yrs.length + " years (" + dispFirstYr + " – " + dispLastYr + ")";

  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";

  const effectiveYrs = yrs.map(y => y + yrOffset);
  const { sxArr, alArr } = buildContinuous365Series(effectiveYrs, viewAnchor, recMode, volMode);

  const effSDoy = isDeselected ? 0 : st.sDoy;
  const effEDoy = isDeselected ? 364 : st.eDoy;

  const trades = [];
  const totalYrs = yrs.length;

  yrs.forEach((baseYr, yrIdx) => {
    const yr = baseYr + yrOffset;
    const win = extractSeasonaxWindow(yr, effSDoy, effEDoy);
    if(!win) return;
    const { sPt, ePt, sub, endYr } = win;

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
  const avgPct = n ? pcts.reduce((a, b) => a + b, 0) / n : 0;
  const winRate = n ? (wins.length / n) * 100 : 0;

  const wSumTotal = trades.reduce((a, b) => a + b.wRec, 0);
  const weightedRealAvg = wSumTotal > 0 ? trades.reduce((a, b) => a + b.pct * b.wRec, 0) / wSumTotal : 0;
  const qAvgPct = weightedRealAvg * avgVolFactor;
  const combinedAvgPct = (avgPct + qAvgPct) / 2;

  let hitCount4y = 0;
  let hitCountSx = 0;
  let hitCountComb = 0;
  let evalCount = 0;

  trades.forEach((t, idx) => {
    if(idx === 0){
      t.histTarget = null;
      t.hitTarget = null;
      t.sxHistTarget = null;
      t.sxHitTarget = null;
      t.combHistTarget = null;
      t.combHitTarget = null;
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

    const pastCombAvgPct = (pastSxAvgPct + pastQAvgPct) / 2;
    const pastCombTargetLevel = pastCombAvgPct * 0.75;
    const hitComb = pastCombTargetLevel >= 0
      ? (t.rise >= pastCombTargetLevel || t.pct >= pastCombTargetLevel)
      : (t.pct >= pastCombTargetLevel);

    t.sxHistTarget = pastSxTargetLevel;
    t.sxHitTarget = hitSx;
    t.histTarget = pastTargetLevel;
    t.hitTarget = hit4y;
    t.combHistTarget = pastCombTargetLevel;
    t.combHitTarget = hitComb;

    evalCount++;
    if(hitSx) hitCountSx++;
    if(hit4y) hitCount4y++;
    if(hitComb) hitCountComb++;
  });

  const wPos = trades.filter(t => t.pct > 0).reduce((a, b) => a + b.wRec, 0);
  const rawProb = wSumTotal > 0 ? (wPos / wSumTotal) * 100 : 0;
  const realOdds = n > 0 ? ((rawProb * n + 50 * 2) / (n + 2)) : 0;

  const setTxt = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };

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
  setTxt("recSxProb", "Win: " + Math.round(winRate) + "% • Hit: " + hitCountSx + "/" + evalCount);

  const a4PctEl = document.getElementById("rec4yPct");
  if(a4PctEl){
    a4PctEl.textContent = fmtPct(qAvgPct);
    a4PctEl.style.color = qAvgPct >= 0 ? "#4f46e5" : "#e0483e";
  }
  setTxt("rec4yProb", "Odds: " + Math.round(realOdds) + "% • Hit: " + hitCount4y + "/" + evalCount);

  const lastPriceUsd = getChartLatestPriceUsd();
  const { curUsd, curEur, targetUsd, targetEur } = computeUnifiedTargetPrices(lastPriceUsd, combinedAvgPct, st.dir);

  const combPctEl = document.getElementById("recAvgPct");
  if(combPctEl){
    combPctEl.textContent = targetUsd > 0
      ? (fmtPct(combinedAvgPct) + " / " + fmtPriceVal(targetUsd) + " $ / " + fmtPriceVal(targetEur) + " €")
      : fmtPct(combinedAvgPct);
    combPctEl.style.color = combinedAvgPct >= 0 ? "#0f766e" : "#e0483e";
  }
  const combProb = Math.round((winRate + realOdds) / 2);
  setTxt(
    "recAvgProb",
    "Prob: " + combProb + "% • Hit: " + hitCountComb + "/" + evalCount + " • " + n + " Trades" +
    (curUsd > 0 ? (" • Azi: " + fmtPriceVal(curUsd) + " $ / " + fmtPriceVal(curEur) + " €") : "")
  );

  const chartCols = getOrderedChartCols();
  renderChartTableHeader(chartCols);

  document.getElementById("tB").innerHTML = trades.map(t => {
    const cellsHtml = chartCols.map(c => c.renderCell(t)).join("");
    return '<tr>' + cellsHtml + '</tr>';
  }).join("");

  renderNext4YPatterns();
  if(typeof drawMain === "function") drawMain(sxArr, alArr, viewAnchor);
  if(isDeselected){
    const overviewStats = computeMonthlyAndWeekdayStats(effectiveYrs);
    if(typeof drawOverviewBars === "function") drawOverviewBars(overviewStats);
  } else {
    if(typeof drawSub === "function") drawSub(trades);
  }
  if(typeof updateChartFavButtonUI === "function") updateChartFavButtonUI();
}

function getCurrentChartFavoriteWindow(){
  const isDeselected = !!st.noSelection || (st.sDoy === st.eDoy);
  const sDoy = isDeselected ? 0 : st.sDoy;
  const eDoy = isDeselected ? 364 : st.eDoy;
  const cycle = st.activeChartCycle || "all";
  const yrsCount = st.chartExamYears || parseInt(document.getElementById("chartExamYears")?.value || "40", 10);
  return { sDoy, eDoy, cycle, yrsCount };
}

function findMatchingFavoritePatternIndex(favs, sym, sDoy, eDoy, cycle){
  if(!Array.isArray(favs)) return -1;
  return favs.findIndex(f =>
    f &&
    f.sym === sym &&
    Number(f.sDoy) === Number(sDoy) &&
    Number(f.eDoy) === Number(eDoy) &&
    String(f.cycle || "all") === String(cycle || "all")
  );
}

function updateChartFavButtonUI(){
  const btn = document.getElementById("btnChartFav");
  const cmtInp = document.getElementById("chartFavCommentInp");
  if(typeof st === "undefined" || !st.sym) return;

  const favs = (typeof getScreenerFavorites === "function") ? getScreenerFavorites() : [];
  const { sDoy, eDoy, cycle } = getCurrentChartFavoriteWindow();
  const matchIdx = findMatchingFavoritePatternIndex(favs, st.sym, sDoy, eDoy, cycle);

  if(cmtInp && document.activeElement !== cmtInp){
    const favItem = matchIdx !== -1 ? favs[matchIdx] : favs.find(f => f.sym === st.sym);
    const note = (favItem && favItem.comment) ? favItem.comment : ((typeof getScreenerNoteForSym === "function") ? getScreenerNoteForSym(st.sym) : "");
    cmtInp.value = note || "";
  }

  if(!btn) return;
  if(matchIdx !== -1){
    btn.textContent = "★ Pattern salvat";
    btn.style.background = "#fef3c7";
    btn.style.color = "#92400e";
    btn.style.borderColor = "#fcd34d";
    btn.title = "Acest pattern (" + doyToStr(sDoy) + " – " + doyToStr(eDoy) + ") este salvat. Click pentru a-l șterge.";
  } else {
    const symCount = favs.filter(f => f && f.sym === st.sym).length;
    btn.textContent = symCount > 0 ? ("⭐ +Fav (" + symCount + " salvate)") : "⭐ +Fav";
    btn.style.background = "#fff";
    btn.style.color = "#b45309";
    btn.style.borderColor = "#fde68a";
    btn.title = "Adaugă pattern-ul curent (" + doyToStr(sDoy) + " – " + doyToStr(eDoy) + ") în Lista Favorite";
  }
}

function saveCurrentChartComment(val){
  if(typeof st === "undefined" || !st.sym) return;
  const cleanVal = String(val || "");
  if(typeof saveScreenerNoteForSym === "function") saveScreenerNoteForSym(st.sym, cleanVal);
  if(typeof updateFavoriteComment === "function") updateFavoriteComment(st.sym, cleanVal);
  if(typeof renderScreenerTable === "function") renderScreenerTable();
}

function toggleCurrentChartFavorite(){
  if(typeof st === "undefined" || !st.sym) return;
  if(typeof getScreenerFavorites !== "function" || typeof saveScreenerFavorites !== "function") return;

  const favs = getScreenerFavorites();
  const { sDoy, eDoy, cycle, yrsCount } = getCurrentChartFavoriteWindow();
  const existingIdx = findMatchingFavoritePatternIndex(favs, st.sym, sDoy, eDoy, cycle);

  if(existingIdx !== -1){
    favs.splice(existingIdx, 1);
    saveScreenerFavorites(favs);
    if(typeof renderScreenerTable === "function") renderScreenerTable();
    updateChartFavButtonUI();
    const badge = document.getElementById("statusBadge");
    if(badge){
      badge.style.background = "#f1f5f9";
      badge.style.color = "#475569";
      badge.textContent = "✕ Pattern-ul " + st.sym + " (" + doyToStr(sDoy) + " – " + doyToStr(eDoy) + ") a fost eliminat din Favorite.";
    }
    return;
  }

  const dur = ((eDoy - sDoy + 365) % 365) || 1;

  const spItem = (typeof SP500_ALL !== "undefined") ? SP500_ALL.find(x => x.s === st.sym) : null;
  const euItem = (typeof STOXX_EU600_ALL !== "undefined") ? STOXX_EU600_ALL.find(x => x.s === st.sym) : null;
  const ftseItem = (typeof FTSE_INTL_LEADERS !== "undefined") ? FTSE_INTL_LEADERS.find(x => x.s === st.sym) : null;
  const metaItem = spItem || euItem || ftseItem || { s: st.sym, n: document.getElementById("tN")?.textContent?.trim() || st.sym, sec: "" };

  let favObj = null;
  if(typeof evaluateSymbol === "function" && st.cache && st.cache[st.sym]){
    const todayIso = new Date().toISOString().slice(0, 10);
    favObj = evaluateSymbol(metaItem, st.cache[st.sym], sDoy, dur, dur, yrsCount, cycle, "long", todayIso, 0);
  }

  if(!favObj){
    const trades = Array.isArray(st.rows) ? st.rows : [];
    const n = trades.length;
    const wins = trades.filter(t => t.pct > 0).length;
    const avgRet = n ? trades.reduce((a, b) => a + b.pct, 0) / n : 0;
    const winPct = n ? (wins / n) * 100 : 0;
    const recMode = document.getElementById("scrAcRec")?.value || "auto";
    const volMode = document.getElementById("scrAcVol")?.value || "on";
    const alpha = (typeof calcAlphaMetricsFromTrades === "function")
      ? calcAlphaMetricsFromTrades(trades, recMode, volMode)
      : { quantRet: avgRet, volFactor: 1, rOdds: winPct, sxHitRate: 0, qHitRate: 0, qHitHits: 0, combHits: 0, hitTotal: Math.max(0, n - 1), cyWins: wins, cyCnt: n };
    const avgTarget = (avgRet + alpha.quantRet) / 2;
    const lastPriceUsd = getChartLatestPriceUsd();
    const tp = computeUnifiedTargetPrices(lastPriceUsd, avgTarget, "long");

    let worstDropPct = 0, sumDropPct = 0;
    trades.forEach(t => {
      const dAbs = Math.abs(Math.min(0, t.drop || 0));
      if(dAbs > worstDropPct) worstDropPct = dAbs;
      sumDropPct += dAbs;
    });

    favObj = {
      sym: st.sym,
      name: metaItem.n || st.sym,
      sec: metaItem.sec || "",
      marketCapB: typeof getSymbolMarketCap === "function" ? getSymbolMarketCap(st.sym) : 0,
      availYrsCount: (st.availYrs || []).length,
      sDoy,
      eDoy,
      sStr: doyToStr(sDoy),
      eStr: doyToStr(eDoy),
      days: dur,
      months: dur / 30.4375,
      avgRet,
      annRet: (Math.pow(Math.max(0.01, 1 + avgRet / 100), 365 / Math.max(1, dur)) - 1) * 100,
      winPct,
      wins,
      cnt: n,
      dir: "long",
      yrsCount,
      cycle,
      yrOffset: st.scrYrOffset || 0,
      refDate: new Date().toISOString().slice(0, 10),
      quantRet: alpha.quantRet,
      avgTarget,
      worstDropPct,
      avgDropPct: n > 0 ? (sumDropPct / n) : 0,
      targetPriceUsd: tp.targetUsd,
      targetPriceEur: tp.targetEur,
      lastPriceUsd: tp.curUsd,
      lastPriceEur: tp.curEur,
      volFactor: alpha.volFactor,
      rOdds: alpha.rOdds,
      sxHitRate: alpha.sxHitRate,
      qHitRate: alpha.qHitRate,
      qHitHits: alpha.qHitHits,
      combHits: alpha.combHits,
      qHitTotal: alpha.hitTotal,
      cyWins: alpha.cyWins,
      cyCnt: alpha.cyCnt
    };
  }

  favObj.favKey = st.sym + "_" + sDoy + "_" + eDoy + "_" + cycle;
  const cmtVal = document.getElementById("chartFavCommentInp")?.value || "";
  favObj.comment = cmtVal || ((typeof getScreenerNoteForSym === "function") ? getScreenerNoteForSym(st.sym) : "");
  favObj.addedAt = Date.now();

  if(cmtVal && typeof saveScreenerNoteForSym === "function"){
    saveScreenerNoteForSym(st.sym, cmtVal);
  }

  favs.unshift(favObj);
  saveScreenerFavorites(favs);
  if(typeof renderScreenerTable === "function") renderScreenerTable();
  updateChartFavButtonUI();

  const badge = document.getElementById("statusBadge");
  if(badge){
    badge.style.background = "#fef3c7";
    badge.style.color = "#92400e";
    badge.textContent = "⭐ Pattern " + st.sym + " (" + doyToStr(sDoy) + " – " + doyToStr(eDoy) + ") salvat în Favorite!";
  }
}
