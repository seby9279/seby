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

  document.getElementById("tB").innerHTML=rows.map(r=>{const c=r.pct>=0?"pos":"neg";return"<tr><td>"+r.sd+"</td><td>"+r.sp+"</td><td>"+r.ed+"</td><td>"+r.ep+"</td><td class='"+
