const PRIORITY_SYMS = ["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","BRK.B","LLY","AVGO","JPM","V","UNH","XOM","MA","COST","HD","PG","JNJ","WMT","NFLX","BAC","CRM","ORCL","CVX","AMD","KO","PEP","MRK","TMO","ADBE","ACN","MCD","DIS","ABT","CSCO","WFC","INTC","QCOM","IBM","CAT","GE","VZ","AMGN","TXN","PM","NEE","UNP","RTX","SPGI","HON","LOW","INTU","COP","BKNG","AXP","SYK","BLK","T","ELV","PFE","DE","LMT","BA","GS","MDT","ADI","C","TJX","VRTX","GILD","MMC","CB","SBUX","ADP","AMT","CI","BMY","REGN","MO","SO","ZTS","BSX","DUK","BDX","SLB","CME","EOG","ITW","CL","NOC","MU","PYPL","AON","SNPS","CDNS","SHW","ICE","CSX","MCK"];

function getScreenerUniverse(){
  const mkt = document.getElementById("scrMarket").value;
  if(mkt === "cached"){
    const keys = Object.keys(st.cache).filter(k => isCacheFresh(k));
    if(keys.length) return keys.map(s => { const f = SP500_ALL.find(x=>x.s===s); return f || {s, n:s, sec:"Cached"}; });
  }
  let list = [...SP500_ALL];
  if(mkt === "top50") list = list.filter(x => PRIORITY_SYMS.slice(0,50).includes(x.s));
  else if(mkt === "tech") list = list.filter(x => x.sec === "Information Technology");
  else if(mkt === "fin")  list = list.filter(x => x.sec === "Financials");
  else if(mkt === "hc")   list = list.filter(x => x.sec === "Health Care");
  else if(mkt === "cons") list = list.filter(x => x.sec.includes("Consumer"));
  else if(mkt === "ind")  list = list.filter(x => x.sec === "Industrials" || x.sec === "Energy");

  const prioSet = new Set(PRIORITY_SYMS);
  const top = PRIORITY_SYMS.map(s => list.find(x => x.s === s)).filter(Boolean);
  const rest = list.filter(x => !prioSet.has(x.s));
  return [...top, ...rest];
}

function toggleScreenerScan(){
  if(st.scrScanning){
    st.scrStopFlag = true;
    document.getElementById("btnRunScr").textContent = "Stopping...";
  } else {
    runScreener(true);
  }
}

function getActive4YCycles(){
  const enabled = new Set();
  for(let c = 1; c <= 6; c++){
    const el = document.getElementById("scrC" + c);
    if(!el || el.checked) enabled.add(c);
  }
  return enabled;
}

// Formula unificată 1:1 cu chart_calc.js + filtrare pe ciclurile C1(4Y)-C6(24Y)
function calcAlphaMetricsForSymbol(pack, yrsList, sDoy, eDoy, dir, recMode, volMode){
  const sign = dir === "long" ? 1 : -1;
  const activeCycles = getActive4YCycles();
  const maxYr = yrsList[yrsList.length - 1] || 2026;
  const trades = [];

  yrsList.forEach(yr => {
    // Determinăm cărui bloc de 4 ani aparține anul (C1 = ultimii 4 ani, C2 = 5-8 ani etc.)
    const cycIdx = Math.floor((maxYr - yr) / 4) + 1;
    if(cycIdx <= 6 && !activeCycles.has(cycIdx)) return;

    const arr = pack.byYr[yr];
    if(!arr) return;
    const sPt = arr.find(p => p.doy >= sDoy);
    if(!sPt) return;

    let ePt = null, sub = [];
    if(eDoy >= sDoy){
      sub = arr.filter(p => p.doy >= sDoy && p.doy <= eDoy);
      ePt = sub[sub.length - 1];
    } else {
      const nextArr = pack.byYr[yr + 1];
      if(!nextArr) return;
      sub = [...arr.filter(p => p.doy >= sDoy), ...nextArr.filter(p => p.doy <= eDoy)];
      ePt = sub[sub.length - 1];
    }
    if(!ePt || sub.length < 2) return;

    const rawPct = ((ePt.c - sPt.c) / sPt.c) * 100 * sign;
    trades.push({ yr, pct: rawPct });
  });

  const totalYrs = trades.length;
  if(!totalYrs) return { quantRet: 0, volFactor: 1, rOdds: 0, cyWins: 0, cyCnt: 0 };

  const decayRate = totalYrs <= 8 ? 0.35 : 0.08;
  trades.forEach((t, idx) => {
    t.wRec = (recMode !== "off") ? Math.exp(-decayRate * (totalYrs - 1 - idx)) : 1.0;
  });

  const absMoves = trades.map(t => Math.abs(t.pct)).filter(v => v > 0.01);
  const meanMove = absMoves.length ? absMoves.reduce((a, b) => a + b, 0) / absMoves.length : 1;

  trades.forEach((t, idx) => {
    const age = totalYrs - 1 - idx;
    const ratio = meanMove > 0 ? Math.abs(t.pct) / meanMove : 1;
    const clampedRatio = Math.max(0.55, Math.min(1.65, ratio));
    const decayWeight = Math.exp(-0.18 * age);
    t.volFactor = volMode === "on" ? (1.0 + (clampedRatio - 1.0) * decayWeight) : 1.0;
    t.quantPct = t.pct * t.volFactor;
  });

  const wSumTotal = trades.reduce((a, b) => a + b.wRec, 0);
  const quantRet = wSumTotal > 0
    ? trades.reduce((a, b) => a + b.quantPct * b.wRec, 0) / wSumTotal
    : 0;
  const avgVolFactor = trades.reduce((a, b) => a + b.volFactor, 0) / totalYrs;

  const winTrades = trades.filter(t => t.quantPct > 0);
  const wPos = winTrades.reduce((a, b) => a + b.wRec, 0);
  const rawProb = wSumTotal > 0 ? (wPos / wSumTotal) * 100 : 0;
  const rOdds = ((rawProb * totalYrs + 50 * 2) / (totalYrs + 2));

  return { quantRet, volFactor: avgVolFactor, rOdds, cyWins: winTrades.length, cyCnt: totalYrs };
}

function evaluateSymbol(item, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir){
  const validYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y].length >= 140).sort((a,b)=>a-b);
  let sliceYrs = validYrs.slice(-yrsCount);
  if(cycle && cycle !== "all") sliceYrs = sliceYrs.filter(y => matchesElectionCycle(y, cycle));
  if(sliceYrs.length < 2) return null;

  const sign = dir === "long" ? 1 : -1;
  const yrDaily = sliceYrs.map(yr => {
    const arr = pack.byYr[yr];
    const dArr = new Float64Array(365);
    let ptr = 0, lastC = arr[0].c;
    for(let d=0; d<365; d++){
      while(ptr < arr.length && arr[ptr].doy <= d){ lastC = arr[ptr].c; ptr++; }
      dArr[d] = lastC;
    }
    return dArr;
  });
  const yrNextDaily = sliceYrs.map(yr => {
    const arr = pack.byYr[yr+1];
    if(!arr || arr.length < 10) return null;
    const dArr = new Float64Array(365);
    let ptr = 0, lastC = arr[0].c;
    for(let d=0; d<365; d++){
      while(ptr < arr.length && arr[ptr].doy <= d){ lastC = arr[ptr].c; ptr++; }
      dArr[d] = lastC;
    }
    return dArr;
  });

  let best = null;
  for(let shift = -3; shift <= 3; shift++){
    const sDoy = (baseSDoy + shift + 365) % 365;
    for(let dur = minD; dur <= maxD; dur++){
      const eDoy = (sDoy + dur) % 365;
      const wraps = eDoy < sDoy;
      let sum = 0, wins = 0, cnt = 0;

      for(let i=0; i<sliceYrs.length; i++){
        const p0 = yrDaily[i][sDoy];
        let p1 = 0;
        if(!wraps) p1 = yrDaily[i][eDoy];
        else if(yrNextDaily[i]) p1 = yrNextDaily[i][eDoy];
        else continue;

        if(p0 > 0 && p1 > 0){
          const ret = ((p1 - p0) / p0) * 100 * sign;
          sum += ret;
          if(ret > 0) wins++;
          cnt++;
        }
      }
      if(cnt < 2) continue;
      const avgRet = sum / cnt;
      const winPct = (wins / cnt) * 100;
      const score = avgRet * Math.pow(winPct / 100, 1.5);
      if(!best || score > best.score){
        best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, yrsUsed: sliceYrs };
      }
    }
  }
  if(!best) return null;

  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";
  const alpha = calcAlphaMetricsForSymbol(pack, best.yrsUsed, best.sDoy, best.eDoy, dir, recMode, volMode);

  const annRet = (Math.pow(Math.max(0.01, 1 + best.avgRet/100), 365 / Math.max(1, best.dur)) - 1) * 100;
  return {
    sym: item.s, name: item.n, sec: item.sec,
    sDoy: best.sDoy, eDoy: best.eDoy,
    sStr: doyToStr(best.sDoy), eStr: doyToStr(best.eDoy),
    days: best.dur, months: best.dur / 30.4375,
    avgRet: best.avgRet, annRet,
    winPct: best.winPct, wins: best.wins, cnt: best.cnt,
    dir, yrsCount, cycle,
    quantRet: alpha.quantRet, volFactor: alpha.volFactor, rOdds: alpha.rOdds,
    cyWins: alpha.cyWins, cyCnt: alpha.cyCnt
  };
}

async function runScreener(fetchMissing){
  if(st.dbReady) await st.dbReady;
  if(st.scrScanning) return;
  st.scrScanning = true;
  st.scrStopFlag = false;
  st.scrPage = 1;

  const btn = document.getElementById("btnRunScr");
  const progBar = document.getElementById("scrProgBar");
  const progFill = document.getElementById("scrProgFill");
  const badge = document.getElementById("statusBadge");

  const sdVal = document.getElementById("scrStartDate").value || "2026-12-24";
  const parts = sdVal.split("-").map(Number);
  const baseSDoy = dateToDoy(parts[0]||2026, parts[1]||12, parts[2]||24);
  const [minD, maxD] = document.getElementById("scrDays").value.split("-").map(Number);
  const yrsCount = parseInt(document.getElementById("scrYears").value, 10);
  const cycle = document.getElementById("scrCycle").value;
  const dir = document.querySelector("input[name='scrDir']:checked").value;

  const universe = getScreenerUniverse();
  const cachedItems = universe.filter(it => hasAnyCache(it.s));
  const missingItems = fetchMissing ? universe.filter(it => !hasAnyCache(it.s)) : [];

  if(!fetchMissing && cachedItems.length === 0){
    st.scrScanning = false;
    badge.style.background = "#fef3c7"; badge.style.color = "#92400e";
    badge.textContent = "⚠️ Apasă 'Load DB' sau 'Scan Market' pentru a încărca companiile.";
    renderScreenerTable();
    return;
  }

  st.scrResults = [];
  for(let i=0; i<cachedItems.length; i++){
    const it = cachedItems[i];
    const res = evaluateSymbol(it, st.cache[it.s], baseSDoy, minD, maxD, yrsCount, cycle, dir);
    if(res) st.scrResults.push(res);
  }
  renderScreenerTable();

  if(!fetchMissing || missingItems.length === 0){
    st.scrScanning = false;
    btn.textContent = "Scan Market";
    btn.style.background = "#009bb0";
    progBar.style.display = "none";
    badge.style.background = "#dcfce7"; badge.style.color = "#166534";
    badge.textContent = "✅ Screener: " + st.scrResults.length + " pattern-uri calculate instant din DB";
    return;
  }

  btn.textContent = "⏹ Stop Scan";
  btn.style.background = "#e0483e";
  progBar.style.display = "block";
  progFill.style.width = "0%";

  let done = 0;
  const totalMissing = missingItems.length;
  for(let i=0; i<totalMissing; i++){
    if(st.scrStopFlag) break;
    const it = missingItems[i];
    try{
      badge.style.background = "#e0f2fe"; badge.style.color = "#0369a1";
      badge.textContent = `⏳ Descarc (${done+1}/${totalMissing}): ${it.s} • Total: ${st.scrResults.length}`;
      const pack = await fetchSymbolSeries(it.s, false);
      const res = evaluateSymbol(it, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir);
      if(res){
        st.scrResults.push(res);
        renderScreenerTable();
      }
    }catch(e){}
    done++;
    progFill.style.width = Math.round((done / totalMissing) * 100) + "%";
  }

  st.scrScanning = false;
  btn.textContent = "Scan Market";
  btn.style.background = "#009bb0";
  progBar.style.display = "none";
  badge.style.background = "#dcfce7"; badge.style.color = "#166534";
  badge.textContent = `✅ Screener complet (${st.scrResults.length} companii în DB)`;
}
