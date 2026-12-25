var PRIORITY_SYMS = ["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","BRK.B","LLY","AVGO","JPM","V","UNH","XOM","MA","COST","HD","PG","JNJ","WMT","NFLX","BAC","CRM","ORCL","CVX","AMD","KO","PEP","MRK","TMO","ADBE","ACN","MCD","DIS","ABT","CSCO","WFC","INTC","QCOM","IBM","CAT","GE","VZ","AMGN","TXN","PM","NEE","UNP","RTX","SPGI","HON","LOW","INTU","COP","BKNG","AXP","SYK","BLK","T","ELV","PFE","DE","LMT","BA","GS","MDT","ADI","C","TJX","VRTX","GILD","MMC","CB","SBUX","ADP","AMT","CI","BMY","REGN","MO","SO","ZTS","BSX","DUK","BDX","SLB","CME","EOG","ITW","CL","NOC","MU","PYPL","AON","SNPS","CDNS","SHW","ICE","CSX","MCK"];

var FTSE_INTL_LEADERS = [
  { s: "VT",   n: "Vanguard Total World Stock ETF (FTSE All-World)", sec: "FTSE Global ETF" },
  { s: "VXUS", n: "Vanguard Total International Stock ETF (FTSE Ex-US)", sec: "FTSE Global ETF" },
  { s: "VEA",  n: "Vanguard FTSE Developed Markets ETF", sec: "FTSE Developed ETF" },
  { s: "VWO",  n: "Vanguard FTSE Emerging Markets ETF", sec: "FTSE Emerging ETF" },
  { s: "VGK",  n: "Vanguard FTSE Europe ETF", sec: "FTSE Europe ETF" },
  { s: "VPL",  n: "Vanguard FTSE Pacific ETF", sec: "FTSE Pacific ETF" },
  { s: "EWJ",  n: "iShares MSCI Japan ETF", sec: "FTSE Asia ETF" },
  { s: "EWG",  n: "iShares MSCI Germany ETF", sec: "FTSE Europe ETF" },
  { s: "EWU",  n: "iShares MSCI United Kingdom ETF", sec: "FTSE Europe ETF" },
  { s: "EWQ",  n: "iShares MSCI France ETF", sec: "FTSE Europe ETF" },
  { s: "EWC",  n: "iShares MSCI Canada ETF", sec: "FTSE Canada ETF" },
  { s: "EWA",  n: "iShares MSCI Australia ETF", sec: "FTSE Pacific ETF" },
  { s: "EWY",  n: "iShares MSCI South Korea ETF", sec: "FTSE Asia ETF" },
  { s: "EWT",  n: "iShares MSCI Taiwan ETF", sec: "FTSE Asia ETF" },
  { s: "INDA", n: "iShares MSCI India ETF", sec: "FTSE Emerging ETF" },
  { s: "EWZ",  n: "iShares MSCI Brazil ETF", sec: "FTSE Emerging ETF" },
  { s: "FXI",  n: "iShares China Large-Cap ETF", sec: "FTSE Emerging ETF" },
  { s: "TSM",  n: "Taiwan Semiconductor Manufacturing (TSMC)", sec: "FTSE Asia Tech" },
  { s: "ASML", n: "ASML Holding N.V. (Netherlands)", sec: "FTSE Europe Tech" },
  { s: "NVO",  n: "Novo Nordisk A/S (Denmark)", sec: "FTSE Europe Health Care" },
  { s: "SAP",  n: "SAP SE (Germany)", sec: "FTSE Europe Tech" },
  { s: "AZN",  n: "AstraZeneca PLC (UK)", sec: "FTSE Europe Health Care" },
  { s: "SHEL", n: "Shell PLC (UK)", sec: "FTSE Europe Energy" },
  { s: "NVS",  n: "Novartis AG (Switzerland)", sec: "FTSE Europe Health Care" },
  { s: "HSBC", n: "HSBC Holdings PLC (UK)", sec: "FTSE Europe Financials" },
  { s: "TTE",  n: "TotalEnergies SE (France)", sec: "FTSE Europe Energy" },
  { s: "UL",   n: "Unilever PLC (UK)", sec: "FTSE Europe Consumer" },
  { s: "SNY",  n: "Sanofi (France)", sec: "FTSE Europe Health Care" },
  { s: "BP",   n: "BP p.l.c. (UK)", sec: "FTSE Europe Energy" },
  { s: "GSK",  n: "GSK plc (UK)", sec: "FTSE Europe Health Care" },
  { s: "RIO",  n: "Rio Tinto Group (UK/Australia)", sec: "FTSE Materials" },
  { s: "UBS",  n: "UBS Group AG (Switzerland)", sec: "FTSE Europe Financials" },
  { s: "ABB",  n: "ABB Ltd (Switzerland)", sec: "FTSE Europe Industrials" },
  { s: "STLA", n: "Stellantis N.V. (Europe)", sec: "FTSE Europe Auto" },
  { s: "RACE", n: "Ferrari N.V. (Italy)", sec: "FTSE Europe Luxury" },
  { s: "SPOT", n: "Spotify Technology S.A. (Sweden)", sec: "FTSE Europe Media" },
  { s: "ARM",  n: "Arm Holdings plc (UK)", sec: "FTSE Europe Tech" },
  { s: "DEO",  n: "Diageo plc (UK)", sec: "FTSE Europe Consumer" },
  { s: "BTI",  n: "British American Tobacco (UK)", sec: "FTSE Europe Consumer" },
  { s: "BUD",  n: "Anheuser-Busch InBev (Belgium)", sec: "FTSE Europe Consumer" },
  { s: "EQNR", n: "Equinor ASA (Norway)", sec: "FTSE Europe Energy" },
  { s: "E",    n: "Eni S.p.A. (Italy)", sec: "FTSE Europe Energy" },
  { s: "SAN",  n: "Banco Santander S.A. (Spain)", sec: "FTSE Europe Financials" },
  { s: "BBVA", n: "Banco Bilbao Vizcaya Argentaria (Spain)", sec: "FTSE Europe Financials" },
  { s: "ING",  n: "ING Groep N.V. (Netherlands)", sec: "FTSE Europe Financials" },
  { s: "BCS",  n: "Barclays PLC (UK)", sec: "FTSE Europe Financials" },
  { s: "LYG",  n: "Lloyds Banking Group (UK)", sec: "FTSE Europe Financials" },
  { s: "NWG",  n: "NatWest Group plc (UK)", sec: "FTSE Europe Financials" },
  { s: "DB",   n: "Deutsche Bank AG (Germany)", sec: "FTSE Europe Financials" },
  { s: "PUK",  n: "Prudential plc (UK)", sec: "FTSE Europe Financials" },
  { s: "AEG",  n: "Aegon Ltd. (Netherlands)", sec: "FTSE Europe Financials" },
  { s: "PHG",  n: "Koninklijke Philips N.V. (Netherlands)", sec: "FTSE Europe Health Care" },
  { s: "SNN",  n: "Smith & Nephew plc (UK)", sec: "FTSE Europe Health Care" },
  { s: "HLN",  n: "Haleon plc (UK)", sec: "FTSE Europe Health Care" },
  { s: "ARGX", n: "argenx SE (Belgium)", sec: "FTSE Europe Health Care" },
  { s: "GMAB", n: "Genmab A/S (Denmark)", sec: "FTSE Europe Health Care" },
  { s: "BNTX", n: "BioNTech SE (Germany)", sec: "FTSE Europe Health Care" },
  { s: "QGEN", n: "QIAGEN N.V. (Netherlands)", sec: "FTSE Europe Health Care" },
  { s: "NXPI", n: "NXP Semiconductors N.V. (Netherlands)", sec: "FTSE Europe Tech" },
  { s: "STM",  n: "STMicroelectronics N.V. (Europe)", sec: "FTSE Europe Tech" },
  { s: "ERIC", n: "Telefonaktiebolaget LM Ericsson (Sweden)", sec: "FTSE Europe Tech" },
  { s: "NOK",  n: "Nokia Oyj (Finland)", sec: "FTSE Europe Tech" },
  { s: "LOGI", n: "Logitech International S.A. (Switzerland)", sec: "FTSE Europe Tech" },
  { s: "VOD",  n: "Vodafone Group Plc (UK)", sec: "FTSE Europe Telecom" },
  { s: "ORAN", n: "Orange S.A. (France)", sec: "FTSE Europe Telecom" },
  { s: "TEF",  n: "Telefonica S.A. (Spain)", sec: "FTSE Europe Telecom" },
  { s: "NGG",  n: "National Grid plc (UK)", sec: "FTSE Europe Utilities" },
  { s: "CNH",  n: "CNH Industrial N.V. (UK/Italy)", sec: "FTSE Europe Industrials" },
  { s: "FERG", n: "Ferguson Enterprises Inc. (UK)", sec: "FTSE Europe Industrials" },
  { s: "CRH",  n: "CRH plc (Ireland)", sec: "FTSE Europe Materials" },
  { s: "MT",   n: "ArcelorMittal S.A. (Luxembourg)", sec: "FTSE Europe Materials" },
  { s: "RELX", n: "RELX PLC (UK)", sec: "FTSE Europe Industrials" },
  { s: "PSO",  n: "Pearson plc (UK)", sec: "FTSE Europe Media" },
  { s: "IHG",  n: "InterContinental Hotels Group (UK)", sec: "FTSE Europe Consumer" },
  { s: "RYAAY",n: "Ryanair Holdings plc (Ireland)", sec: "FTSE Europe Industrials" },
  { s: "TM",   n: "Toyota Motor Corporation (Japan)", sec: "FTSE Asia Auto" },
  { s: "SONY", n: "Sony Group Corporation (Japan)", sec: "FTSE Asia Tech" },
  { s: "MUFG", n: "Mitsubishi UFJ Financial Group (Japan)", sec: "FTSE Asia Financials" },
  { s: "SMFG", n: "Sumitomo Mitsui Financial Group (Japan)", sec: "FTSE Asia Financials" },
  { s: "MFG",  n: "Mizuho Financial Group (Japan)", sec: "FTSE Asia Financials" },
  { s: "NMR",  n: "Nomura Holdings, Inc. (Japan)", sec: "FTSE Asia Financials" },
  { s: "IX",   n: "ORIX Corporation (Japan)", sec: "FTSE Asia Financials" },
  { s: "HMC",  n: "Honda Motor Co., Ltd. (Japan)", sec: "FTSE Asia Auto" },
  { s: "TAK",  n: "Takeda Pharmaceutical Company (Japan)", sec: "FTSE Asia Health Care" },
  { s: "NTT",  n: "Nippon Telegraph and Telephone (Japan)", sec: "FTSE Asia Telecom" },
  { s: "KB",   n: "KB Financial Group Inc. (South Korea)", sec: "FTSE Asia Financials" },
  { s: "SHG",  n: "Shinhan Financial Group (South Korea)", sec: "FTSE Asia Financials" },
  { s: "PKX",  n: "POSCO Holdings Inc. (South Korea)", sec: "FTSE Asia Materials" },
  { s: "KEP",  n: "Korea Electric Power Corp (South Korea)", sec: "FTSE Asia Utilities" },
  { s: "UMC",  n: "United Microelectronics Corp (Taiwan)", sec: "FTSE Asia Tech" },
  { s: "ASX",  n: "ASE Technology Holding (Taiwan)", sec: "FTSE Asia Tech" },
  { s: "CHT",  n: "Chunghwa Telecom Co., Ltd. (Taiwan)", sec: "FTSE Asia Telecom" },
  { s: "SE",   n: "Sea Limited (Singapore)", sec: "FTSE Asia Tech" },
  { s: "GRAB", n: "Grab Holdings Limited (Singapore)", sec: "FTSE Asia Tech" },
  { s: "BHP",  n: "BHP Group Limited (Australia)", sec: "FTSE Pacific Materials" },
  { s: "WDS",  n: "Woodside Energy Group (Australia)", sec: "FTSE Pacific Energy" },
  { s: "JHX",  n: "James Hardie Industries (Australia)", sec: "FTSE Pacific Materials" },
  { s: "TEAM", n: "Atlassian Corporation (Australia)", sec: "FTSE Pacific Tech" },
  { s: "RY",   n: "Royal Bank of Canada (Canada)", sec: "FTSE Canada Financials" },
  { s: "TD",   n: "Toronto-Dominion Bank (Canada)", sec: "FTSE Canada Financials" },
  { s: "BNS",  n: "Bank of Nova Scotia (Canada)", sec: "FTSE Canada Financials" },
  { s: "BMO",  n: "Bank of Montreal (Canada)", sec: "FTSE Canada Financials" },
  { s: "CM",   n: "Canadian Imperial Bank of Commerce (Canada)", sec: "FTSE Canada Financials" },
  { s: "MFC",  n: "Manulife Financial Corporation (Canada)", sec: "FTSE Canada Financials" },
  { s: "SLF",  n: "Sun Life Financial Inc. (Canada)", sec: "FTSE Canada Financials" },
  { s: "BN",   n: "Brookfield Corporation (Canada)", sec: "FTSE Canada Financials" },
  { s: "BAM",  n: "Brookfield Asset Management (Canada)", sec: "FTSE Canada Financials" },
  { s: "SHOP", n: "Shopify Inc. (Canada)", sec: "FTSE Canada Tech" },
  { s: "OTEX", n: "Open Text Corporation (Canada)", sec: "FTSE Canada Tech" },
  { s: "GIB",  n: "CGI Inc. (Canada)", sec: "FTSE Canada Tech" },
  { s: "CNQ",  n: "Canadian Natural Resources (Canada)", sec: "FTSE Canada Energy" },
  { s: "ENB",  n: "Enbridge Inc. (Canada)", sec: "FTSE Canada Energy" },
  { s: "SU",   n: "Suncor Energy Inc. (Canada)", sec: "FTSE Canada Energy" },
  { s: "TRP",  n: "TC Energy Corporation (Canada)", sec: "FTSE Canada Energy" },
  { s: "CVE",  n: "Cenovus Energy Inc. (Canada)", sec: "FTSE Canada Energy" },
  { s: "IMO",  n: "Imperial Oil Limited (Canada)", sec: "FTSE Canada Energy" },
  { s: "CP",   n: "Canadian Pacific Kansas City (Canada)", sec: "FTSE Canada Industrials" },
  { s: "CNI",  n: "Canadian National Railway (Canada)", sec: "FTSE Canada Industrials" },
  { s: "WCN",  n: "Waste Connections, Inc. (Canada)", sec: "FTSE Canada Industrials" },
  { s: "TRI",  n: "Thomson Reuters Corporation (Canada)", sec: "FTSE Canada Industrials" },
  { s: "NTR",  n: "Nutrien Ltd. (Canada)", sec: "FTSE Canada Materials" },
  { s: "ABX",  n: "Barrick Gold Corporation (Canada)", sec: "FTSE Canada Materials" },
  { s: "NEM",  n: "Newmont / Goldcorp Mining (Global)", sec: "FTSE Materials" },
  { s: "AEM",  n: "Agnico Eagle Mines Limited (Canada)", sec: "FTSE Canada Materials" },
  { s: "FNV",  n: "Franco-Nevada Corporation (Canada)", sec: "FTSE Canada Materials" },
  { s: "WPM",  n: "Wheaton Precious Metals (Canada)", sec: "FTSE Canada Materials" },
  { s: "TECK", n: "Teck Resources Limited (Canada)", sec: "FTSE Canada Materials" },
  { s: "BCE",  n: "BCE Inc. (Canada)", sec: "FTSE Canada Telecom" },
  { s: "TU",   n: "TELUS Corporation (Canada)", sec: "FTSE Canada Telecom" },
  { s: "RCI",  n: "Rogers Communications Inc. (Canada)", sec: "FTSE Canada Telecom" },
  { s: "QSR",  n: "Restaurant Brands International (Canada)", sec: "FTSE Canada Consumer" },
  { s: "LULU", n: "Lululemon Athletica Inc. (Canada)", sec: "FTSE Canada Consumer" },
  { s: "BABA", n: "Alibaba Group Holding (China)", sec: "FTSE Emerging Consumer" },
  { s: "PDD",  n: "PDD Holdings Inc. (China)", sec: "FTSE Emerging Consumer" },
  { s: "JD",   n: "JD.com, Inc. (China)", sec: "FTSE Emerging Consumer" },
  { s: "BIDU", n: "Baidu, Inc. (China)", sec: "FTSE Emerging Tech" },
  { s: "NTES", n: "NetEase, Inc. (China)", sec: "FTSE Emerging Tech" },
  { s: "TCOM", n: "Trip.com Group Limited (China)", sec: "FTSE Emerging Consumer" },
  { s: "LI",   n: "Li Auto Inc. (China)", sec: "FTSE Emerging Auto" },
  { s: "NIO",  n: "NIO Inc. (China)", sec: "FTSE Emerging Auto" },
  { s: "XPEV", n: "XPeng Inc. (China)", sec: "FTSE Emerging Auto" },
  { s: "YUMC", n: "Yum China Holdings, Inc. (China)", sec: "FTSE Emerging Consumer" },
  { s: "HDB",  n: "HDFC Bank Limited (India)", sec: "FTSE Emerging Financials" },
  { s: "IBN",  n: "ICICI Bank Limited (India)", sec: "FTSE Emerging Financials" },
  { s: "INFY", n: "Infosys Limited (India)", sec: "FTSE Emerging Tech" },
  { s: "WIT",  n: "Wipro Limited (India)", sec: "FTSE Emerging Tech" },
  { s: "RDY",  n: "Dr. Reddy's Laboratories (India)", sec: "FTSE Emerging Health Care" },
  { s: "MMYT", n: "MakeMyTrip Limited (India)", sec: "FTSE Emerging Consumer" },
  { s: "MELI", n: "MercadoLibre, Inc. (Latin America)", sec: "FTSE Emerging Consumer" },
  { s: "NU",   n: "Nu Holdings Ltd. (Brazil)", sec: "FTSE Emerging Financials" },
  { s: "ITUB", n: "Itau Unibanco Holding (Brazil)", sec: "FTSE Emerging Financials" },
  { s: "BBD",  n: "Banco Bradesco S.A. (Brazil)", sec: "FTSE Emerging Financials" },
  { s: "VALE", n: "Vale S.A. (Brazil)", sec: "FTSE Emerging Materials" },
  { s: "PBR",  n: "Petroleo Brasileiro - Petrobras (Brazil)", sec: "FTSE Emerging Energy" },
  { s: "ABEV", n: "Ambev S.A. (Brazil)", sec: "FTSE Emerging Consumer" },
  { s: "STNE", n: "StoneCo Ltd. (Brazil)", sec: "FTSE Emerging Tech" },
  { s: "XP",   n: "XP Inc. (Brazil)", sec: "FTSE Emerging Financials" },
  { s: "AMX",  n: "America Movil S.A.B. (Mexico)", sec: "FTSE Emerging Telecom" },
  { s: "FMX",  n: "Fomento Economico Mexicano - FEMSA (Mexico)", sec: "FTSE Emerging Consumer" },
  { s: "KOF",  n: "Coca-Cola FEMSA (Mexico)", sec: "FTSE Emerging Consumer" },
  { s: "SCCO", n: "Southern Copper Corporation (Peru/Mexico)", sec: "FTSE Emerging Materials" },
  { s: "SQM",  n: "Sociedad Quimica y Minera (Chile)", sec: "FTSE Emerging Materials" },
  { s: "GFI",  n: "Gold Fields Limited (South Africa)", sec: "FTSE Emerging Materials" },
  { s: "AU",   n: "AngloGold Ashanti plc (South Africa)", sec: "FTSE Emerging Materials" },
  { s: "SBSW", n: "Sibanye Stillwater Limited (South Africa)", sec: "FTSE Emerging Materials" },
  { s: "CHKP", n: "Check Point Software Technologies (Israel)", sec: "FTSE Developed Tech" },
  { s: "CYBR", n: "CyberArk Software Ltd. (Israel)", sec: "FTSE Developed Tech" },
  { s: "TEVA", n: "Teva Pharmaceutical Industries (Israel)", sec: "FTSE Developed Health Care" },
  { s: "NICE", n: "NICE Ltd. (Israel)", sec: "FTSE Developed Tech" }
];

function getLatestCloseFromPack(pack){
  if(!pack || !pack.byYr) return 0;
  const yrs = Object.keys(pack.byYr).map(Number).sort((a, b) => b - a);
  for(let i = 0; i < yrs.length; i++){
    const arr = pack.byYr[yrs[i]];
    if(arr && arr.length > 0){
      return arr[arr.length - 1].c || 0;
    }
  }
  return 0;
}

function getUsdToEurRate(){
  const eurPack = st.cache && st.cache["EUR/USD"];
  const eurUsd = getLatestCloseFromPack(eurPack);
  if(eurUsd > 0.5 && eurUsd < 2.5) return 1 / eurUsd;
  return 0.92;
}

function getScreenerUniverse(){
  const mkt = document.getElementById("scrMarket")?.value || "ftse_all";
  const maxLimit = parseInt(document.getElementById("scrMaxCompanies")?.value || "100", 10);
  const allSp = (typeof SP500_ALL !== "undefined" && Array.isArray(SP500_ALL)) ? SP500_ALL : [];

  let resultList = [];
  if(mkt === "cached"){
    const keys = Object.keys(st.cache || {}).filter(k => isCacheFresh(k));
    resultList = keys.map(s => {
      const f = allSp.find(x => x.s === s) || FTSE_INTL_LEADERS.find(x => x.s === s);
      return f || { s, n: s, sec: "Cached" };
    });
  } else if(mkt === "ftse_intl"){
    resultList = [...FTSE_INTL_LEADERS];
  } else if(mkt === "ftse_all"){
    const prioSet = new Set(PRIORITY_SYMS);
    const usTop = PRIORITY_SYMS.map(s => allSp.find(x => x.s === s)).filter(Boolean);
    const usRest = allSp.filter(x => !prioSet.has(x.s));
    const usOrdered = [...usTop, ...usRest];

    const merged = [];
    const seen = new Set();
    const maxLen = Math.max(usOrdered.length, FTSE_INTL_LEADERS.length);
    for(let i = 0; i < maxLen; i++){
      if(i < usOrdered.length && !seen.has(usOrdered[i].s)){
        merged.push(usOrdered[i]);
        seen.add(usOrdered[i].s);
      }
      if(i < FTSE_INTL_LEADERS.length && !seen.has(FTSE_INTL_LEADERS[i].s)){
        merged.push(FTSE_INTL_LEADERS[i]);
        seen.add(FTSE_INTL_LEADERS[i].s);
      }
    }
    resultList = merged;
  } else {
    let list = [...allSp];
    if(mkt === "top50") list = list.filter(x => PRIORITY_SYMS.slice(0,50).includes(x.s));
    else if(mkt === "tech") list = list.filter(x => x.sec === "Information Technology");
    else if(mkt === "fin")  list = list.filter(x => x.sec === "Financials");
    else if(mkt === "hc")   list = list.filter(x => x.sec === "Health Care");
    else if(mkt === "cons") list = list.filter(x => x.sec && x.sec.includes("Consumer"));
    else if(mkt === "ind")  list = list.filter(x => x.sec === "Industrials" || x.sec === "Energy");

    const prioSet = new Set(PRIORITY_SYMS);
    const top = PRIORITY_SYMS.map(s => list.find(x => x.s === s)).filter(Boolean);
    const rest = list.filter(x => !prioSet.has(x.s));
    resultList = [...top, ...rest];
  }

  return maxLimit > 0 ? resultList.slice(0, maxLimit) : resultList;
}

function toggleScreenerScan(){
  const btn = document.getElementById("btnRunScr");
  if(st.scrScanning){
    st.scrStopFlag = true;
    if(btn) btn.textContent = "Stopping...";
  } else {
    runScreener(true);
  }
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
  const totalYrs = allTrades.length;
  if(!totalYrs) return { quantRet: 0, volFactor: 1, rOdds: 0, cyWins: 0, cyCnt: 0 };

  const trades = allTrades.map(t => ({ ...t }));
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

  const lastPriceUsd = getLatestCloseFromPack(pack);
  const usdToEur = getUsdToEurRate();
  const mult = dir === "long" ? (1 + avgTarget / 100) : (1 - avgTarget / 100);
  const targetPriceEur = lastPriceUsd > 0 ? Math.max(0, lastPriceUsd * mult * usdToEur) : 0;

  return {
    sym: item.s, name: item.n, sec: item.sec,
    sDoy: best.sDoy, eDoy: best.eDoy,
    sStr: doyToStr(best.sDoy), eStr: doyToStr(best.eDoy),
    days: best.dur, months: best.dur / 30.4375,
    avgRet: best.avgRet, annRet,
    winPct: best.winPct, wins: best.wins, cnt: best.cnt,
    dir, yrsCount, cycle,
    quantRet: alpha.quantRet, avgTarget, targetPriceEur, lastPriceUsd,
    volFactor: alpha.volFactor, rOdds: alpha.rOdds,
    cyWins: alpha.cyWins, cyCnt: alpha.cyCnt
  };
}

async function runScreener(fetchMissing){
  if(st.dbReady) await st.dbReady;
  if(st.scrScanning) return;

  const sdEl = document.getElementById("scrStartDate");
  const daysEl = document.getElementById("scrDays");
  const yrsEl = document.getElementById("scrYears");
  const cycEl = document.getElementById("scrCycle");
  if(!sdEl || !daysEl || !yrsEl || !cycEl) return;

  st.scrScanning = true;
  st.scrStopFlag = false;
  st.scrPage = 1;

  const btn = document.getElementById("btnRunScr");
  const progBar = document.getElementById("scrProgBar");
  const progFill = document.getElementById("scrProgFill");
  const badge = document.getElementById("statusBadge");

  const sdVal = sdEl.value || "2026-12-24";
  const parts = sdVal.split("-").map(Number);
  const baseSDoy = dateToDoy(parts[0]||2026, parts[1]||12, parts[2]||24);
  const [minD, maxD] = (daysEl.value || "1-90").split("-").map(Number);
  const yrsCount = parseInt(yrsEl.value || "35", 10);
  const cycle = cycEl.value || "mid";
  const dir = document.querySelector("input[name='scrDir']:checked")?.value || "long";

  const universe = getScreenerUniverse();
  const cachedItems = universe.filter(it => hasAnyCache(it.s));
  const missingItems = fetchMissing ? universe.filter(it => !hasAnyCache(it.s)) : [];

  if(!fetchMissing && cachedItems.length === 0){
    st.scrScanning = false;
    if(badge){
      badge.style.background = "#fef3c7"; badge.style.color = "#92400e";
      badge.textContent = "⚠️ Apasă 'Scan Market' pentru a încărca companiile.";
    }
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
    if(btn){ btn.textContent = "Scan Market"; btn.style.background = "#009bb0"; }
    if(progBar) progBar.style.display = "none";
    if(badge){
      badge.style.background = "#dcfce7"; badge.style.color = "#166534";
      badge.textContent = "✅ Screener: " + st.scrResults.length + " pattern-uri calculate din Top " + universe.length;
    }
    return;
  }

  if(btn){ btn.textContent = "⏹ Stop Scan"; btn.style.background = "#e0483e"; }
  if(progBar) progBar.style.display = "block";
  if(progFill) progFill.style.width = "0%";

  let done = 0;
  const totalMissing = missingItems.length;
  for(let i=0; i<totalMissing; i++){
    if(st.scrStopFlag) break;
    const it = missingItems[i];
    try{
      if(badge){
        badge.style.background = "#e0f2fe"; badge.style.color = "#0369a1";
        badge.textContent = `⏳ Descarc (${done+1}/${totalMissing}): ${it.s} • Total: ${st.scrResults.length}`;
      }
      const pack = await fetchSymbolSeries(it.s, false);
      const res = evaluateSymbol(it, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir);
      if(res){
        st.scrResults.push(res);
        renderScreenerTable();
      }
    }catch(e){}
    done++;
    if(progFill) progFill.style.width = Math.round((done / totalMissing) * 100) + "%";
  }

  st.scrScanning = false;
  if(btn){ btn.textContent = "Scan Market"; btn.style.background = "#009bb0"; }
  if(progBar) progBar.style.display = "none";
  if(badge){
    badge.style.background = "#dcfce7"; badge.style.color = "#166534";
    badge.textContent = `✅ Screener complet (${st.scrResults.length} companii analizate)`;
  }
}
