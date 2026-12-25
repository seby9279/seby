const PRIORITY_SYMS = ["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","BRK.B","LLY","AVGO","JPM","V","UNH","XOM","MA","COST","HD","PG","JNJ","WMT","NFLX","BAC","CRM","ORCL","CVX","AMD","KO","PEP","MRK","TMO","ADBE","ACN","MCD","DIS","ABT","CSCO","WFC","INTC","QCOM","IBM","CAT","GE","VZ","AMGN","TXN","PM","NEE","UNP","RTX","SPGI","HON","LOW","INTU","COP","BKNG","AXP","SYK","BLK","T","ELV","PFE","DE","LMT","BA","GS","MDT","ADI","C","TJX","VRTX","GILD","MMC","CB","SBUX","ADP","AMT","CI","BMY","REGN","MO","SO","ZTS","BSX","DUK","BDX","SLB","CME","EOG","ITW","CL","NOC","MU","PYPL","AON","SNPS","CDNS","SHW","ICE","CSX","MCK"];

const FTSE_INTL_LEADERS = [
  { s: "VT",   n: "Vanguard Total World Stock ETF (FTSE All-World)", sec: "FTSE Global ETF" },
  { s: "VXUS", n: "Vanguard Total International Stock ETF (FTSE Ex-US)", sec: "FTSE Global ETF" },
  { s: "VEA",  n: "Vanguard FTSE Developed Markets ETF", sec: "FTSE Developed ETF" },
  { s: "VWO",  n: "Vanguard FTSE Emerging Markets ETF", sec: "FTSE Emerging ETF" },
  { s: "VGK",  n: "Vanguard FTSE Europe ETF", sec: "FTSE Europe ETF" },
  { s: "VPL",  n: "Vanguard FTSE Pacific ETF", sec: "FTSE Pacific ETF" },
  { s: "TSM",  n: "Taiwan Semiconductor Manufacturing (TSMC)", sec: "FTSE Asia Tech" },
  { s: "ASML", n: "ASML Holding N.V. (Netherlands)", sec: "FTSE Europe Tech" },
  { s: "NVO",  n: "Novo Nordisk A/S (Denmark)", sec: "FTSE Europe Health Care" },
  { s: "SAP",  n: "SAP SE (Germany)", sec: "FTSE Europe Tech" },
  { s: "TM",   n: "Toyota Motor Corporation (Japan)", sec: "FTSE Asia Auto" },
  { s: "AZN",  n: "AstraZeneca PLC (UK)", sec: "FTSE Europe Health Care" },
  { s: "SHEL", n: "Shell PLC (UK)", sec: "FTSE Europe Energy" },
  { s: "NVS",  n: "Novartis AG (Switzerland)", sec: "FTSE Europe Health Care" },
  { s: "HSBC", n: "HSBC Holdings PLC (UK)", sec: "FTSE Europe Financials" },
  { s: "BABA", n: "Alibaba Group Holding (China)", sec: "FTSE Emerging Consumer" },
  { s: "TTE",  n: "TotalEnergies SE (France)", sec: "FTSE Europe Energy" },
  { s: "RY",   n: "Royal Bank of Canada (Canada)", sec: "FTSE Canada Financials" },
  { s: "SONY", n: "Sony Group Corporation (Japan)", sec: "FTSE Asia Tech" },
  { s: "UL",   n: "Unilever PLC (UK)", sec: "FTSE Europe Consumer" },
  { s: "SNY",  n: "Sanofi (France)", sec: "FTSE Europe Health Care" },
  { s: "BP",   n: "BP p.l.c. (UK)", sec: "FTSE Europe Energy" },
  { s: "GSK",  n: "GSK plc (UK)", sec: "FTSE Europe Health Care" },
  { s: "RIO",  n: "Rio Tinto Group (UK/Australia)", sec: "FTSE Materials" },
  { s: "BHP",  n: "BHP Group Limited (Australia)", sec: "FTSE Materials" },
  { s: "TD",   n: "Toronto-Dominion Bank (Canada)", sec: "FTSE Canada Financials" },
  { s: "SHOP", n: "Shopify Inc. (Canada)", sec: "FTSE Canada Tech" },
  { s: "MUFG", n: "Mitsubishi UFJ Financial Group (Japan)", sec: "FTSE Asia Financials" },
  { s: "HDB",  n: "HDFC Bank Limited (India)", sec: "FTSE Emerging Financials" },
  { s: "IBN",  n: "ICICI Bank Limited (India)", sec: "FTSE Emerging Financials" },
  { s: "INFY", n: "Infosys Limited (India)", sec: "FTSE Emerging Tech" },
  { s: "PDD",  n: "PDD Holdings Inc. (China)", sec: "FTSE Emerging Consumer" },
  { s: "JD",   n: "JD.com, Inc. (China)", sec: "FTSE Emerging Consumer" },
  { s: "BIDU", n: "Baidu, Inc. (China)", sec: "FTSE Emerging Tech" },
  { s: "MELI", n: "MercadoLibre, Inc. (Latin America)", sec: "FTSE Emerging Consumer" },
  { s: "NU",   n: "Nu Holdings Ltd. (Brazil)", sec: "FTSE Emerging Financials" },
  { s: "VALE", n: "Vale S.A. (Brazil)", sec: "FTSE Emerging Materials" },
  { s: "PBR",  n: "Petroleo Brasileiro - Petrobras (Brazil)", sec: "FTSE Emerging Energy" },
  { s: "UBS",  n: "UBS Group AG (Switzerland)", sec: "FTSE Europe Financials" },
  { s: "ABB",  n: "ABB Ltd (Switzerland)", sec: "FTSE Europe Industrials" },
  { s: "STLA", n: "Stellantis N.V. (Europe)", sec: "FTSE Europe Auto" },
  { s: "RACE", n: "Ferrari N.V. (Italy)", sec: "FTSE Europe Luxury" },
  { s: "SPOT", n: "Spotify Technology S.A. (Sweden)", sec: "FTSE Europe Media" },
  { s: "ARM",  n: "Arm Holdings plc (UK)", sec: "FTSE Europe Tech" },
  { s: "CNQ",  n: "Canadian Natural Resources (Canada)", sec: "FTSE Canada Energy" },
  { s: "ENB",  n: "Enbridge Inc. (Canada)", sec: "FTSE Canada Energy" },
  { s: "CP",   n: "Canadian Pacific Kansas City (Canada)", sec: "FTSE Canada Industrials" },
  { s: "CNI",  n: "Canadian National Railway (Canada)", sec: "FTSE Canada Industrials" },
  { s: "DEO",  n: "Diageo plc (UK)", sec: "FTSE Europe Consumer" },
  { s: "BTI",  n: "British American Tobacco (UK)", sec: "FTSE Europe Consumer" }
];

function getScreenerUniverse(){
  const mkt = document.getElementById("scrMarket").value;
  if(mkt === "cached"){
    const keys = Object.keys(st.cache).filter(k => isCacheFresh(k));
    if(keys.length) return keys.map(s => {
      const f = SP500_ALL.find(x => x.s === s) || FTSE_INTL_LEADERS.find(x => x.s === s);
      return f || { s, n: s, sec: "Cached" };
    });
  }
  if(mkt === "ftse_intl"){
    return [...FTSE_INTL_LEADERS];
  }
  if(mkt === "ftse_all"){
    const seen = new Set(FTSE_INTL_LEADERS.map(x => x.s));
    const usPart = SP500_ALL.filter(x => !seen.has(x.s));
    return [...FTSE_INTL_LEADERS, ...usPart];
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

function extractExactTrades(pack, yrsList, sDoy, eDoy, dir){
  const sign = dir === "long" ? 1 : -1;
  const trades = [];

  yrsList.forEach(yr => {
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

  return trades;
}

function calcAlphaMetricsFromTrades(allTrades, recMode, volMode){
  if(!allTrades.length) return { quantRet: 0, volFactor: 1, rOdds: 0, cyWins: 0, cyCnt: 0 };

  const activeCycles = getActive4YCycles();
  const maxYr = allTrades[allTrades.length - 1].yr;
  const trades = allTrades.filter(t => {
    const cycIdx = Math.floor((maxYr - t.yr) / 4) + 1;
    return !(cycIdx <= 6 && !activeCycles.has(cycIdx));
  }).map(t => ({ ...t }));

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
  });

  const wSumTotal = trades.reduce((a, b) => a + b.wRec, 0);
  const avgVolFactor = wSumTotal > 0
    ? trades.reduce((a, b) => a + b.volFactor * b.wRec, 0) / wSumTotal
    : 1.0;
  const weightedRealAvg = wSumTotal > 0
    ? trades.reduce((a, b) => a + b.pct * b.wRec, 0) / wSumTotal
    : 0;
  const quantRet = weightedRealAvg * avgVolFactor;

  const winTrades = trades.filter(t => t.pct > 0);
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

  let best = null;
  for(let shift = -3; shift <= 3; shift++){
    const sDoy = (baseSDoy + shift + 365) % 365;
    for(let dur = minD; dur <= maxD; dur++){
      const eDoy = (sDoy + dur) % 365;
      const trades = extractExactTrades(pack, sliceYrs, sDoy, eDoy, dir);
      const cnt = trades.length;
      if(cnt < 2) continue;

      let sum = 0, wins = 0;
      for(let i = 0; i < cnt; i++){
        sum += trades[i].pct;
        if(trades[i].pct > 0) wins++;
      }
      const avgRet = sum / cnt;
      const winPct = (wins / cnt) * 100;
      const score = avgRet * Math.pow(winPct / 100, 1.5);
      if(!best || score > best.score){
        best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, trades };
      }
    }
  }
  if(!best) return null;

  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";
  const alpha = calcAlphaMetricsFromTrades(best.trades, recMode, volMode);

  const wLen = ((best.eDoy - best.sDoy + 365) % 365) + 1;
  const annRet = (Math.pow(Math.max(0.01, 1 + best.avgRet / 100), 365 / Math.max(1, wLen)) - 1) * 100;
  const avgTarget = (best.avgRet + alpha.quantRet) / 2;

  return {
    sym: item.s, name: item.n, sec: item.sec,
    sDoy: best.sDoy, eDoy: best.eDoy,
    sStr: doyToStr(best.sDoy), eStr: doyToStr(best.eDoy),
    days: best.dur, months: best.dur / 30.4375,
    avgRet: best.avgRet, annRet,
    winPct: best.winPct, wins: best.wins, cnt: best.cnt,
    dir, yrsCount, cycle,
    quantRet: alpha.quantRet, avgTarget,
    volFactor: alpha.volFactor, rOdds: alpha.rOdds,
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
