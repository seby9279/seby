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
    const pills = [
      yrsCnt + "y",
      exchRaw,
      curr,
      sector,
      capTier
    ];
    pillsEl.innerHTML = pills.map(p => `<span class="meta-pill">${p}</span>`).join("");
  }
}

function calc(){
  const allY=st.availYrs.filter(y=>st.selectedYrs.has(y)).sort((a,b)=>a-b);
  if(!allY.length)return;
  const sD=st.sDoy,eD=st.eDoy,wraps=eD<sD,cdays=Math.max(1,wraps?(365-sD+eD):(eD-sD));
  const dec=st.byYear[allY[0]][0].c<10?4:2;

  renderCompanyHeader();
  setTxt("cSub","Seasonal trend of "+st.sym+" over "+allY.length+" years ("+allY[0]+" – "+allY[allY.length-1]+")");
  setTxt("wLbl",doyToStr(sD)+" – "+doyToStr(eD));
  setTxt("sW",doyToStr(sD)+" – "+doyToStr(eD));

  // Ponderi de recență (ultimul ciclu = 0.55, apoi 0.30, 0.15, 0.08, 0.05, 0.03)
  const wgt=[0.55,0.30,0.15,0.08,0.05,0.03],revY=[...allY].reverse();
  let c1Lr=0,slr=0,sw=0;
  revY.forEach((y,idx)=>{
    const a=st.byYear[y],amp=(Math.max(...a.map(p=>p.c))-a[0].c)/a[0].c;
    const lr=Math.log(Math.max(1.01,1+amp));
    if(idx===0){c1Lr=lr;}
    else{const w=idx<6?wgt[idx]:0.03;slr+=lr*w;sw+=w;}
  });

  // Factor de volatilitate temperat (rădăcină pătrată + plafon realist 0.75x – 1.25x)
  const rawRatio=(revY.length>=2&&sw>0&&slr>0)?(c1Lr/(slr/sw)):1.0;
  const vFac=Math.max(0.75,Math.min(1.25,Math.sqrt(rawRatio)));

  // Curbe principale (Seasonax aritmetic vs 4Y Alpha ponderat pe recență)
  let crv=new Array(365).fill(0),acCrv=new Array(365).fill(0),acWsum=0;
  revY.forEach((y,idx)=>{
    const arr=st.byYear[y],base=arr[0].c;let lastC=base,ptr=0;
    const w=idx<6?wgt[idx]:0.03;
    acWsum+=w;
    for(let d=0;d<365;d++){
      while(ptr<arr.length&&arr[ptr].doy<=d){lastC=arr[ptr].c;ptr++;}
      crv[d]+=(lastC/base)*100;
      acCrv[d]+=Math.log(Math.max(0.1,lastC/base))*w;
    }
  });
  crv=crv.map(v=>v/allY.length);
  acCrv=acCrv.map(v=>Math.exp((v/(acWsum||1))*vFac)*100);

  const dm=st.dir==="long"?1:-1;let dailyCum=[100],eq=100,rows=[],rets=[],qRets=[],qPts=[],qWts=[],tdList=[];
  let qLogSum=0,qWSum=0;
  allY.forEach((y,yIdx)=>{
    const y2=wraps?y+1:y;
    if(!st.byYear[y]||!st.byYear[y2])return;
    const a1=st.byYear[y],a2=st.byYear[y2];
    const i1=findTradingIdx(a1,sD),i2=findTradingIdx(a2,eD);
    if(!wraps&&i2<=i1)return;
    const p1=a1[i1].c,p2=a2[i2].c,df=(p2-p1)*dm,pct=((p2-p1)/p1)*100*dm;
    tdList.push(wraps?(a1.length-i1+i2):i2-i1);
    const slice=wraps?[...a1.slice(i1),...a2.slice(0,i2+1)]:a1.slice(i1,i2+1);
    for(let i=1;i<slice.length;i++){eq=eq*(1+((slice[i].c-slice[i-1].c)/slice[i-1].c)*dm);dailyCum.push(eq);}
    let mr=0,md=0;slice.forEach(pt=>{const mv=((pt.c-p1)/p1)*100*dm;if(mv>mr)mr=mv;if(mv<md)md=mv;});

    const recIdx=allY.length-1-yIdx;
    const w=recIdx<6?wgt[recIdx]:0.03;
    const qYearPct=(Math.exp(Math.log(Math.max(0.1,1+pct/100))*vFac)-1)*100;
    const qYearPt=p1*(qYearPct/100);

    qLogSum+=Math.log(Math.max(0.1,1+pct/100))*w;
    qWSum+=w;
    rets.push(pct);qRets.push(qYearPct);qPts.push(qYearPt);qWts.push(w);
    rows.push({
      yr:y,sd:a1[i1].dt,sp:p1.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}),
      ed:a2[i2].dt,ep:p2.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}),
      pt:(df>=0?"+":"")+df.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}),
      rawPt:df,pct:pct,mr:"+"+mr.toFixed(2)+"%",md:md.toFixed(2)+"%",rawMr:mr,rawMd:md,qPct:qYearPct,vFac:vFac,w:w
    });
  });
  st.rows=rows;if(!rets.length)return;

  const avg=rets.reduce((s,v)=>s+v,0)/rets.length;
  const qTotalRet=qWSum>0?(Math.exp((qLogSum/qWSum)*vFac)-1)*100:0;

  // Verificare strictă (100% din țintă atinsă de Max rise pe parcursul ferestrei)
  const sxTargetHit=Math.abs(avg);
  const targetHit=Math.abs(qTotalRet);
  let sxHits=0,hits=0,wHits=0,wDirHits=0;
  rows.forEach(r=>{
    r.sxHit=(r.rawMr>=sxTargetHit);
    r.hit=(r.rawMr*vFac>=targetHit);
    if(r.sxHit)sxHits++;
    if(r.hit){hits++;wHits+=r.w;}
    if(r.qPct>0){wDirHits+=r.w;}
  });
  const sxHitProb=(sxHits/rows.length)*100;
  const hitProb=(hits/rows.length)*100;
  const wHitProb=qWSum>0?(wHits/qWSum)*100:hitProb;
  const wWinRate=qWSum>0?(wDirHits/qWSum)*100:0;

  const w=rets.filter(r=>r>0),l=rets.filter(r=>r<=0),wr=(w.length/rets.length)*100;
  const srt=[...rets].sort((x,y)=>x-y),mid=Math.floor(srt.length/2),med=srt.length%2!==0?srt[mid]:(srt[mid-1]+srt[mid])/2;
  const totP=rows.reduce((s,r)=>s+r.rawPt,0),avgP=totP/rows.length;
  const ag=w.length?w.reduce((s,v)=>s+v,0)/w.length:0,al=l.length?l.reduce((s,v)=>s+v,0)/l.length:0;
  const ann=(Math.pow(Math.max(0.1,1+avg/100),365/cdays)-1)*100,annG=(Math.pow(Math.max(0.1,1+ag/100),365/cdays)-1)*100,annL=(Math.pow(Math.max(0.1,1+Math.abs(al)/100),365/cdays)-1)*100;
  const std=Math.sqrt(rets.reduce((s,v)=>s+Math.pow(v-avg,2),0)/rets.length)||0.01,avgTD=Math.round(tdList.reduce((s,v)=>s+v,0)/tdList.length),timeMkt=(cdays/365)*100;

  // Statistici 4Y Alpha ponderate pe recență
  const qw=qRets.filter(r=>r>0),ql=qRets.filter(r=>r<=0),qWr=(qw.length/qRets.length)*100;
  const qAvg=qWSum>0?qRets.reduce((s,v,i)=>s+v*qWts[i],0)/qWSum:0;
  const qsrt=[...qRets].sort((x,y)=>x-y),qMed=qsrt.length%2!==0?qsrt[mid]:(qsrt[mid-1]+qsrt[mid])/2;
  const qTotP=qPts.reduce((s,v)=>s+v,0),qAvgP=qWSum>0?qPts.reduce((s,v,i)=>s+v*qWts[i],0)/qWSum:0;
  const qAg=qw.length?qw.reduce((s,v)=>s+v,0)/qw.length:0,qAl=ql.length?ql.reduce((s,v)=>s+v,0)/ql.length:0;
  const qAnn=(Math.pow(Math.max(0.1,1+qAvg/100),365/cdays)-1)*100,qAnnG=(Math.pow(Math.max(0.1,1+qAg/100),365/cdays)-1)*100,qAnnL=(Math.pow(Math.max(0.1,1+Math.abs(qAl)/100),365/cdays)-1)*100;
  const qStd=Math.sqrt(qRets.reduce((s,v,i)=>s+Math.pow(v-qAvg,2)*qWts[i],0)/(qWSum||1))||0.01;
  const realOdds=Math.max(5,Math.min(95,0.55*wWinRate+0.35*wHitProb+10));

  const dA=document.getElementById("dA");if(dA)dA.setAttribute("stroke-dasharray",wr.toFixed(0)+",100");
  setTxt("dT",wr.toFixed(0)+"%");setTxt("wP",timeMkt.toFixed(2)+"%");setTxt("lP",(100-timeMkt).toFixed(2)+"%");

  setV("kAnn",ann,"%");
  setTxt("kWin",wr.toFixed(2)+"% • "+sxHitProb.toFixed(0)+"% Hit");
  setTxt("k4Ann",fmtPct(qAnn));
  setTxt("k4Win",qWr.toFixed(2)+"% • "+hitProb.toFixed(0)+"% Hit");

  setV("kAvg",avg,"%");setV("kMed",med,"%");setV("kAG",annG,"%");setV("kAL",annL,"%");
  setTxt("k4Avg",fmtPct(qAvg));setTxt("k4Med",fmtPct(qMed));setTxt("k4AG",fmtPct(qAnnG));setTxt("k4AL",fmtPct(qAnnL));

  setTxt("kTot",(totP>=0?"+":"")+totP.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}));
  setTxt("kAvP",(avgP>=0?"+":"")+avgP.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}));
  setTxt("k4Tot",(qTotP>=0?"+":"")+qTotP.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}));
  setTxt("k4AvP",(qAvgP>=0?"+":"")+qAvgP.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}));

  setTxt("kGn",w.length);setTxt("kLs",l.length);setTxt("k4Gn",qw.length);setTxt("k4Ls",ql.length);
  setTxt("kAvG","+"+ag.toFixed(2)+"%");setTxt("kAvL",al.toFixed(2)+"%");setTxt("k4AvG","+"+qAg.toFixed(2)+"%");setTxt("k4AvL",qAl.toFixed(2)+"%");
  setTxt("kMxG","+"+Math.max(...rets).toFixed(2)+"%");setTxt("kMxL",Math.min(...rets).toFixed(2)+"%");
  setTxt("k4MxG","+"+Math.max(...qRets).toFixed(2)+"%");setTxt("k4MxL",Math.min(...qRets).toFixed(2)+"%");

  setTxt("kTrd",rows.length);setTxt("kTD",avgTD);setTxt("kDys",cdays);
  setTxt("kVol",std.toFixed(2)+"%");setTxt("k4Vol",qStd.toFixed(2)+"%");
  setTxt("kShp",((avg/std)*Math.sqrt(365/cdays)).toFixed(2));setTxt("k4Shp",((qAvg/qStd)*Math.sqrt(365/cdays)).toFixed(2));
  setTxt("kDD",Math.min(...rows.map(r=>r.rawMd)).toFixed(2)+"%");setTxt("k4DD",Math.min(...rows.map(r=>r.rawMd*vFac)).toFixed(2)+"%");
  setTxt("kAcQ",fmtPct(qTotalRet));setTxt("kAcV",vFac.toFixed(2)+"x");setTxt("kAcO",realOdds.toFixed(0)+"%");

  const dirBadge=document.getElementById("recDirBadge");
  if(dirBadge){
    dirBadge.textContent=st.dir==="long"?"▲ BUY (LONG)":"▼ SELL (SHORT)";
    dirBadge.style.background=st.dir==="long"?"#009bb0":"#e0483e";
  }
  const sxEl=document.getElementById("recSxPct"),alEl=document.getElementById("rec4yPct");
  if(sxEl){sxEl.textContent=fmtPct(avg);sxEl.style.color=avg>=0?"#009bb0":"#e0483e";}
  if(alEl){alEl.textContent=fmtPct(qTotalRet);alEl.style.color=qTotalRet>=0?"#4f46e5":"#e0483e";}
  setTxt("recSxProb","Prob: "+wr.toFixed(0)+"% • "+sxHitProb.toFixed(0)+"% Hit");
  setTxt("rec4yProb","Odds: "+realOdds.toFixed(0)+"% • "+hitProb.toFixed(0)+"% Hit");

  const tB=document.getElementById("tB");
  if(tB)tB.innerHTML=rows.map(r=>{const c=r.pct>=0?"pos":"neg",qc=r.qPct>=0?"pos":"neg";return"<tr><td>"+r.sd+"</td><td>"+r.sp+"</td><td>"+r.ed+"</td><td>"+r.ep+"</td><td class='pos'>"+r.mr+"</td><td class='neg'>"+r.md+"</td><td class='"+c+"'>"+r.pt+"</td><td class='"+c+"' style='font-weight:800;font-size:12.5px'>"+fmtPct(r.pct)+"</td><td class='td-al "+qc+"' style='font-weight:800;font-size:12.5px'>"+fmtPct(r.qPct)+"</td><td class='td-al' style='color:#475569'>"+r.vFac.toFixed(2)+"x</td><td class='td-al' style='font-weight:700;color:"+(r.hit?"#009bb0":"#e0483e")+"'>"+(r.hit?"✅ Hit":"❌ Miss")+"</td></tr>";}).join("");
  drawMain(crv,acCrv,sD,eD);drawSub(dailyCum,rows);
}
