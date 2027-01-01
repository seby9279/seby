function getFastDayTables(pack){
  if(pack._fastDays) return pack._fastDays;
  const tables = {};
  const yrs = Object.keys(pack.byYr);
  for(let k = 0; k < yrs.length; k++){
    const yr = Number(yrs[k]);
    const arr = pack.byYr[yr];
    if(!arr || !arr.length) continue;
    const nextC = new Float64Array(365);
    const nextIdx = new Int16Array(365);
    let ptr = 0;
    for(let d = 0; d < 365; d++){
      while(ptr < arr.length && arr[ptr].doy < d) ptr++;
      if(ptr < arr.length){ nextC[d] = arr[ptr].c; nextIdx[d] = ptr; }
      else { nextC[d] = arr[arr.length - 1].c; nextIdx[d] = arr.length - 1; }
    }
    tables[yr] = { arr, nextC, nextIdx, firstDoy: arr[0].doy, lastDoy: arr[arr.length - 1].doy };
  }
  pack._fastDays = tables;
  return tables;
}

function extractExactTrades(pack, yrsList, sDoy, eDoy, dir, yrOffset){
  const off = yrOffset || 0;
  const fast = getFastDayTables(pack);
  const trades = [];
  for(let k = 0; k < yrsList.length; k++){
    const yr = yrsList[k] + off;
    const tCur = fast[yr];
    if(!tCur) continue;
    const arr = tCur.arr;

    if(eDoy >= sDoy){
      if(sDoy > tCur.lastDoy) continue;
      const sIdx = tCur.nextIdx[sDoy];
      const eIdx = tCur.nextIdx[eDoy];
      if(eIdx <= sIdx) continue;
      const sC = arr[sIdx].c;
      const eC = arr[eIdx].c;
      const rawPct = ((eC - sC) / sC) * 100;
      let mxR = 0, mxD = 0;
      for(let j = sIdx; j <= eIdx; j++){
        const mv = ((arr[j].c - sC) / sC) * 100;
        if(mv > mxR) mxR = mv;
        if(mv < mxD) mxD = mv;
      }
      trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
    } else {
      const tNext = fast[yr + 1];
      if(!tNext) continue;
      const nextArr = tNext.arr;
      const eIdxNext = tNext.nextIdx[eDoy];

      if(sDoy > tCur.lastDoy){
        if(sDoy < 350 || eIdxNext < 1) continue;
        const sC = nextArr[0].c;
        const eC = nextArr[eIdxNext].c;
        const rawPct = ((eC - sC) / sC) * 100;
        let mxR = 0, mxD = 0;
        for(let j = 0; j <= eIdxNext; j++){
          const mv = ((nextArr[j].c - sC) / sC) * 100;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
      } else {
        const sIdx = tCur.nextIdx[sDoy];
        const totalPts = (arr.length - sIdx) + (eIdxNext + 1);
        if(totalPts < 2) continue;
        const sC = arr[sIdx].c;
        const eC = nextArr[eIdxNext].c;
        const rawPct = ((eC - sC) / sC) * 100;
        let mxR = 0, mxD = 0;
        for(let j = sIdx; j < arr.length; j++){
          const mv = ((arr[j].c - sC) / sC) * 100;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        for(let j = 0; j <= eIdxNext; j++){
          const mv = ((nextArr[j].c - sC) / sC) * 100;
          if(mv > mxR) mxR = mv;
          if(mv < mxD) mxD = mv;
        }
        trades.push({ yr, pct: rawPct, rise: mxR, drop: mxD });
      }
    }
  }
  return trades;
}

function compute4YAlphaSliceScr(sliceTrades, len, recMode, volMode){
  const m = len !== undefined ? len : sliceTrades.length;
  if(m === 0) return { quantRet: 0, volFactor: 1.0 };
  const decayRate = m <= 8 ? 0.35 : 0.08;
  let absSum = 0, absCnt = 0;
  for(let i = 0; i < m; i++){
    const a = Math.abs(sliceTrades[i].pct);
    if(a > 0.01){ absSum += a; absCnt++; }
  }
  const meanMove = absCnt ? (absSum / absCnt) : 1;
  let wSum = 0, wRealSum = 0, wVolSum = 0;
  for(let i = 0; i < m; i++){
    const age = m - 1 - i;
    const wRec = (recMode !== "off") ? Math.exp(-decayRate * age) : 1.0;
    const clampedRatio = Math.max(0.55, Math.min(1.65, meanMove > 0 ? Math.abs(sliceTrades[i].pct) / meanMove : 1));
    const vf = (volMode === "on") ? (1.0 + (clampedRatio - 1.0) * Math.exp(-0.18 * age)) : 1.0;
    wSum += wRec; wRealSum += sliceTrades[i].pct * wRec; wVolSum += vf * wRec;
  }
  const weightedRealAvg = wSum > 0 ? (wRealSum / wSum) : 0;
  const volFactor = wSum > 0 ? (wVolSum / wSum) : 1.0;
  return { quantRet: weightedRealAvg * volFactor, volFactor };
}

function calcAlphaMetricsFromTrades(allTrades, recMode, volMode, maxMissCap){
  const totalYrs = allTrades.length;
  if(!totalYrs) return { quantRet: 0, volFactor: 1, rOdds: 0, cyWins: 0, cyCnt: 0, sxHitRate: 0, sxHitHits: 0, qHitRate: 0, qHitHits: 0, combHits: 0, combMisses: 0, hitTotal: 0 };

  let hitCountSx = 0, hitCount4y = 0, hitCountComb = 0, missCountComb = 0, evalCount = 0;
  let runningSxSum = allTrades[0].pct;

  for(let idx = 1; idx < totalYrs; idx++){
    const cur = allTrades[idx];
    const pastSxAvgPct = runningSxSum / idx;
    const pastSxTgt = pastSxAvgPct * 0.75;
    const hitSx = pastSxTgt >= 0 ? (cur.rise >= pastSxTgt || cur.pct >= pastSxTgt) : (cur.pct >= pastSxTgt);

    const { quantRet: pastQAvgPct } = compute4YAlphaSliceScr(allTrades, idx, recMode, volMode);
    const pastQTgt = pastQAvgPct * 0.75;
    const hit4y = pastQTgt >= 0 ? (cur.rise >= pastQTgt || cur.pct >= pastQTgt) : (cur.pct >= pastQTgt);

    const pastCombTgt = ((pastSxAvgPct + pastQAvgPct) / 2) * 0.75;
    const hitComb = pastCombTgt >= 0 ? (cur.rise >= pastCombTgt || cur.pct >= pastCombTgt) : (cur.pct >= pastCombTgt);

    evalCount++;
    if(hitSx) hitCountSx++;
    if(hit4y) hitCount4y++;
    if(hitComb){
      hitCountComb++;
    } else {
      missCountComb++;
      if(maxMissCap !== undefined && missCountComb > maxMissCap){
        return { quantRet: 0, volFactor: 1, rOdds: 0, cyWins: 0, cyCnt: totalYrs, sxHitRate: 0, sxHitHits: 0, qHitRate: 0, qHitHits: 0, combHits: hitCountComb, combMisses: missCountComb, hitTotal: evalCount };
      }
    }
    runningSxSum += cur.pct;
  }

  const { quantRet, volFactor } = compute4YAlphaSliceScr(allTrades, totalYrs, recMode, volMode);
  const decayRate = totalYrs <= 8 ? 0.35 : 0.08;
  let wSumTotal = 0, wPos = 0, winCnt = 0;
  for(let idx = 0; idx < totalYrs; idx++){
    const wRec = (recMode !== "off") ? Math.exp(-decayRate * (totalYrs - 1 - idx)) : 1.0;
    wSumTotal += wRec;
    if(allTrades[idx].pct > 0){ wPos += wRec; winCnt++; }
  }
  const rawProb = wSumTotal > 0 ? (wPos / wSumTotal) * 100 : 0;
  const rOdds = ((rawProb * totalYrs + 50 * 2) / (totalYrs + 2));

  return {
    quantRet, volFactor, rOdds, cyWins: winCnt, cyCnt: totalYrs,
    sxHitRate: evalCount > 0 ? (hitCountSx / evalCount) * 100 : 0,
    sxHitHits: hitCountSx,
    qHitRate: evalCount > 0 ? (hitCount4y / evalCount) * 100 : 0,
    qHitHits: hitCount4y,
    combHits: hitCountComb,
    combMisses: missCountComb,
    hitTotal: evalCount
  };
}

function getSelectedYearsWindow(allYrs, yrsCount, cycle){
  let sliceYrs = [...allYrs];
  if(yrsCount && yrsCount < 90 && sliceYrs.length > 0){
    const minYr = sliceYrs[sliceYrs.length - 1] - yrsCount + 1;
    sliceYrs = sliceYrs.filter(y => y >= minYr);
  }
  if(cycle && cycle !== "all"){
    sliceYrs = sliceYrs.filter(y => matchesElectionCycle(y, cycle));
  }
  return sliceYrs;
}

function evaluateSymbol(item, pack, baseSDoy, minD, maxD, yrsCount, cycle, dir, refDateStr, maxShift){
  if(!pack || !pack.byYr) return null;
  if(!pack._sortedYrs){
    pack._sortedYrs = Object.keys(pack.byYr).map(Number).filter(y => pack.byYr[y] && pack.byYr[y].length > 0).sort((a,b)=>a-b);
  }
  const allAvailYrs = pack._sortedYrs;
  if(allAvailYrs.length < 2) return null;

  const fast = getFastDayTables(pack);
  const shiftRange = (maxShift !== undefined && maxShift !== null && !isNaN(maxShift)) ? Number(maxShift) : 0;
  const maxMissAllowed = parseInt(document.getElementById("scrCombHitStrict")?.value || "999", 10);
  const recMode = document.getElementById("scrAcRec")?.value || "auto";
  const volMode = document.getElementById("scrAcVol")?.value || "on";

  const sliceYrs = getSelectedYearsWindow(allAvailYrs, yrsCount, cycle);
  if(sliceYrs.length < 2) return null;

  let best = null;

  for(let shift = -shiftRange; shift <= shiftRange; shift++){
    const sDoy = (baseSDoy + shift + 365) % 365;
    for(let dur = minD; dur <= maxD; dur++){
      const eDoy = (sDoy + dur) % 365;
      const wrapsYear = eDoy < sDoy;

      let sum = 0, wins = 0, cnt = 0;
      for(let k = 0; k < sliceYrs.length; k++){
        const yr = sliceYrs[k];
        const tCur = fast[yr];
        if(!tCur) continue;
        let sP = 0, eP = 0;
        if(!wrapsYear){
          if(sDoy > tCur.lastDoy || tCur.nextIdx[eDoy] <= tCur.nextIdx[sDoy]) continue;
          sP = tCur.nextC[sDoy]; eP = tCur.nextC[eDoy];
        } else {
          const tNext = fast[yr + 1];
          if(!tNext) continue;
          eP = tNext.nextC[eDoy];
          if(sDoy > tCur.lastDoy){ if(sDoy < 350) continue; sP = tNext.arr[0].c; }
          else sP = tCur.nextC[sDoy];
        }
        const pct = ((eP - sP) / sP) * 100;
        sum += pct; if(pct > 0) wins++; cnt++;
      }
      if(cnt < 2) continue;
      const avgRet = sum / cnt;
      const winPct = (wins / cnt) * 100;
      const score = avgRet * Math.pow(winPct / 100, 1.5);

      if(best && score <= best.score) continue;

      if(!isNaN(maxMissAllowed) && maxMissAllowed < 900){
        const candTrades = extractExactTrades(pack, sliceYrs, sDoy, eDoy, "long", 0);
        if(candTrades.length < 2) continue;
        const candAlpha = calcAlphaMetricsFromTrades(candTrades, recMode, volMode, maxMissAllowed);
        if(candAlpha.combMisses > maxMissAllowed) continue;
        best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, sliceYrs, preTrades: candTrades, preAlpha: candAlpha };
      } else {
        best = { sDoy, eDoy, dur, avgRet, winPct, wins, cnt, score, sliceYrs, preTrades: null, preAlpha: null };
      }
    }
  }
  if(!best) return null;

  const bestTrades = best.preTrades || extractExactTrades(pack, best.sliceYrs, best.sDoy, best.eDoy, "long", 0);
  if(bestTrades.length < 2) return null;

  const alpha = best.preAlpha || calcAlphaMetricsFromTrades(bestTrades, recMode, volMode);

  const exactAvgRet = bestTrades.reduce((a, b) => a + b.pct, 0) / bestTrades.length;
  const exactWins = bestTrades.filter(t => t.pct > 0).length;
  const exactWinPct = (exactWins / bestTrades.length) * 100;

  let worstDropPct = 0, sumDropPct = 0;
  for(let i = 0; i < bestTrades.length; i++){
    const dAbs = Math.abs(Math.min(0, bestTrades[i].drop || 0));
    if(dAbs > worstDropPct) worstDropPct = dAbs;
    sumDropPct += dAbs;
  }
  const avgDropPct = bestTrades.length > 0 ? (sumDropPct / bestTrades.length) : 0;
  const wLen = ((best.eDoy - best.sDoy + 365) % 365) + 1;
  const annRet = (Math.pow(Math.max(0.01, 1 + exactAvgRet / 100), 365 / Math.max(1, wLen)) - 1) * 100;
  const avgTarget = (exactAvgRet + alpha.quantRet) / 2;

  const lastPriceUsd = getLatestCloseFromPack(pack);
  const rate = getUsdToEurRate();
  const targetUsd = lastPriceUsd > 0 ? Math.max(0, lastPriceUsd * (1 + avgTarget / 100)) : 0;

  return {
    sym: item.s, name: item.n || item.s, sec: item.sec || "", marketCapB: getSymbolMarketCap(item.s),
    availYrsCount: allAvailYrs.length, sDoy: best.sDoy, eDoy: best.eDoy, sStr: DOY_STR_CACHE[best.sDoy], eStr: DOY_STR_CACHE[best.eDoy],
    days: best.dur, months: best.dur / 30.4375, avgRet: exactAvgRet, annRet, winPct: exactWinPct, wins: exactWins,
    cnt: bestTrades.length, dir: "long", yrsCount, cycle, yrOffset: 0, refDate: refDateStr || "",
    quantRet: alpha.quantRet, avgTarget, worstDropPct, avgDropPct,
    targetPriceUsd: targetUsd, targetPriceEur: targetUsd * rate, lastPriceUsd, lastPriceEur: lastPriceUsd * rate,
    volFactor: alpha.volFactor, rOdds: alpha.rOdds, sxHitRate: alpha.sxHitRate, sxHitHits: alpha.sxHitHits, qHitRate: alpha.qHitRate,
    qHitHits: alpha.qHitHits, combHits: alpha.combHits, combMisses: alpha.combMisses, qHitTotal: alpha.hitTotal, cyWins: alpha.cyWins, cyCnt: alpha.cyCnt
  };
}
