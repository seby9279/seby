const PROF_LS_KEY = "seasonax_4y_profiles_v1";
const GH_CFG_KEY  = "seasonax_4y_gh_cfg_v1";

function getAllProfiles(){
  const base = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES) ? {...SAVED_SCREENER_PROFILES} : {};
  try{
    const local = JSON.parse(localStorage.getItem(PROF_LS_KEY) || "{}");
    Object.assign(base, local);
  }catch(e){}
  return base;
}

function refreshProfileDropdown(selectedName=""){
  const sel = document.getElementById("scrProfileSel");
  if(!sel) return;
  const profs = getAllProfiles();
  const names = Object.keys(profs).sort();
  sel.innerHTML = `<option value="">-- Alege profil (${names.length}) --</option>` +
    names.map(n => `<option value="${n.replace(/"/g,'&quot;')}" ${n===selectedName?"selected":""}>${n}</option>`).join("");
  const ghBtn = document.getElementById("btnGhSync");
  if(ghBtn && localStorage.getItem(GH_CFG_KEY)){
    ghBtn.textContent = "✅ Cloud Sync";
    ghBtn.style.background = "#eef2ff";
  }
}

function captureCurrentProfile(){
  return {
    market: document.getElementById("scrMarket").value,
    startDate: document.getElementById("scrStartDate").value,
    years: document.getElementById("scrYears").value,
    days: document.getElementById("scrDays").value,
    cycle: document.getElementById("scrCycle").value,
    winFilter: document.getElementById("scrWinFilter").value,
    dir: document.querySelector("input[name='scrDir']:checked")?.value || "long",
    dataSrc: document.getElementById("scrDataSrc").value,
    acRec: document.getElementById("scrAcRec").value,
    acVol: document.getElementById("scrAcVol").value,
    minTargetAvg: document.getElementById("scrMinTargetAvg")?.value ?? "7",
    oddsFilter: document.getElementById("scrOddsFilter").value,
    minCycles: document.getElementById("scrMinCycles")?.value || "3",
    c1: document.getElementById("scrC1").checked,
    c2: document.getElementById("scrC2").checked,
    c3: document.getElementById("scrC3").checked,
    c4: document.getElementById("scrC4").checked,
    c5: document.getElementById("scrC5").checked,
    c6: document.getElementById("scrC6").checked
  };
}

function applyScreenerProfile(name){
  if(!name) return;
  const profs = getAllProfiles();
  const p = profs[name];
  if(!p) return;
  if(p.market) document.getElementById("scrMarket").value = p.market;
  if(p.startDate) document.getElementById("scrStartDate").value = p.startDate;
  if(p.years) document.getElementById("scrYears").value = p.years;
  if(p.days) document.getElementById("scrDays").value = p.days;
  if(p.cycle) document.getElementById("scrCycle").value = p.cycle;
  if(p.winFilter !== undefined) document.getElementById("scrWinFilter").value = p.winFilter;
  if(p.dir){
    const r = document.querySelector(`input[name='scrDir'][value='${p.dir}']`);
    if(r) r.checked = true;
  }
  if(p.dataSrc) document.getElementById("scrDataSrc").value = p.dataSrc;
  if(p.acRec) document.getElementById("scrAcRec").value = p.acRec;
  if(p.acVol) document.getElementById("scrAcVol").value = p.acVol;
  if(p.minTargetAvg !== undefined && document.getElementById("scrMinTargetAvg")){
    document.getElementById("scrMinTargetAvg").value = p.minTargetAvg;
  }
  if(p.oddsFilter !== undefined) document.getElementById("scrOddsFilter").value = p.oddsFilter;
  if(p.minCycles !== undefined && document.getElementById("scrMinCycles")){
    document.getElementById("scrMinCycles").value = p.minCycles;
  }
  ["c1","c2","c3","c4","c5","c6"].forEach((k, idx) => {
    const el = document.getElementById("scrC" + (idx+1));
    if(el && p[k] !== undefined) el.checked = !!p[k];
  });
  runScreener(false);
}

async function saveCurrentProfile(){
  const curSel = document.getElementById("scrProfileSel").value;
  const name = prompt("Numele profilului (ex: Midterm Dec-Mar Long):", curSel || "Strategie 4Y");
  if(!name || !name.trim()) return;
  const cleanName = name.trim();
  const profs = getAllProfiles();
  profs[cleanName] = captureCurrentProfile();
  localStorage.setItem(PROF_LS_KEY, JSON.stringify(profs));
  refreshProfileDropdown(cleanName);
  await pushProfilesToGithub(profs);
}

async function deleteCurrentProfile(){
  const name = document.getElementById("scrProfileSel").value;
  if(!name){ alert("Selectează mai întâi un profil din listă."); return; }
  if(!confirm("Ștergi profilul '" + name + "'?")) return;
  const profs = getAllProfiles();
  delete profs[name];
  localStorage.setItem(PROF_LS_KEY, JSON.stringify(profs));
  refreshProfileDropdown("");
  await pushProfilesToGithub(profs);
}

function setupGithubToken(){
  let existing = {};
  try{ existing = JSON.parse(localStorage.getItem(GH_CFG_KEY) || "{}"); }catch(e){}
  const repo = prompt("Repository GitHub (format: utilizator/nume-repo):", existing.repo || "seby9279/seby9279.github.io");
  if(!repo) return;
  const token = prompt("GitHub Personal Access Token (cu permisiune 'repo'):", existing.token || "");
  if(!token) return;
  localStorage.setItem(GH_CFG_KEY, JSON.stringify({ repo: repo.trim(), token: token.trim() }));
  refreshProfileDropdown(document.getElementById("scrProfileSel").value);
  pushProfilesToGithub(getAllProfiles());
}

async function pushProfilesToGithub(profs){
  let cfg = null;
  try{ cfg = JSON.parse(localStorage.getItem(GH_CFG_KEY) || "null"); }catch(e){}
  if(!cfg || !cfg.repo || !cfg.token) return;
  const badge = document.getElementById("statusBadge");
  try{
    const apiUrl = `https://github.com{cfg.repo}/contents/profiles.js`;
    const headers = { "Authorization": "token " + cfg.token, "Accept": "application/vnd.github.v3+json" };
    let sha = null;
    const getRes = await fetch(apiUrl, { headers });
    if(getRes.ok){ const j = await getRes.json(); sha = j.sha; }
    const fileTxt = "var SAVED_SCREENER_PROFILES = " + JSON.stringify(profs, null, 2) + ";\n";
    const b64 = btoa(unescape(encodeURIComponent(fileTxt)));
    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Sync screener profiles", content: b64, ...(sha ? { sha } : {}) })
    });
    if(putRes.ok && badge){
      badge.style.background = "#dcfce7"; badge.style.color = "#166534";
      badge.textContent = "☁️ Profiluri sincronizate pe GitHub!";
    }
  }catch(e){}
}

function saveDBFile(){
  const slimAll = {};
  Object.keys(st.cache).forEach(sym => { slimAll[sym] = packToSlim(st.cache[sym]); });
  const content = "var SP500_PRELOADED_DB = " + JSON.stringify(slimAll) + ";";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: "application/javascript" }));
  a.download = "sp500_db.js";
  a.click();
}

function loadDBFile(input){
  const file = input.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = async e => {
    try{
      let txt = e.target.result.trim();
      const eqIdx = txt.indexOf("=");
      if(eqIdx !== -1 && eqIdx < 40) txt = txt.slice(eqIdx + 1).trim();
      if(txt.endsWith(";")) txt = txt.slice(0, -1).trim();
      const parsed = JSON.parse(txt);
      let added = 0;
      Object.keys(parsed).forEach(sym => {
        if(parsed[sym] && (parsed[sym].y || parsed[sym].byYr)){
          st.cache[sym] = slimToPack(parsed[sym]);
          added++;
        }
      });
      saveCacheLocal();
      await writeLinkedDBFile();
      const badge = document.getElementById("statusBadge");
      badge.style.background = "#dcfce7"; badge.style.color = "#166534";
      badge.textContent = "✅ Încărcate " + added + " companii în baza locală!";
      runScreener(false);
    }catch(err){
      alert("Eroare la citirea fișierului DB: " + err.message);
    }
  };
  reader.readAsText(file);
  input.value = "";
}

async function bootScreenerApp(){
  if(st.dbReady) await st.dbReady;
  refreshProfileDropdown();

  const p = new URLSearchParams(window.location.search);
  const symParam = p.get("sym");

  if(symParam){
    const sym = symParam.trim().toUpperCase();
    const sDoy = p.get("s") !== null ? parseInt(p.get("s"), 10) : 120;
    const eDoy = p.get("e") !== null ? parseInt(p.get("e"), 10) : 229;
    const dir  = p.get("dir") || "long";
    const yrs  = p.get("yrs") !== null ? parseInt(p.get("yrs"), 10) : 35;
    const cyc  = p.get("cyc") || "all";

    const yrsEl = document.getElementById("scrYears");
    if(yrsEl) yrsEl.value = String(yrs);
    const cycEl = document.getElementById("scrCycle");
    if(cycEl) cycEl.value = cyc;
    const dirRadio = document.querySelector(`input[name='scrDir'][value='${dir}']`);
    if(dirRadio) dirRadio.checked = true;

    st.sym = sym;
    st.sDoy = sDoy;
    st.eDoy = eDoy;
    st.dir = dir;
    st.viewStartDoy = (sDoy - 140 + 365) % 365;

    document.getElementById("chartView").style.display = "block";
    document.getElementById("screenerView").style.display = "none";
    document.getElementById("tabChart").className = "nav-tab active";
    document.getElementById("tabScreener").className = "nav-tab";

    await loadLive(sym, sDoy, eDoy, dir, yrs, cyc);
    return;
  }

  switchView("screener");
}

bootScreenerApp();
