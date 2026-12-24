const M_MAP = {Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};

function parseItemMonthDay(pt){
  if(pt && pt.dt){
    const parts = pt.dt.split(" ");
    if(parts.length >= 2 && M_MAP[parts[1]] !== undefined){
      return { m: M_MAP[parts[1]], d: parseInt(parts[0], 10) };
    }
  }
  return doyToMD(pt.doy);
}

function findTradingIdx(arr, targetDoy){
  if(!arr || !arr.length) return 0;
  const tgt = doyToMD(targetDoy);
  const tgtScore = tgt.m * 32 + tgt.d;

  // Caută exact ziua calendaristică (Luna + Ziua) sau prima zi bursieră URMĂTOARE (>= target)
  for(let i = 0; i < arr.length; i++){
    const md = parseItemMonthDay(arr[i]);
    const score = md.m * 32 + md.d;
    if(score >= tgtScore) return i;
  }
  return arr.length - 1;
}

function doyToMD(doy){
  let d=((doy%365)+365)%365,m=0;
  while(m<11&&d>=mDays[m]){d-=mDays[m];m++}
  return {m,d:d+1};
}

function setV(id,v,s){const e=document.getElementById(id);if(!e)return;e.textContent=(v>=0?"+":"")+v.toFixed(2)+s;e.className=v>=0?"sval":"sval red"}
function setDir(d){st.dir=d;updB();calc()}
function updB(){const bL=document.getElementById("bL"),bS=document.getElementById("bS");if(bL)bL.className="btn"+(st.dir==="long"?" act":"");if(bS)bS.className="btn"+(st.dir==="short"?" shrt":"");}
function shiftD(n){st.sDoy=(st.sDoy+n+365)%365;st.eDoy=(st.eDoy+n+365)%365;calc()}
function shiftChart(n){st.chartOffset=((st.chartOffset||0)+n+365)%365;calc()}
function resetOpt(){st.sDoy=120;st.eDoy=229;st.chartOffset=0;st.dir="long";updB();setAllYrs(true)}

// --- Calendar Dublu Pattern (Start Date - End Date, ca în Seasonax) ---
let patTemp = {sm:0, sd:1, em:2, ed:9};

function togglePatPop(e){
  if(e) e.stopPropagation();
  const p = document.getElementById("patPop");
  if(!p) return;
  const isOpen = p.style.display === "block" || p.classList.contains("open");
  if(isOpen){
    closePatPop();
    return;
  }
  p.classList.add("open");
  p.style.display = "block";
  const sObj = doyToMD(st.sDoy), eObj = doyToMD(st.eDoy);
  patTemp = {sm:sObj.m, sd:sObj.d, em:eObj.m, ed:eObj.d};
  const smEl = document.getElementById("patSM"), emEl = document.getElementById("patEM");
  if(smEl){ smEl.innerHTML = mFull.map((m,i)=>"<option value='"+i+"'>"+m+"</option>").join(""); smEl.value = patTemp.sm; }
  if(emEl){ emEl.innerHTML = mFull.map((m,i)=>"<option value='"+i+"'>"+m+"</option>").join(""); emEl.value = patTemp.em; }
  renderPatCals();
}

function closePatPop(){
  const p = document.getElementById("patPop");
  if(p){ p.classList.remove("open"); p.style.display = "none"; }
}

function stepPatM(which, delta){
  const el = document.getElementById(which==="s"?"patSM":"patEM");
  if(!el) return;
  let m = (parseInt(el.value,10) + delta + 12) % 12;
  el.value = m;
  if(which==="s"){ patTemp.sm = m; patTemp.sd = Math.min(patTemp.sd, mDays[m]); }
  else { patTemp.em = m; patTemp.ed = Math.min(patTemp.ed, mDays[m]); }
  renderPatCals();
}

function pickPatDay(which, d){
  if(which==="s") patTemp.sd = d;
  else patTemp.ed = d;
  renderPatCals();
}

function renderPatCals(){
  ["s","e"].forEach(w=>{
    const mEl = document.getElementById(w==="s"?"patSM":"patEM");
    const grid = document.getElementById(w==="s"?"patSGrid":"patEGrid");
    if(!mEl || !grid) return;
    const m = parseInt(mEl.value,10);
    if(w==="s") patTemp.sm = m; else patTemp.em = m;
    const selD = Math.min(w==="s"?patTemp.sd:patTemp.ed, mDays[m]);
    const refYr = 2026;
    const firstDow = new Date(refYr, m, 1).getDay();
    const dim = mDays[m];
    let h = "";
    for(let i=0; i<firstDow; i++) h += "<div></div>";
    for(let d=1; d<=dim; d++){
      h += "<div class='cal-day"+(d===selD?" sel":"")+"' onclick=\"pickPatDay('"+w+"',"+d+")\">"+d+"</div>";
    }
    grid.innerHTML = h;
  });
}

function applyPatDates(){
  const sM = parseInt(document.getElementById("patSM").value,10);
  const eM = parseInt(document.getElementById("patEM").value,10);
  const sD = Math.min(patTemp.sd, mDays[sM]);
  const eD = Math.min(patTemp.ed, mDays[eM]);
  st.sDoy = dateToDoy(2026, sM+1, sD);
  st.eDoy = dateToDoy(2026, eM+1, eD);
  closePatPop();
  calc();
}

setTimeout(()=>{
  const swEl = document.getElementById("sW");
  if(swEl) swEl.onclick = togglePatPop;
  document.querySelectorAll(".ctrls button").forEach(b=>{
    const txt = b.textContent.trim();
    if(txt === "<"){ b.onclick = ()=>shiftChart(-14); b.title = "Mută graficul cu 2 săptămâni înapoi"; }
    if(txt === ">"){ b.onclick = ()=>shiftChart(14);  b.title = "Mută graficul cu 2 săptămâni înainte"; }
  });
}, 100);

// --- Calendar Range Ani (10 years ▾) ---
function toggleDR(){const p=document.getElementById("drPop");if(p)p.classList.toggle("open");if(p&&p.classList.contains("open"))renderCals();}
function closeDR(){const p=document.getElementById("drPop");if(p)p.classList.remove("open");}

function initCalControls(){
  const sY=document.getElementById("calSY"),eY=document.getElementById("calEY"),sM=document.getElementById("calSM"),eM=document.getElementById("calEM");
  if(!sY)return;
  sY.innerHTML="";eY.innerHTML="";
  st.availYrs.forEach(y=>{sY.innerHTML+="<option value='"+y+"'>"+y+"</option>";eY.innerHTML+="<option value='"+y+"'>"+y+"</option>";});
  sY.value=st.drStart.y;eY.value=st.drEnd.y;
  sM.innerHTML=mFull.map((m,i)=>"<option value='"+i+"'>"+m+"</option>").join("");
  eM.innerHTML=mFull.map((m,i)=>"<option value='"+i+"'>"+m+"</option>").join("");
  sM.value=st.drStart.m;eM.value=st.drEnd.m;
}

function stepCal(which,unit,delta){
  const yEl=document.getElementById(which==="s"?"calSY":"calEY"),mEl=document.getElementById(which==="s"?"calSM":"calEM");
  if(unit==="y")yEl.value=Math.max(st.availYrs[0],Math.min(st.availYrs[st.availYrs.length-1],parseInt(yEl.value,10)+delta));
  else{let m=parseInt(mEl.value,10)+delta;if(m<0)m=11;if(m>11)m=0;mEl.value=m;}
  renderCals();
}

function renderCals(){
  ["s","e"].forEach(w=>{
    const y=parseInt(document.getElementById(w==="s"?"calSY":"calEY").value,10),m=parseInt(document.getElementById(w==="s"?"calSM":"calEM").value,10);
    const selD=w==="s"?st.drStart.d:st.drEnd.d,firstDow=new Date(y,m,1).getDay(),dim=mDays[m];
    let h="";for(let i=0;i<firstDow;i++)h+="<div></div>";
    for(let d=1;d<=dim;d++)h+="<div class='cal-day"+(d===selD?" sel":"")+"' onclick=\"pickCalDay('"+w+"',"+d+")\">"+d+"</div>";
    document.getElementById(w==="s"?"calSGrid":"calEGrid").innerHTML=h;
  });
}

function pickCalDay(w,d){
  const y=parseInt(document.getElementById(w==="s"?"calSY":"calEY").value,10),m=parseInt(document.getElementById(w==="s"?"calSM":"calEM").value,10);
  if(w==="s")st.drStart={y,m,d};else st.drEnd={y,m,d};renderCals();
}

function clearCycleHighlights(){
  document.querySelectorAll(".flt-row1 .flt-lnk").forEach(el => {
    el.classList.remove("on");
    el.style.fontWeight = "";
    el.style.color = "";
  });
}

function highlightCycleOption(type){
  clearCycleHighlights();
  if(!type || type === "all") return;
  document.querySelectorAll(".flt-row1 .flt-lnk").forEach(el => {
    const oc = el.getAttribute("onclick") || "";
    if(oc.includes("'" + type + "'")){
      el.classList.add("on");
      el.style.fontWeight = "800";
      el.style.color = "#009bb0";
    }
  });
}

function setPresetYrs(cnt){
  clearCycleHighlights();
  const slice=cnt>=st.availYrs.length?st.availYrs:st.availYrs.slice(-cnt);
  st.selectedYrs=new Set(slice);
  document.getElementById("bY").textContent=(cnt>=st.availYrs.length?"All ("+slice.length+")":slice.length+" years")+" ▾";
  renderYearCheckboxes();closeDR();calc();
}

function applyDR(){
  clearCycleHighlights();
  const y1=parseInt(document.getElementById("calSY").value,10),y2=parseInt(document.getElementById("calEY").value,10);
  const lo=Math.min(y1,y2),hi=Math.max(y1,y2);
  st.selectedYrs=new Set(st.availYrs.filter(y=>y>=lo&&y<=hi));
  document.getElementById("bY").textContent=lo+" – "+hi+" ▾";
  renderYearCheckboxes();closeDR();calc();
}

function toggleFlt(){const b=document.getElementById("fltBar");if(b)b.classList.toggle("open");document.getElementById("bFlt").classList.toggle("gry",b.classList.contains("open"));}

function renderYearCheckboxes(){
  const box=document.getElementById("yrCheckboxes");if(!box)return;
  box.innerHTML=st.availYrs.map(y=>"<label class='yr-item'><input type='checkbox' "+(st.selectedYrs.has(y)?"checked":"")+" onchange='toggleSingleYr("+y+",this.checked)'> "+y+"</label>").join("");
}

function toggleSingleYr(y,chk){clearCycleHighlights();if(chk)st.selectedYrs.add(y);else st.selectedYrs.delete(y);document.getElementById("bY").textContent=st.selectedYrs.size+" years ▾";calc();}
function setAllYrs(on){clearCycleHighlights();st.selectedYrs=new Set(on?st.availYrs:[]);document.getElementById("bY").textContent=st.selectedYrs.size+" years ▾";renderYearCheckboxes();calc();}

function filterCycle(type){
  highlightCycleOption(type);
  const res=st.availYrs.filter(y=>{
    if(type==="even")return y%2===0;if(type==="odd")return y%2!==0;
    if(type==="elec")return y%4===0;if(type==="post")return y%4===1;
    if(type==="mid")return y%4===2;if(type==="pre")return y%4===3;
    const a=st.byYear[y],ch=(a[a.length-1].c-a[0].c);return type==="bull"?ch>0:ch<=0;
  });
  st.selectedYrs=new Set(res);
  document.getElementById("bY").textContent=res.length+" years ("+type+") ▾";
  renderYearCheckboxes();
  calc();
}

function expCSV(){
  const hd=["Start date,Start price,End date,End price,Max rise,Max drop,Profit,Profit %,4Y Quant %,4Y Vol Factor,4Y Hit"];
  const ln=st.rows.map(r=>[r.sd,'"'+r.sp+'"',r.ed,'"'+r.ep+'"',r.mr,r.md,'"'+r.pt+'"',r.pct.toFixed(2)+"%",r.qPct.toFixed(2)+"%",r.vFac.toFixed(2)+"x",r.hit?"Hit":"Miss"].join(","));
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([hd.concat(ln).join("\n")],{type:"text/csv"}));a.download=st.sym+"_seasonax_4y.csv";a.click();
}
