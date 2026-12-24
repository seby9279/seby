const API_KEY = "437d60511570400591e43c49b40139fb";
const mNames=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const mFull=["January","February","March","April","May","June","July","August","September","October","November","December"];
const mDays=[31,28,31,30,31,30,31,31,30,31,30,31];

function doyToStr(doy){
  let d=((doy%365)+365)%365,m=0;
  while(m<11&&d>=mDays[m]){d-=mDays[m];m++}
  return String(d+1).padStart(2,"0")+" "+mNames[m];
}

function dateToDoy(yr,mo,dy){
  let sum=0;
  for(let i=0;i<mo-1;i++)sum+=mDays[i];
  return Math.min(364,sum+dy-1);
}

function fmtPct(v){return (v>=0?"+":"")+v.toFixed(2)+"%";}

function matchesElectionCycle(yr, cycle){
  if(!cycle || cycle==="all") return true;
  if(cycle==="elec") return yr % 4 === 0;
  if(cycle==="post") return yr % 4 === 1;
  if(cycle==="mid")  return yr % 4 === 2;
  if(cycle==="pre")  return yr % 4 === 3;
  return true;
}

function packToSlim(pack){
  const slimY={};
  Object.keys(pack.byYr).forEach(y=>{
    slimY[y]=pack.byYr[y].map(pt=>pt.doy+":"+pt.c).join("|");
  });
  return {y:slimY,m:pack.meta||{}};
}

function slimToPack(slim){
  if(slim.byYr)return slim;
  const byYr={};
  Object.keys(slim.y).forEach(yr=>{
    byYr[yr]=slim.y[yr].split("|").map(tok=>{
      const p=tok.split(":");
      const doy=parseInt(p[0],10);
      return {doy,dt:doyToStr(doy)+" "+yr,c:parseFloat(p[1])};
    });
  });
  return {byYr,meta:slim.m||{}};
}

let st={
  sym:"SPY",exch:"NYSE/NASDAQ",
  sDoy:120,eDoy:229,dir:"long",drag:false,anc:0,
  byYear:{},availYrs:[],selectedYrs:new Set(),
  drStart:{y:2017,m:0,d:1},drEnd:{y:2026,m:11,d:24},
  rows:[],cache:{},scrResults:[],scrScanning:false,scrStopFlag:false,scrPage:1,
  scrSortCol:"ann",scrSortAsc:false
};

try{
  const slimRaw=localStorage.getItem("seasonax_sp500_slim_v4");
  if(slimRaw){
    const obj=JSON.parse(slimRaw);
    Object.keys(obj).forEach(sym=>{st.cache[sym]=slimToPack(obj[sym]);});
  }
}catch(e){}

function saveCacheLocal(){
  try{
    const slimAll={};
    Object.keys(st.cache).forEach(sym=>{slimAll[sym]=packToSlim(st.cache[sym]);});
    localStorage.setItem("seasonax_sp500_slim_v4",JSON.stringify(slimAll));
  }catch(e){}
}

function switchView(v){
  document.getElementById("chartView").style.display=v==="chart"?"block":"none";
  document.getElementById("screenerView").style.display=v==="screener"?"block":"none";
  const av=document.getElementById("alphaView");if(av)av.style.display=v==="alpha"?"block":"none";
  document.getElementById("tabChart").className="nav-tab"+(v==="chart"?" active":"");
  document.getElementById("tabScreener").className="nav-tab"+(v==="screener"?" active":"");
  const ta=document.getElementById("tabAlpha");if(ta)ta.className="nav-tab"+(v==="alpha"?" active":"");
  if(v==="alpha" && typeof runAlphaCycle==="function")runAlphaCycle();
}

async function fetchSymbolSeries(sym){
  if(st.cache[sym])return st.cache[sym];
  const host="https://"+"api."+"twelvedata"+".com";
  const base="/time_"+"series?symbol="+encodeURIComponent(sym)+"&interval=1day&outputsize=5000&order=ASC&apikey="+API_KEY;
  const res=await fetch(host+base);
  const data=await res.json();
  if(data.status==="error"||!data.values||!data.values.length){
    throw new Error(data.message||"Eroare API pentru "+sym);
  }
  const byYr={};
  for(const row of data.values){
    const dtStr=row.datetime,close=parseFloat(row.close);
    if(!dtStr||isNaN(close))continue;
    const p=dtStr.split("-");
    const yr=parseInt(p[0],10),mo=parseInt(p[1],10),dy=parseInt(p[2],10);
    if(yr<2002)continue;
    const doy=dateToDoy(yr,mo,dy);
    const label=String(dy).padStart(2,"0")+" "+mNames[mo-1]+" "+yr;
    if(!byYr[yr])byYr[yr]=[];
    byYr[yr].push({doy,dt:label,c:Math.round(close*100)/100});
  }
  const pack={byYr,meta:data.meta||{}};
  st.cache[sym]=pack;
  saveCacheLocal();
  return pack;
}

async function loadLive(sym,customSDoy,customEDoy,customDir,customYrsCount,customCycle){
  const badge=document.getElementById("statusBadge");
  st.sym=sym;
  if(customSDoy!==undefined)st.sDoy=customSDoy;
  if(customEDoy!==undefined)st.eDoy=customEDoy;
  if(customDir!==undefined){st.dir=customDir;updB();}

  badge.style.background="#fef3c7";badge.style.color="#92400e";
  badge.textContent="⏳ Se încarcă "+sym+"...";

  try{
    const pack=await fetchSymbolSeries(sym);
    const validYrs=Object.keys(pack.byYr).map(Number).filter(y=>pack.byYr[y].length>=140).sort((a,b)=>a-b);
    st.exch=(pack.meta.exchange||"LIVE")+" • "+(pack.meta.currency||"USD");
    st.byYear=pack.byYr;
    st.availYrs=validYrs;

    const yrsToTake=customYrsCount||10;
    let sliceYrs=validYrs.slice(-yrsToTake);
    if(customCycle && customCycle!=="all"){
      sliceYrs=sliceYrs.filter(y=>matchesElectionCycle(y,customCycle));
    }
    st.selectedYrs=new Set(sliceYrs);
    st.drStart={y:sliceYrs[0]||validYrs[0],m:0,d:1};
    st.drEnd={y:sliceYrs[sliceYrs.length-1]||validYrs[validYrs.length-1],m:11,d:31};
    document.getElementById("bY").textContent=sliceYrs.length+" years ▾";
    document.getElementById("availCntLbl").textContent=validYrs.length+" ("+validYrs[0]+"–"+validYrs[validYrs.length-1]+")";

    initCalControls();
    renderYearCheckboxes();
    badge.style.background="#dcfce7";badge.style.color="#166534";
    badge.textContent="● Date Reale Live: "+sym+" ("+validYrs.length+" ani)";
    calc();
    const av=document.getElementById("alphaView");
    if(av && av.style.display==="block" && typeof runAlphaCycle==="function")runAlphaCycle();
  }catch(err){
    badge.style.background="#fee2e2";badge.style.color="#991b1b";
    badge.textContent="❌ "+err.message;
  }
}

function toggleDR(){document.getElementById("fltBar").classList.remove("open");document.getElementById("bFlt").classList.remove("gry");const pop=document.getElementById("drPop");pop.classList.toggle("open");if(pop.classList.contains("open"))renderCals();}
function closeDR(){document.getElementById("drPop").classList.remove("open");}
function initCalControls(){
  const yrsOpt=st.availYrs.map(y=>"<option value='"+y+"'>"+y+"</option>").join("");
  const mosOpt=mFull.map((m,i)=>"<option value='"+i+"'>"+m+"</option>").join("");
  document.getElementById("calSY").innerHTML=yrsOpt;document.getElementById("calEY").innerHTML=yrsOpt;
  document.getElementById("calSM").innerHTML=mosOpt;document.getElementById("calEM").innerHTML=mosOpt;
  document.getElementById("calSY").value=st.drStart.y;document.getElementById("calSM").value=st.drStart.m;
  document.getElementById("calEY").value=st.drEnd.y;document.getElementById("calEM").value=st.drEnd.m;
}
function stepCal(side,unit,delta){
  const yEl=document.getElementById(side==="s"?"calSY":"calEY"),mEl=document.getElementById(side==="s"?"calSM":"calEM");
  let y=parseInt(yEl.value,10),m=parseInt(mEl.value,10);
  if(unit==="y")y+=delta;else{m+=delta;if(m<0){m=11;y--;}if(m>11){m=0;y++;}}
  if(st.availYrs.includes(y)){yEl.value=y;if(side==="s")st.drStart.y=y;else st.drEnd.y=y;}
  mEl.value=m;if(side==="s")st.drStart.m=m;else st.drEnd.m=m;renderCals();
}
function renderCals(){
  ["s","e"].forEach(side=>{
    const y=parseInt(document.getElementById(side==="s"?"calSY":"calEY").value,10),m=parseInt(document.getElementById(side==="s"?"calSM":"calEM").value,10);
    const daysInM=new Date(y,m+1,0).getDate(),cur=side==="s"?st.drStart:st.drEnd;let html="";
    for(let d=1;d<=daysInM;d++){const isSel=(cur.y===y&&cur.m===m&&cur.d===d);html+="<div class='cal-day"+(isSel?" sel":"")+"' onclick=\"pickCalDay('"+side+"',"+y+","+m+","+d+")\">"+d+"</div>";}
    document.getElementById(side==="s"?"calSGrid":"calEGrid").innerHTML=html;
  });
}
function pickCalDay(side,y,m,d){if(side==="s")st.drStart={y,m,d};else st.drEnd={y,m,d};renderCals();}
function setPresetYrs(cnt){
  const slice=cnt>=st.availYrs.length?[...st.availYrs]:st.availYrs.slice(-cnt);if(!slice.length)return;
  st.drStart={y:slice[0],m:0,d:1};st.drEnd={y:slice[slice.length-1],m:11,d:31};
  document.getElementById("calSY").value=st.drStart.y;document.getElementById("calSM").value=0;
  document.getElementById("calEY").value=st.drEnd.y;document.getElementById("calEM").value=11;renderCals();
}
function applyDR(){
  const y1=Math.min(st.drStart.y,st.drEnd.y),y2=Math.max(st.drStart.y,st.drEnd.y),chosen=st.availYrs.filter(y=>y>=y1&&y<=y2);
  if(chosen.length){st.selectedYrs=new Set(chosen);document.getElementById("bY").textContent=chosen.length+" years ▾";renderYearCheckboxes();calc();}
  closeDR();
}
function toggleFlt(){closeDR();const bar=document.getElementById("fltBar"),btn=document.getElementById("bFlt");bar.classList.toggle("open");btn.classList.toggle("gry",bar.classList.contains("open"));}
function renderYearCheckboxes(){
  document.getElementById("yrCheckboxes").innerHTML=[...st.availYrs].reverse().map(y=>"<label class='yr-item'><input type='checkbox' "+(st.selectedYrs.has(y)?"checked":"")+" onchange='toggleSingleYr("+y+",this.checked)'> "+y+"</label>").join("");
}
function toggleSingleYr(y,checked){if(checked)st.selectedYrs.add(y);else st.selectedYrs.delete(y);document.getElementById("bY").textContent=st.selectedYrs.size+" years ▾";calc();}
function setAllYrs(flag){st.selectedYrs=flag?new Set(st.availYrs):new Set();document.getElementById("bY").textContent=st.selectedYrs.size+" years ▾";renderYearCheckboxes();calc();}
function filterCycle(type){
  const res=new Set();
  st.availYrs.forEach(y=>{
    const arr=st.byYear[y],yrRet=(arr[arr.length-1].c-arr[0].c)/arr[0].c;
    if(type==="bull"&&yrRet>0)res.add(y);if(type==="bear"&&yrRet<=0)res.add(y);
    if(type==="even"&&y%2===0)res.add(y);if(type==="odd"&&y%2!==0)res.add(y);
    if(["elec","post","mid","pre"].includes(type)&&matchesElectionCycle(y,type))res.add(y);
  });
  st.selectedYrs=res;document.getElementById("bY").textContent=res.size+" years ▾";renderYearCheckboxes();calc();
}

function findTradingIdx(arr,targetDoy){for(let i=0;i<arr.length;i++)if(arr[i].doy>=targetDoy)return i;return arr.length-1;}
function resetOpt(){st.sDoy=120;st.eDoy=229;st.dir="long";updB();calc();}
function setDir(d){st.dir=d;updB();calc();}
function updB(){document.getElementById("bL").className="btn"+(st.dir==="long"?" act":"");document.getElementById("bS").className="btn"+(st.dir==="short"?" shrt":"");}
function shiftD(d){const sp=((st.eDoy-st.sDoy)+365)%365;st.sDoy=(st.sDoy+d+365)%365;st.eDoy=(st.sDoy+sp)%365;calc();}
function setV(id,v,suf){const el=document.getElementById(id),c=Math.max(-999,Math.min(999,v));el.textContent=(c>=0?"+":"")+c.toFixed(2)+suf;el.className="sval"+(c<0?" red":"");}

function calc(){
  const allY=st.availYrs.filter(y=>st.selectedYrs.has(y)).sort((a,b)=>a-b);
  if(!allY.length)return;
  const sD=st.sDoy,eD=st.eDoy,wraps=eD<sD,cdays=Math.max(1,wraps?(365-sD+eD):(eD-sD));
  const dec=st.byYear[allY[0]][0].c<10?4:2;

  document.getElementById("tN").textContent=st.sym;
  document.getElementById("tT").textContent=st.sym+" • "+st.exch;
  document.getElementById("cSub").textContent="Seasonal trend of "+st.sym+" over "+allY.length+" years ("+allY[0]+" – "+allY[allY.length-1]+")";
  document.getElementById("wLbl").textContent=doyToStr(sD)+" – "+doyToStr(eD);
  document.getElementById("sW").textContent=doyToStr(sD)+" – "+doyToStr(eD);

  let crv=new Array(365).fill(0);
  allY.forEach(y=>{
    const arr=st.byYear[y],base=arr[0].c;let lastC=base,ptr=0;
    for(let d=0;d<365;d++){while(ptr<arr.length&&arr[ptr].doy<=d){lastC=arr[ptr].c;ptr++;}crv[d]+=(lastC/base)*100;}
  });
  crv=crv.map(v=>v/allY.length);

  const dm=st.dir==="long"?1:-1;let dailyCum=[100],eq=100,rows=[],rets=[],tdList=[];
  allY.forEach(y=>{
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
    rets.push(pct);
    rows.push({yr:y,sd:a1[i1].dt,sp:p1.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}),ed:a2[i2].dt,ep:p2.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}),pt:(df>=0?"+":"")+df.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}),rawPt:df,pct:pct,mr:"+"+mr.toFixed(2)+"%",md:md.toFixed(2)+"%"});
  });
  st.rows=rows;if(!rets.length)return;

  const w=rets.filter(r=>r>0),l=rets.filter(r=>r<=0),wr=(w.length/rets.length)*100;
  const avg=rets.reduce((s,v)=>s+v,0)/rets.length;
  const srt=[...rets].sort((x,y)=>x-y),mid=Math.floor(srt.length/2),med=srt.length%2!==0?srt[mid]:(srt[mid-1]+srt[mid])/2;
  const totP=rows.reduce((s,r)=>s+r.rawPt,0),avgP=totP/rows.length;
  const ag=w.length?w.reduce((s,v)=>s+v,0)/w.length:0,al=l.length?l.reduce((s,v)=>s+v,0)/l.length:0;
  const ann=(Math.pow(Math.max(0.1,1+avg/100),365/cdays)-1)*100,annG=(Math.pow(Math.max(0.1,1+ag/100),365/cdays)-1)*100,annL=(Math.pow(Math.max(0.1,1+Math.abs(al)/100),365/cdays)-1)*100;
  const std=Math.sqrt(rets.reduce((s,v)=>s+Math.pow(v-avg,2),0)/rets.length)||0.01,avgTD=Math.round(tdList.reduce((s,v)=>s+v,0)/tdList.length),timeMkt=(cdays/365)*100;

  document.getElementById("dA").setAttribute("stroke-dasharray",wr.toFixed(0)+",100");
  document.getElementById("dT").textContent=wr.toFixed(0)+"%";
  document.getElementById("wP").textContent=timeMkt.toFixed(2)+"%";
  document.getElementById("lP").textContent=(100-timeMkt).toFixed(2)+"%";
  setV("kAnn",ann,"%");document.getElementById("kWin").textContent=wr.toFixed(2)+"%";setV("kAvg",avg,"%");setV("kMed",med,"%");setV("kAG",annG,"%");setV("kAL",annL,"%");
  document.getElementById("kTot").textContent=(totP>=0?"+":"")+totP.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec});
  document.getElementById("kAvP").textContent=(avgP>=0?"+":"")+avgP.toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec});
  document.getElementById("kGn").textContent=w.length;document.getElementById("kLs").textContent=l.length;
  document.getElementById("kAvG").textContent="+"+ag.toFixed(2)+"%";document.getElementById("kAvL").textContent=al.toFixed(2)+"%";
  document.getElementById("kMxG").textContent="+"+Math.max(...rets).toFixed(2)+"%";document.getElementById("kMxL").textContent=Math.min(...rets).toFixed(2)+"%";
  document.getElementById("kTrd").textContent=rows.length;document.getElementById("kTD").textContent=avgTD;document.getElementById("kDys").textContent=cdays;
  document.getElementById("kVol").textContent=std.toFixed(2)+"%";document.getElementById("kShp").textContent=((avg/std)*Math.sqrt(365/cdays)).toFixed(2);
  document.getElementById("kDD").textContent=Math.min(...rows.map(r=>parseFloat(r.md))).toFixed(2)+"%";

  document.getElementById("tB").innerHTML=rows.map(r=>{const c=r.pct>=0?"pos":"neg";return"<tr><td>"+r.sd+"</td><td>"+r.sp+"</td><td>"+r.ed+"</td><td>"+r.ep+"</td><td class='"+c+"'>"+r.pt+"</td><td class='"+c+"'>"+(r.pct>=0?"+":"")+r.pct.toFixed(2)+"%</td><td class='pos'>"+r.mr+"</td><td class='neg'>"+r.md+"</td></tr>";}).join("");
  drawMain(crv,sD,eD);drawSub(dailyCum,rows);
}

function drawMain(pts,sD,eD){
  const w=1040,h=310,pL=36,pR=12,pT=14,pB=24,mn=Math.floor(Math.min(...pts)-1),mx=Math.ceil(Math.max(...pts)+1),sx=(w-pL-pR)/364;
  const gy=v=>h-pB-((v-mn)/(mx-mn||1))*(h-pT-pB),step=Math.max(1,Math.round((mx-mn)/7));
  let pD="M "+pL+" "+gy(pts[0]);pts.forEach((v,i)=>pD+=" L "+(pL+i*sx)+" "+gy(v));
  const aD=pD+" L "+(pL+364*sx)+" "+(h-pB)+" L "+pL+" "+(h-pB)+" Z",x1=pL+sD*sx,x2=pL+eD*sx;
  let g="";for(let v=mn;v<=mx;v+=step){const y=gy(v);g+="<line x1='"+pL+"' y1='"+y+"' x2='"+(w-pR)+"' y2='"+y+"' stroke='#edf2f7'/><text x='"+(pL-5)+"' y='"+(y+3)+"' text-anchor='end' font-size='9.5' fill='#94a3b8'>"+v+"</text>";}
  mNames.forEach((m,i)=>{const mxp=pL+((i+.5)/12)*(w-pL-pR);g+="<text x='"+mxp+"' y='"+(h-7)+"' text-anchor='middle' font-size='9.5' fill='#94a3b8'>"+m+"</text>";});
  let hlSvg=eD>=sD?("<rect x='"+x1+"' y='"+pT+"' width='"+Math.max(3,x2-x1)+"' height='"+(h-pT-pB)+"' fill='rgba(0,155,176,.16)'/>"):("<rect x='"+x1+"' y='"+pT+"' width='"+(w-pR-x1)+"' height='"+(h-pT-pB)+"' fill='rgba(0,155,176,.16)'/><rect x='"+pL+"' y='"+pT+"' width='"+(x2-pL)+"' height='"+(h-pT-pB)+"' fill='rgba(0,155,176,.16)'/>");
  const box=document.getElementById("mC"),tip=document.getElementById("tip");
  box.innerHTML="<svg id='sSvg' viewBox='0 0 "+w+" "+h+"' preserveAspectRatio='none' style='width:100%;height:100%'>"+g+"<path d='"+aD+"' fill='rgba(0,155,176,.11)'/>"+hlSvg+"<path d='"+pD+"' fill='none' stroke='#009bb0' stroke-width='1.5'/><line x1='"+x1+"' y1='"+pT+"' x2='"+x1+"' y2='"+(h-pB)+"' stroke='#1e293b' stroke-width='1.6'/><line x1='"+x2+"' y1='"+pT+"' x2='"+x2+"' y2='"+(h-pB)+"' stroke='#1e293b' stroke-width='1.6'/><line id='hL' x1='0' y1='"+pT+"' x2='0' y2='"+(h-pB)+"' stroke='#94a3b8' stroke-dasharray='3,3' visibility='hidden'/></svg>";
  box.appendChild(tip);
  const svg=document.getElementById("sSvg"),hL=document.getElementById("hL"),dayEv=e=>{const r=svg.getBoundingClientRect();return Math.max(0,Math.min(364,Math.round((((e.clientX-r.left)/r.width)*w-pL)/sx)));};
  svg.onmousedown=e=>{st.drag=true;st.anc=dayEv(e);st.sDoy=st.anc;st.eDoy=Math.min(364,st.anc+5);calc();};
  svg.onmousemove=e=>{const r=svg.getBoundingClientRect(),i=dayEv(e);hL.setAttribute("x1",pL+i*sx);hL.setAttribute("x2",pL+i*sx);hL.setAttribute("visibility","visible");tip.style.display="block";tip.style.left=Math.min(r.width-120,Math.max(10,e.clientX-r.left+10))+"px";tip.style.top="10px";tip.textContent=doyToStr(i)+": "+pts[i].toFixed(2);if(st.drag&&i!==st.anc){st.sDoy=Math.min(st.anc,i);st.eDoy=Math.max(st.anc,i);calc();}};
  svg.onmouseleave=()=>{tip.style.display="none";hL.setAttribute("visibility","hidden")};window.onmouseup=()=>st.drag=false;
}

function drawSub(dailyCum,rows){
  const w=500,h=145,pL=36,pR=12,pT=10,pB=20;
  const mn=Math.floor(Math.min(...dailyCum)-1),mx=Math.ceil(Math.max(...dailyCum)+1),sc=(w-pL-pR)/Math.max(1,dailyCum.length-1);
  const gy=v=>h-pB-((v-mn)/(mx-mn||1))*(h-pT-pB);
  let cg="";for(let i=0;i<=4;i++){const v=mn+(i/4)*(mx-mn),y=gy(v);cg+="<line x1='"+pL+"' y1='"+y+"' x2='"+(w-pR)+"' y2='"+y+"' stroke='#edf2f7'/><text x='"+(pL-4)+"' y='"+(y+3)+"' text-anchor='end' font-size='8.5' fill='#94a3b8'>"+Math.round(v)+"</text>";}
  let cp="M "+pL+" "+gy(dailyCum[0]);dailyCum.forEach((v,i)=>cp+=" L "+(pL+i*sc)+" "+gy(v));
  const stepLbl=Math.max(1,Math.ceil(rows.length/12)),yrSlot=(w-pL-pR)/rows.length;
  rows.forEach((r,i)=>{if(i%stepLbl===0)cg+="<text x='"+(pL+(i+0.5)*yrSlot)+"' y='"+(h-5)+"' text-anchor='middle' font-size='8.5' fill='#94a3b8'>"+String(r.yr).slice(2)+"</text>";});
  document.getElementById("cumC").innerHTML="<svg viewBox
