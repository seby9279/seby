function setDir(d){ st.dir = d; updB(); calc(); }
function updB(){
  const bL = document.getElementById("bL");
  const bS = document.getElementById("bS");
  if(bL) bL.className = "btn" + (st.dir === "long" ? " act" : "");
  if(bS) bS.className = "btn" + (st.dir === "short" ? " shrt" : "");
}
function shiftD(delta){
  st.scrYrOffset = 0;
  st.noSelection = false;
  st.sDoy = (st.sDoy + delta + 365) % 365;
  st.eDoy = (st.eDoy + delta + 365) % 365;
  calc();
}
function shiftChart(delta){
  if(st.viewStartDoy === undefined || st.viewStartDoy === null){
    st.viewStartDoy = 0;
  }
  st.viewStartDoy = (st.viewStartDoy + delta + 365) % 365;
  calc();
}
function resetOpt(){
  st.scrYrOffset = 0;
  st.sDoy = 0;
  st.eDoy = 364;
  st.noSelection = true;
  st.viewStartDoy = 0;
  st.dir = "long";
  updB();
  calc();
}
function toggleFlt(){
  const bar = document.getElementById("fltBar");
  const btn = document.getElementById("bFlt");
  if(bar) bar.classList.toggle("open");
  if(btn) btn.classList.toggle("gry");
}
function toggleDR(){
  const pop = document.getElementById("drPop");
  if(pop) pop.classList.toggle("open");
  closePatPop();
}
function closeDR(){
  const pop = document.getElementById("drPop");
  if(pop) pop.classList.remove("open");
}

let patTmpS = 120, patTmpE = 229;

function togglePatPop(){
  const pop = document.getElementById("patPop");
  if(!pop) return;
  const opening = !pop.classList.contains("open");
  closeDR();
  if(opening){
    patTmpS = st.noSelection ? 120 : st.sDoy;
    patTmpE = st.noSelection ? 229 : st.eDoy;
    const smSel = document.getElementById("patSM");
    const emSel = document.getElementById("patEM");
    if(smSel && !smSel.options.length){
      smSel.innerHTML = mFull.map((m, i) => `<option value="${i}">${m}</option>`).join("");
      emSel.innerHTML = mFull.map((m, i) => `<option value="${i}">${m}</option>`).join("");
    }
    const sInfo = doyToMonthDay(patTmpS);
    const eInfo = doyToMonthDay(patTmpE);
    smSel.value = sInfo.m;
    emSel.value = eInfo.m;
    renderPatCals();
    pop.classList.add("open");
  } else {
    pop.classList.remove("open");
  }
}

function closePatPop(){
  const pop = document.getElementById("patPop");
  if(pop) pop.classList.remove("open");
}

function doyToMonthDay(doy){
  let d = ((doy % 365) + 365) % 365, m = 0;
  while(m < 11 && d >= mDays[m]){ d -= mDays[m]; m++; }
  return { m, d: d + 1 };
}

function stepPatM(side, dir){
  const sel = document.getElementById(side === "s" ? "patSM" : "patEM");
  if(!sel) return;
  sel.value = (parseInt(sel.value, 10) + dir + 12) % 12;
  renderPatCals();
}

function renderPatCals(){
  ["s", "e"].forEach(side => {
    const mSel = document.getElementById(side === "s" ? "patSM" : "patEM");
    const grid = document.getElementById(side === "s" ? "patSGrid" : "patEGrid");
    if(!mSel || !grid) return;
    const m = parseInt(mSel.value, 10);
    const daysInM = mDays[m];
    const firstDow = new Date(2026, m, 1).getDay();
    const curDoy = side === "s" ? patTmpS : patTmpE;
    const curMD = doyToMonthDay(curDoy);

    let html = "";
    for(let i = 0; i < firstDow; i++) html += `<div></div>`;
    for(let d = 1; d <= daysInM; d++){
      const sel = (curMD.m === m && curMD.d === d) ? " sel" : "";
      html += `<div class="cal-day${sel}" onclick="pickPatDay('${side}',${m},${d})">${d}</div>`;
    }
    grid.innerHTML = html;
  });
}

function pickPatDay(side, m, d){
  const doy = dateToDoy(2026, m + 1, d);
  if(side === "s") patTmpS = doy;
  else patTmpE = doy;
  renderPatCals();
}

function applyPatDates(){
  st.scrYrOffset = 0;
  st.noSelection = false;
  st.sDoy = patTmpS;
  st.eDoy = patTmpE;
  st.viewStartDoy = 0;
  closePatPop();
  calc();
}

function initCalControls(){
  const minY = st.availYrs[0] || 1980, maxY = st.availYrs[st.availYrs.length - 1] || 2026;
  let yOpts = "";
  for(let y = minY; y <= maxY; y++) yOpts += `<option value="${y}">${y}</option>`;
  const mOpts = mFull.map((m, i) => `<option value="${i}">${m}</option>`).join("");
  ["calSY", "calEY"].forEach(id => { const el = document.getElementById(id); if(el) el.innerHTML = yOpts; });
  ["calSM", "calEM"].forEach(id => { const el = document.getElementById(id); if(el) el.innerHTML = mOpts; });
  syncCalDropdowns();
  renderCals();
}

function syncCalDropdowns(){
  document.getElementById("calSY").value = st.drStart.y;
  document.getElementById("calSM").value = st.drStart.m;
  document.getElementById("calEY").value = st.drEnd.y;
  document.getElementById("calEM").value = st.drEnd.m;
}

function stepCal(side, unit, dir){
  const obj = side === "s" ? st.drStart : st.drEnd;
  if(unit === "y") obj.y = Math.max(st.availYrs[0], Math.min(st.availYrs[st.availYrs.length - 1], obj.y + dir));
  else { obj.m += dir; if(obj.m < 0){ obj.m = 11; obj.y--; } if(obj.m > 11){ obj.m = 0; obj.y++; } }
  syncCalDropdowns();
  renderCals();
  if(typeof getElectionCycleForYear === "function"){
    st.activeChartCycle = getElectionCycleForYear(obj.y);
  }
}

function renderCals(){
  ["s", "e"].forEach(side => {
    const obj = side === "s" ? st.drStart : st.drEnd;
    obj.y = parseInt(document.getElementById(side === "s" ? "calSY" : "calEY").value, 10);
    obj.m = parseInt(document.getElementById(side === "s" ? "calSM" : "calEM").value, 10);
    const daysInM = new Date(obj.y, obj.m + 1, 0).getDate();
    let html = "";
    for(let d = 1; d <= daysInM; d++) html += `<div class="cal-day${d === obj.d ? " sel" : ""}" onclick="pickDay('${side}',${d})">${d}</div>`;
    document.getElementById(side === "s" ? "calSGrid" : "calEGrid").innerHTML = html;
  });
}

function pickDay(side, d){
  const obj = side === "s" ? st.drStart : st.drEnd;
  obj.d = d;
  if(typeof getElectionCycleForYear === "function"){
    st.activeChartCycle = getElectionCycleForYear(obj.y);
  }
  renderCals();
}

function setPresetYrs(n){
  const maxYr = st.availYrs[st.availYrs.length - 1] || 2026;
  const sub = n >= 90 ? [...st.availYrs] : st.availYrs.filter(y => y >= maxYr - n + 1);
  st.drStart = { y: sub[0] || st.availYrs[0], m: 0, d: 1 };
  st.drEnd = { y: sub[sub.length - 1] || maxYr, m: 11, d: 31 };
  if(n >= 90) st.activeChartCycle = "all";
  syncCalDropdowns();
  renderCals();
}

function applyDR(){
  st.scrYrOffset = 0;
  const rangeYrs = st.availYrs.filter(y => y >= st.drStart.y && y <= st.drEnd.y);
  st.activeYearsSpan = rangeYrs.length;

  let cyc = st.activeChartCycle || "all";
  if(st.drStart.y === st.drEnd.y && typeof getElectionCycleForYear === "function"){
    cyc = getElectionCycleForYear(st.drStart.y);
    st.activeChartCycle = cyc;
  }

  const finalYrs = (cyc === "all")
    ? rangeYrs
    : rangeYrs.filter(y => matchesElectionCycle(y, cyc));

  st.selectedYrs = new Set(finalYrs.length ? finalYrs : rangeYrs);
  document.getElementById("bY").textContent = st.selectedYrs.size + " years" + (cyc && cyc !== "all" ? " (" + cyc + ")" : "") + " ▾";
  renderYearCheckboxes();
  closeDR();
  calc();
}

function renderYearCheckboxes(){
  const box = document.getElementById("yrCheckboxes");
  if(!box) return;
  const allAvail = Array.isArray(st.availYrs) ? [...st.availYrs].sort((a, b) => b - a) : [];
  const cntLbl = document.getElementById("availCntLbl");
  if(cntLbl){
    cntLbl.textContent = allAvail.length > 0
      ? (allAvail.length + " (" + allAvail[allAvail.length - 1] + "–" + allAvail[0] + ")")
      : "0";
  }
  const locked = (typeof isChartAndYearsLocked === "function" && isChartAndYearsLocked());
  box.innerHTML = allAvail.map(y =>
    `<label class="yr-item"><input type="checkbox" value="${y}" ${st.selectedYrs.has(y) ? "checked" : ""} ${locked ? "disabled" : ""} onchange="toggleYr(${y},this.checked)"> ${y}</label>`
  ).join("");
  if(typeof applyChartAndYearsLockState === "function") applyChartAndYearsLockState();
}

function toggleYr(y, chk){
  if(typeof isChartAndYearsLocked === "function" && isChartAndYearsLocked()) return;
  if(!(st.selectedYrs instanceof Set)) st.selectedYrs = new Set(st.selectedYrs || []);
  if(chk) st.selectedYrs.add(y);
  else st.selectedYrs.delete(y);
  st.activeChartCycle = "custom";
  document.getElementById("bY").textContent = st.selectedYrs.size + " years ▾";
  calc();
}

function setAllYrs(all){
  if(typeof isChartAndYearsLocked === "function" && isChartAndYearsLocked()) return;
  st.scrYrOffset = 0;
  st.selectedYrs = all ? new Set(st.availYrs) : new Set();
  st.activeChartCycle = all ? "all" : "custom";
  st.chartExamYears = 99;
  const sel = document.getElementById("chartExamYears");
  if(sel) sel.value = "99";
  st.activeYearsSpan = st.availYrs.length;
  document.getElementById("bY").textContent = st.selectedYrs.size + " years ▾";
  renderYearCheckboxes();
  calc();
}

function filterCycle(type){
  st.scrYrOffset = 0;
  const examYrs = st.chartExamYears || parseInt(document.getElementById("chartExamYears")?.value || "99", 10);
  const maxYr = st.availYrs[st.availYrs.length - 1] || 2026;
  const baseYrs = examYrs >= 90 ? [...st.availYrs] : st.availYrs.filter(y => y >= maxYr - examYrs + 1);
  st.activeYearsSpan = baseYrs.length;
  const filtered = baseYrs.filter(y => {
    if(type === "even") return y % 2 === 0;
    if(type === "odd") return y % 2 !== 0;
    if(["elec", "post", "mid", "pre"].includes(type)) return matchesElectionCycle(y, type);
    const arr = st.byYear[y];
    if(!arr || arr.length < 2) return false;
    const up = arr[arr.length - 1].c >= arr[0].c;
    return type === "bull" ? up : !up;
  });
  st.selectedYrs = new Set(filtered);
  st.activeChartCycle = (["elec", "post", "mid", "pre"].includes(type)) ? type : "custom";
  document.getElementById("bY").textContent = st.selectedYrs.size + " years (" + type + ") ▾";
  renderYearCheckboxes();
  calc();
}

function expCSV(){
  if(!Array.isArray(st.rows) || !st.rows.length){
    alert("Nu există date de exportat.");
    return;
  }
  const csv = "Start Date,Start Price,End Date,End Price,Max Rise %,Max Drop %,Profit,Profit %,4Y Vol Factor,4Y Hit Target\n" +
    st.rows.map(r => `${r.sDt},${r.sP},${r.eDt},${r.eP},${(r.rise || 0).toFixed(2)},${(r.drop || 0).toFixed(2)},${(r.prof || 0).toFixed(2)},${(r.pct || 0).toFixed(2)},${(r.volFactor || 1).toFixed(2)},${r.hitTarget === null ? "N/A" : (r.hitTarget ? "Hit" : "Miss")}`).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = st.sym + "_seasonax_4y.csv";
  a.click();
}
