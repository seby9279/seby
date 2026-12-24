const GH_OWNER = "seby9279";
const GH_REPO  = "seby";
const GH_PATH  = "profiles.js";

let allProfiles = (typeof SAVED_SCREENER_PROFILES !== "undefined") ? { ...SAVED_SCREENER_PROFILES } : {};
try{
  const localP = JSON.parse(localStorage.getItem("seasonax_profiles_v1") || "{}");
  allProfiles = { ...allProfiles, ...localP };
}catch(e){}

function refreshProfileDropdown(selectedName=""){
  const sel = document.getElementById("scrProfileSel");
  if(!sel) return;
  const names = Object.keys(allProfiles).sort();
  sel.innerHTML = `<option value="">-- Alege profil (${names.length}) --</option>` +
    names.map(n => `<option value="${n.replace(/"/g,'&quot;')}" ${n===selectedName?"selected":""}>${n}</option>`).join("");
  const tk = localStorage.getItem("seasonax_gh_token");
  const btn = document.getElementById("btnGhSync");
  if(btn && tk){ btn.textContent = "✅ Cloud Sync ON"; btn.style.background = "#eef2ff"; }
}

function setupGithubToken(){
  const cur = localStorage.getItem("seasonax_gh_token") || "";
  const tk = prompt("Introdu GitHub Personal Access Token (cu permisiune Contents: Read & Write pe seby9279/seby) pentru a sincroniza profilurile pe orice PC:", cur);
  if(tk === null) return;
  if(tk.trim()){
    localStorage.setItem("seasonax_gh_token", tk.trim());
    syncProfilesToGithub();
  } else {
    localStorage.removeItem("seasonax_gh_token");
  }
  refreshProfileDropdown();
}

async function syncProfilesToGithub(){
  const tk = localStorage.getItem("seasonax_gh_token");
  if(!tk) return false;
  const apiUrl = "https://github.com" + GH_OWNER + "/" + GH_REPO + "/contents/" + GH_PATH;
  try{
    let sha = "";
    const getRes = await fetch(apiUrl, { headers: { Authorization: "Bearer " + tk, Accept: "application/vnd.github+json" } });
    if(getRes.ok){
      const info = await getRes.json();
      sha = info.sha || "";
    }
    const contentStr = "var SAVED_SCREENER_PROFILES = " + JSON.stringify(allProfiles, null, 2) + ";\n";
    const b64 = btoa(unescape(encodeURIComponent(contentStr)));
    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: { Authorization: "Bearer " + tk, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Update screener profiles", content: b64, sha: sha || undefined })
    });
    return putRes.ok;
  }catch(e){
    return false;
  }
}

async function saveCurrentProfile(){
  const curSel = document.getElementById("scrProfileSel")?.value || "";
  const name = prompt("Numele profilului (ex: Midterm Dec-Feb, Tech Q1, High Win 80%):", curSel);
  if(!name || !name.trim()) return;
  const cleanName = name.trim();

  allProfiles[cleanName] = {
    market: document.getElementById("scrMarket")?.value || "all",
    startDate: document.getElementById("scrStartDate")?.value || "2026-12-24",
    years: document.getElementById("scrYears")?.value || "99",
    days: document.getElementById("scrDays")?.value || "1-90",
    cycle: document.getElementById("scrCycle")?.value || "mid",
    winFilter: document.getElementById("scrWinFilter")?.value || "0",
    dir: document.querySelector("input[name='scrDir']:checked")?.value || "long",
    dataSrc: document.getElementById("scrDataSrc")?.value || "stooq",
    acRec: document.getElementById("scrAcRec")?.value || "auto",
    acVol: document.getElementById("scrAcVol")?.value || "on",
    oddsFilter: document.getElementById("scrOddsFilter")?.value || "0",
    cycles4y: [1,2,3,4,5,6].map(i => !!document.getElementById("scrC"+i)?.checked)
  };

  localStorage.setItem("seasonax_profiles_v1", JSON.stringify(allProfiles));
  refreshProfileDropdown(cleanName);

  const synced = await syncProfilesToGithub();
  if(synced){
    alert(`Profilul "${cleanName}" a fost salvat pe GitHub Cloud! Va apărea automat de pe orice calculator.`);
  } else {
    alert(`Profilul "${cleanName}" a fost salvat local. Apasă pe "🔑 Cloud Sync" și introdu token-ul GitHub dacă vrei să apară și pe alte calculatoare.`);
  }
}

function applyScreenerProfile(name){
  if(!name || !allProfiles[name]) return;
  const p = allProfiles[name];
  const setVal = (id, v) => { const el = document.getElementById(id); if(el && v !== undefined) el.value = v; };
  setVal("scrMarket", p.market);
  setVal("scrStartDate", p.startDate);
  setVal("scrYears", p.years);
  setVal("scrDays", p.days);
  const cycEl = document.getElementById("scrCycle");
  if(cycEl && p.cycle){
    cycEl.value = p.cycle;
    cycEl.dataset.manualOverride = "1";
  }
  setVal("scrWinFilter", p.winFilter);
  setVal("scrDataSrc", p.dataSrc);
  setVal("scrAcRec", p.acRec);
  setVal("scrAcVol", p.acVol);
  setVal("scrOddsFilter", p.oddsFilter);
  if(p.dir){
    const r = document.querySelector(`input[name='scrDir'][value='${p.dir}']`);
    if(r) r.checked = true;
  }
  if(Array.isArray(p.cycles4y)){
    p.cycles4y.forEach((chk, idx) => {
      const cb = document.getElementById("scrC"+(idx+1));
      if(cb) cb.checked = chk;
    });
  }
  runScreener(false);
}

async function deleteCurrentProfile(){
  const sel = document.getElementById("scrProfileSel");
  const name = sel?.value;
  if(!name || !allProfiles[name]) return;
  if(!confirm(`Ștergi profilul "${name}"?`)) return;
  delete allProfiles[name];
  localStorage.setItem("seasonax_profiles_v1", JSON.stringify(allProfiles));
  refreshProfileDropdown();
  await syncProfilesToGithub();
}

function exportScreenerCSV(){
  if(!st.scrResults.length) return;
  const hd = ["Rank,Symbol,Instrument,Average %,4Y Quant %,4Y Real Odds %,4Y Hit %,Months,4Y Cycles,Annualized %,4Y Vol Factor,Median %,Start,End,Days,Win Rate %,Winners,Trades,Sharpe"];
  const ln = st.scrResults.map((r,i) => [
    i+1, r.sym, `"${r.name}"`,
    r.avg.toFixed(2)+"%", (r.qRet||0).toFixed(2)+"%",
    (r.rOdds||50).toFixed(0)+"%", (r.hitP||0).toFixed(0)+"%",
    (r.days/30.4375).toFixed(1), (r.cycCnt||0), r.ann.toFixed(2)+"%",
    (r.vFac||1).toFixed(2)+"x", r.med.toFixed(2)+"%", r.startStr, r.endStr, r.days,
    r.winRatio.toFixed(1)+"%", r.winners, r.trades, r.sharpe.toFixed(2)
  ].join(","));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([hd.concat(ln).join("\n")], {type:"text/csv"}));
  a.download = "seasonax_screener_export.csv";
  a.click();
}

function saveDBFile(){
  const slimAll = {};
  Object.keys(st.cache).forEach(sym => { slimAll[sym] = packToSlim(st.cache[sym]); });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["var SP500_PRELOADED_DB = " + JSON.stringify(slimAll) + ";"], {type:"application/javascript"}));
  a.download = "sp500_db.js";
  a.click();
}

function loadDBFile(inp){
  const file = inp.files?.[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    try{
      let txt = e.target.result.trim();
      if(txt.startsWith("var ")) txt = txt.replace(/^var\s+\w+\s*=\s*/, "").replace(/;\s*$/, "");
      const obj = JSON.parse(txt);
      Object.keys(obj).forEach(sym => { st.cache[sym] = slimToPack(obj[sym]); });
      await saveAllToDB();
      runScreener(false);
    }catch(err){ alert("Fișier invalid!"); }
  };
  reader.readAsText(file);
}

async function bootScreenerApp(){
  const dtEl = document.getElementById("scrStartDate");
  if(dtEl){
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    dtEl.value = `${yyyy}-${mm}-${dd}`;
  }
  const daysEl = document.getElementById("scrDays");
  if(daysEl) daysEl.value = "1-90";
  const yrsEl = document.getElementById("scrYears");
  if(yrsEl) yrsEl.value = "99";
  const srcEl = document.getElementById("scrDataSrc");
  if(srcEl) srcEl.value = "stooq";
  if(typeof syncCycleDropdownWithDate === "function") syncCycleDropdownWithDate(true);
  if(typeof refreshProfileDropdown === "function") refreshProfileDropdown();
  if(st.dbReady) await st.dbReady;
  const params = new URLSearchParams(window.location.search);
  const qSym = params.get("sym");
  if(qSym){
    const qSDoy  = params.has("sDoy")  ? parseInt(params.get("sDoy"), 10)  : undefined;
    const qEDoy  = params.has("eDoy")  ? parseInt(params.get("eDoy"), 10)  : undefined;
    const qDir   = params.get("dir")   || undefined;
    const qYrs   = params.has("yrs")   ? parseInt(params.get("yrs"), 10)   : undefined;
    const qCycle = params.get("cycle") || undefined;
    switchView("chart");
    loadLive(qSym.toUpperCase(), qSDoy, qEDoy, qDir, qYrs, qCycle);
  } else if(typeof runScreener === "function"){
    runScreener(false);
  }
}

if(document.readyState === "complete"){
  bootScreenerApp();
} else {
  window.addEventListener("load", bootScreenerApp);
}
