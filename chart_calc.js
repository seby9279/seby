const CHART_COLS_LS_KEY = "seasonax_chart_col_order_v1";
const PATTERN_NOTES_LS_KEY = "seasonax_pattern_notes_v1";

function getPatternStorageKey(sym, sDoy, eDoy, cycle){
  return String(sym || "").trim() + "_" + Number(sDoy || 0) + "_" + Number(eDoy || 0) + "_" + String(cycle || "all");
}

function getAllPatternNotesMap(){
  try{
    return JSON.parse(localStorage.getItem(PATTERN_NOTES_LS_KEY) || "{}") || {};
  }catch(e){
    return {};
  }
}

function getNoteForPattern(sym, sDoy, eDoy, cycle){
  const map = getAllPatternNotesMap();
  const key = getPatternStorageKey(sym, sDoy, eDoy, cycle);
  return map[key] || "";
}

function saveNoteForPattern(sym, sDoy, eDoy, cycle, note){
  const map = getAllPatternNotesMap();
  const key = getPatternStorageKey(sym, sDoy, eDoy, cycle);
  const clean = String(note || "");
  if(clean.trim()){
    map[key] = clean;
  } else {
    delete map[key];
  }
  try{
    localStorage.setItem(PATTERN_NOTES_LS_KEY, JSON.stringify(map));
  }catch(e){}
}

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
