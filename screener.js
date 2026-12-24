const PRIORITY_SYMS=["NFLX","AMAT","FTNT","TPR","ON","DPZ","DXCM","MU","VLO","TSLA","NVDA","META","AVGO","CRM","V","AMZN","AAPL"];
let scrLiveStatus = "";
let scrRunToken = 0;

function detectElectionCycleForDate(dateStr){
  const yr = parseInt((dateStr || "").split("-")[0], 10) || new Date().getFullYear();
  const rem = yr % 4;
  if(rem === 0) return "elec";
  if(rem === 1) return "post";
  if(rem === 2) return "mid";
  return "pre";
}

function syncCycleDropdownWithDate(force=false){
  const dtEl = document.getElementById("scrStartDate");
  const cycEl = document.getElementById("scrCycle");
  if(!dtEl || !cycEl) return;
  if(force || !cycEl.dataset.manualOverride){
    cycEl.value = detectElectionCycleForDate(dtEl.value);
  }
}

function getMarketList(key){
  const raw = typeof SP500_ALL !== "undefined" ? [...SP500_ALL] : [];
  if(key === "cached"){
    return raw.filter(item => hasAnyCache(item.s));
  }
  let filtered = key==="all" ? raw : (key==="top50" ? raw.slice(0,50) : raw.filter(x=>x.sec===key));
  const prio = [], rest = [];
  filtered.forEach(item => {
    if(PRIORITY_SYMS.includes(item.s)) prio.push(item);
    else rest.push(item);
  });
  prio.sort((a,b) => PRIORITY_SYMS.indexOf(a.s) - PRIORITY_SYMS.indexOf(b.s));
  return [...prio, ...rest];
}

function bindAutoFilters(){
  const dtEl = document.getElementById("scrStartDate");
  if(dtEl){
    dtEl.onchange = () => {
      const cycEl = document.getElementById("scrCycle");
      if(cycEl) delete cycEl.dataset.manualOverride;
      syncCycleDropdownWithDate(true);
      st.scrStopFlag = true;
      runScreener(false);
    };
  }
  const cycEl = document.getElementById("scrCycle");
  if(cycEl){
    cycEl.onchange = () => {
      cycEl.dataset.manualOverride = "1";
      st.scrStopFlag = true;
      runScreener(false);
    };
  }
  ["scrMarket","scrYears","scrDays","scrDataSrc","scrAcRec","scrAcVol","scrC1","scrC2","scrC3","scrC4","scrC5","scrC6"].forEach(id=>{
    const el=document.getElementById(id);
    if(el)el.onchange=()=>{ st.scrStopFlag=true; runScreener(false); };
  });
  document.querySelectorAll("input[name='scrDir']").forEach(r=>{
    r.onchange=()=>{ st.scrStopFlag=true; runScreener(false); };
  });
}
setTimeout(bindAutoFilters,150);

function toggleScreenerScan(){
  if(st.scrScanning){
    st.scrStopFlag=true;
    const btn=document.getElementById("btnRunScr");
    if(btn) btn.textContent="Stopping...";
  } else {
    runScreener(true);
  }
}

function sortScreenerBy(col){
  if(st.scrSortCol===col)st.scrSortAsc=!st.scrSortAsc;
  else{st.scrSortCol=col;st.scrSortAsc=(col==="sym"||col==="name");}
  applyScrSort();renderScreenerTable();
}

function applyScrSort(){
  const col=st.scrSortCol,m=st.scrSortAsc?1:-1;
  st.scrResults.sort((a,b)=>{
    if(typeof a[col]==="string") return a[col].localeCompare(b[col])*m;
    const diff = (a[col]-b[col])*m;
    if(Math.abs(diff) < 0.001 && col === "rOdds") return (b.qRet - a.qRet);
    return diff;
  });
}

function changeScrPage(delta){
  st.scrPage = Math.max(1, (st.scrPage || 1) + delta);
  renderScreenerTable();
}

function calcAlphaMetricsForSymbol(pack, startDoy, dur, dir, cycleVal, examYrs){
  const allYrs = Object.keys(pack.byYr).map(Number).filter(y=>pack.byYr[y].length>=140&&y<=2025).sort((a,b)=>a-b);
  if(allYrs.length < 4) return {qRet:0, vFac:1, hitP:0, rOdds:50, cycCnt:0};
  const lastYr = allYrs[allYrs.length-1];
  const flg = [1,2,3,4,5,6].map(i => { const cb=document.getElementById("scrC"+i); return cb ? cb.checked : true; });
  const recEl = document.getElementById("scrAcRec"), volEl = document.getElementById("scrAcVol");
  const recMode = recEl ? recEl.value : "auto";
  const autoVol = volEl ? (volEl.value === "on") : true;
  const wgt = [0.55, 0.30, 0.15, 0.08, 0.05, 0.03];
  const dm = dir === "long" ? 1 : -1;

  let targetYrs = [];
  if(cycleVal && cycleVal !== "all"){
    const filteredCycleYrs = allYrs.slice(-examYrs).filter(y => matchesElectionCycle(y, cycleVal)).reverse();
    filteredCycleYrs.forEach((yr, idx) => { if(idx < 6 && flg[idx]) targetYrs.push({c: idx, yr}); });
  } else {
    for(let c=0; c<6; c++){ const yr = lastYr - c*4; if(flg[c] && pack.byYr[yr]) targetYrs.push({c, yr}); }
  }

  const useWeights = (recMode !== "off");
  const cycMax = [];
  targetYrs.forEach(item=>{
    const yEnd = item.yr, yStart = yEnd - 3;
    if(pack.byYr[yStart] && pack.byYr[yEnd]){
      const p0 = pack.byYr[yStart][0].c; let mp = p0;
      for(let y=yStart; y<=yEnd; y++) if(pack.byYr[y]) pack.byYr[y].forEach(pt=>{ if(pt.c>mp) mp=pt.c; });
      cycMax.push({c:item.c, lr: Math.log(Math.max(1.01, mp/p0)), amp: (mp-p0)/p0});
    }
  });

  let dv = 1.0;
  if(cycMax.length >= 2){
    let slr = 0, sw = 0;
    cycMax.slice(1).forEach(x=>{
      const w = useWeights ? wgt[x.c] : 1.0;
      slr += x.lr * w;
      sw += w;
    });
    if(sw > 0 && slr > 0){
      const rawRatio = cycMax[0].lr / (slr / sw);
      dv = Math.max(0.75, Math.min(1.25, Math.sqrt(rawRatio)));
    }
  }
  const fac = autoVol ? dv : 1.0;

  const endDoy = (startDoy + dur) % 365, wraps = (startDoy + dur) >= 365;
  let slc = 0, wsum = 0, hits = 0, tot = 0, wHits = 0, wDirHits = 0;
  const cycRets = [];
  targetYrs.forEach(item=>{
    const y1 = item.yr, y2 = wraps ? y1+1 : y1;
    if(pack.byYr[y1] && pack.byYr[y2]){
      const a1 = pack.byYr[y1], a2 = pack.byYr[y2];
      const i1 = findTradingIdx(a1, startDoy), i2 = findTradingIdx(a2, endDoy);
      const p1 = a1[i1].c, p2 = a2[i2].c;
      const pct = ((p2 - p1)/p1)*100*dm;
      const rl = Math.log(Math.max(0.1, 1 + pct/100));
      const w = useWeights ? wgt[item.c] : 1.0;
      slc += rl*w; wsum += w; tot++;
      if(pct > 0) wDirHits += w;
      cycRets.push({a1, a2, i1, i2, p1, pct, w});
    }
  });
  if(!tot) return {qRet:0, vFac:fac, hitP:0, rOdds:50, cycCnt:0};
  const qRet = (Math.exp((slc/wsum)*fac) - 1)*100;

  const targetAbs = Math.abs(qRet);
  cycRets.forEach(item=>{
    const slice = wraps ? [...item.a1.slice(item.i1), ...item.a2.slice(0, item.i2+1)] : item.a1.slice(item.i1, item.i2+1);
    let maxExc = 0;
    slice.forEach(pt=>{ const exc = ((pt.c - item.p1)/item.p1)*100*dm; if(exc > maxExc) maxExc = exc; });
    if(maxExc * fac >= targetAbs){ hits++; wHits += item.w; }
  });
  const hitP = (hits/tot)*100;
  const wHitP = wsum > 0 ? (wHits/wsum)*100 : hitP;
  const wDirP = wsum > 0 ? (wDirHits/wsum)*100 : 0;

  const lastArr = pack.byYr[lastYr], lastC = lastArr[lastArr.length-1].c;
  let sma = lastC;
  if(lastArr.length >= 200){ let s=0; for(let k=lastArr.length-200; k<lastArr.length; k++) s+=lastArr[k].c; sma=s/200; }
  const trendOk = (dir === "long") ? (lastC >= sma) : (lastC <= sma);
  const rOdds = Math.max(5, Math.min(95, 0.55*wDirP + 0.35*wHitP + 0.10*(trendOk ? 100 : 30)));
  return {qRet, vFac:fac, hitP, rOdds, cycCnt:tot};
}

function evaluateSymbol(item, pack, startDoy, daysRange, dir, cycleVal, examYrs){
  const dm = dir==="long"?1:-1;
  const yrs = Object.keys(pack.byYr).map(Number).filter(y=>pack.byYr[y].length>=140&&y<=2025).sort((a,b)=>a-b).slice(-examYrs).filter(y=>matchesElectionCycle(y,cycleVal));
  if(yrs.length < (cycleVal==="all"?5:2)) return null;

  // Pre-calculează indexul de start o singură dată pe an (de 15x mai rapid!)
  const startIdxs = {};
  yrs.forEach(y1 => {
    if(pack.byYr[y1]) startIdxs[y1] = findTradingIdx(pack.byYr[y1], startDoy);
  });

  let bestForSymbol = null;
  for(let dur=daysRange[0]; dur<=daysRange[1]; dur++){
    const endDoy=(startDoy+dur)%365, wraps=(startDoy+dur)>=365;
    let rets=[];
    for(let yi=0; yi<yrs.length; yi++){
      const y1=yrs[yi], y2=wraps?y1+1:y1;
      if(!pack.byYr[y1]||!pack.byYr[y2]) continue;
      const a1=pack.byYr[y1], a2=pack.byYr[y2], i1=startIdxs[y1], i2=findTradingIdx(a2,endDoy);
      rets.push(((a2[i2].c-a1[i1].c)/a1[i1].c)*100*dm);
    }
    if(rets.length<(cycleVal==="all"?5:2)) continue;
    const wins=rets.filter(r=>r>0), winRatio=(wins.length/rets.length)*100, avg=rets.reduce((s,v)=>s+v,0)/rets.length;
    if(avg<=0) continue;
    const srt=[...rets].sort((a,b)=>a-b), med=srt[Math.floor(srt.length/2)];
    const ann=(Math.pow(Math.max(0.1,1+avg/100),365/dur)-1)*100;
    const std=Math.sqrt(rets.reduce((s,v)=>s+Math.pow(v-avg,2),0)/rets.length)||0.01;
    const sharpe=(avg/std)*Math.sqrt(365/dur);
    const cand={sym:item.s,name:item.n,ann,avg,med,startStr:doyToStr(startDoy),endStr:doyToStr(endDoy),sDoy:startDoy,eDoy:endDoy,dir,yrs:examYrs,cycle:cycleVal,days:dur,maxP:Math.max(...rets),maxL:Math.min(...rets),winners:wins.length,trades:rets.length,winRatio,std,sharpe};
    if(!bestForSymbol || cand.sharpe > bestForSymbol.sharpe) bestForSymbol = cand;
  }
  if(bestForSymbol){
    Object.assign(bestForSymbol, calcAlphaMetricsForSymbol(pack, startDoy, bestForSymbol.days, dir, cycleVal, examYrs));
  }
  return bestForSymbol;
}

function upsertScreenerResult(row){
  const idx = st.scrResults.findIndex(r => r.sym === row.sym);
  if(idx >= 0) st.scrResults[idx] = row;
  else st.scrResults.push(row);
}

async function runScreener(allowNetwork = false){
  const myToken = ++scrRunToken;
  if(st.dbReady) await st.dbReady;
  if(myToken !== scrRunToken) return;

  st.scrScanning = true;
  st.scrStopFlag = false;
  syncCycleDropdownWithDate(false);

  const marketKey = document.getElementById("scrMarket").value;
  const list = getMarketList(marketKey);
  const dp=(document.getElementById("scrStartDate").value||"2026-12-24").split("-");
  const startDoy=dateToDoy(parseInt(dp[0],10),parseInt(dp[1],10),parseInt(dp[2],10));
  const examYrs=parseInt(document.getElementById("scrYears").value,10);
  const daysRange=document.getElementById("scrDays").value.split("-").map(Number);
  const cycleVal=document.getElementById("scrCycle").value||"all";
  const dirEl=document.querySelector("input[name='scrDir']:checked");
  const dir=dirEl?dirEl.value:"long";

  st.scrResults = [];
  st.scrPage = 1;
  const toUpdateQueue = [];

  // FAZA 1: Procesează în loturi de câte 40 de companii ca browserul să NU înghețe niciodată
  for(let i = 0; i < list.length; i += 40){
    if(myToken !== scrRunToken) return;
    const chunk = list.slice(i, i + 40);
    for(const item of chunk){
      if(hasAnyCache(item.s)){
        const res = evaluateSymbol(item, st.cache[item.s], startDoy, daysRange, dir, cycleVal, examYrs);
        if(res) st.scrResults.push(res);
      }
      if(!isCacheFresh(item.s)){
        toUpdateQueue.push(item);
      }
    }
    applyScrSort();
    scrLiveStatus = `⏳ Calculare (${Math.min(i + 40, list.length)}/${list.length})...`;
    renderScreenerTable();
    await new Promise(r => setTimeout(r, 0));
  }

  scrLiveStatus = "✅ DB Online Synced";
  renderScreenerTable();

  const pBar=document.getElementById("scrProgBar"),pFill=document.getElementById("scrProgFill");
  const btn=document.getElementById("btnRunScr");

  if(allowNetwork && toUpdateQueue.length > 0 && marketKey !== "cached"){
    if(btn){btn.textContent="⏹ Stop Update";btn.style.background="#e0483e";}
    if(pBar) pBar.style.display="block";
    for(let i=0; i<toUpdateQueue.length; i+=5){
      if(st.scrStopFlag || myToken !== scrRunToken) break;
      const batch = toUpdateQueue.slice(i, i + 5);
      const doneCnt = Math.min(i + batch.length, toUpdateQueue.length);
      if(pFill) pFill.style.width = Math.round((doneCnt/toUpdateQueue.length)*100)+"%";

      scrLiveStatus = "🔄 Actualizare (" + doneCnt + "/" + toUpdateQueue.length + "): " + batch.map(x=>x.s).join(", ") + "...";
      renderScreenerTable();

      await Promise.all(batch.map(async item => {
        if(st.scrStopFlag || myToken !== scrRunToken) return;
        try{
          const pack = await fetchSymbolSeries(item.s, true);
          const res = evaluateSymbol(item, pack, startDoy, daysRange, dir, cycleVal, examYrs);
          if(res) upsertScreenerResult(res);
        }catch(e){}
      }));

      applyScrSort();
      renderScreenerTable();
      await new Promise(r=>setTimeout(r, 300));
    }
    scrLiveStatus = "✅ Actualizare completă";
  }

  if(myToken === scrRunToken){
    if(pBar) pBar.style.display="none";
    if(btn){btn.textContent="Scan Market";btn.style.background="";}
    st.scrScanning=false;
    renderScreenerTable();
  }
}
