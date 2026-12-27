const SCR_PROFILES_LS_KEY = "seasonax_scr_profiles_v1";

function getAllScreenerProfiles(){
  let merged = {};
  if(typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && typeof SAVED_SCREENER_PROFILES === "object"){
    Object.keys(SAVED_SCREENER_PROFILES).forEach(k => {
      if(k !== "__STICKY_FILTERS__") merged[k] = SAVED_SCREENER_PROFILES[k];
    });
  }
  try{
    const local = JSON.parse(localStorage.getItem(SCR_PROFILES_LS_KEY) || "null");
    if(local && typeof local === "object"){
      Object.keys(local).forEach(k => {
        if(k !== "__STICKY_FILTERS__") merged[k] = local[k];
      });
    }
  }catch(e){}
  return merged;
}

function populateScreenerProfileDropdown(selectedName){
  const sel = document.getElementById("scrProfileSel");
  if(!sel) return;
  const profiles = getAllScreenerProfiles();
  const names = Object.keys(profiles).sort((a, b) => a.localeCompare(b));
  sel.innerHTML = `<option value="">-- Alege profil --</option>` +
    names.map(n => `<option value="${n.replace(/"/g, "&quot;")}" ${n === selectedName ? "selected" : ""}>${n}</option>`).join("");
}

function applyScreenerProfile(name){
  if(!name) return;
  const profiles = getAllScreenerProfiles();
  const p = profiles[name];
  if(!p || typeof p !== "object") return;
  if(typeof applyScreenerStickyObject === "function"){
    applyScreenerStickyObject(p);
  }
  const curDate = document.getElementById("scrStartDate")?.value;
  if(curDate && typeof syncScreenerCycleWithDate === "function") syncScreenerCycleWithDate(curDate);
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();
  if(typeof renderScreenerTable === "function") renderScreenerTable();
  if(typeof runScreener === "function") runScreener(false);
}

async function saveCurrentProfile(){
  const curSel = document.getElementById("scrProfileSel")?.value || "";
  const name = prompt("Numele profilului de Screener:", curSel || "Strategia Mea");
  if(!name || !name.trim()) return;
  const cleanName = name.trim();

  const payload = (typeof collectScreenerStickyPayload === "function") ? collectScreenerStickyPayload() : {};
  const profiles = getAllScreenerProfiles();
  profiles[cleanName] = payload;

  try{
    localStorage.setItem(SCR_PROFILES_LS_KEY, JSON.stringify(profiles));
  }catch(e){}
  populateScreenerProfileDropdown(cleanName);

  if(typeof getScrGithubCfg === "function" && getScrGithubCfg()){
    await pushProfilesToGithub(profiles);
  }
}

async function deleteCurrentProfile(){
  const sel = document.getElementById("scrProfileSel");
  const name = sel ? sel.value : "";
  if(!name){ alert("Selectează mai întâi un profil din listă."); return; }
  if(!confirm(`Ștergi profilul "${name}"?`)) return;

  const profiles = getAllScreenerProfiles();
  delete profiles[name];
  try{
    localStorage.setItem(SCR_PROFILES_LS_KEY, JSON.stringify(profiles));
  }catch(e){}
  populateScreenerProfileDropdown("");

  if(typeof getScrGithubCfg === "function" && getScrGithubCfg()){
    await pushProfilesToGithub(profiles);
  }
}

async function pushProfilesToGithub(profilesOnly){
  const cfg = (typeof getScrGithubCfg === "function") ? getScrGithubCfg() : null;
  if(!cfg || !cfg.repo || !cfg.token) return false;
  try{
    const apiUrl = "https://github.com" + cfg.repo + "/contents/profiles.js";
    const headers = { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" };
    let sha = null;
    let fullObj = Object.assign({}, profilesOnly);

    const getRes = await fetch(apiUrl + "?t=" + Date.now(), { headers });
    if(getRes.ok){
      const j = await getRes.json();
      sha = j.sha;
      if(j.content){
        const bin = atob(j.content.replace(/\s+/g, ""));
        const bytes = new Uint8Array(bin.length);
        for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const decoded = new TextDecoder().decode(bytes);
        const eqIdx = decoded.indexOf("=");
        if(eqIdx !== -1){
          let jsStr = decoded.slice(eqIdx + 1).trim();
          if(jsStr.endsWith(";")) jsStr = jsStr.slice(0, -1).trim();
          const parsed = JSON.parse(jsStr);
          if(parsed && parsed.__STICKY_FILTERS__) fullObj.__STICKY_FILTERS__ = parsed.__STICKY_FILTERS__;
        }
      }
    }

    const fileTxt = "var SAVED_SCREENER_PROFILES = " + JSON.stringify(fullObj, null, 2) + ";\n";
    const bytesOut = new TextEncoder().encode(fileTxt);
    let binOut = "";
    for(let i = 0; i < bytesOut.length; i++) binOut += String.fromCharCode(bytesOut[i]);

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Update screener profiles",
        content: btoa(binOut),
        ...(sha ? { sha } : {})
      })
    });
    if(putRes.ok){
      window.SAVED_SCREENER_PROFILES = fullObj;
      return true;
    }
  }catch(e){}
  return false;
}

async function syncProfilesFromGithub(){
  if(typeof pullScreenerStickyFromGithub === "function"){
    await pullScreenerStickyFromGithub(false);
  }
  populateScreenerProfileDropdown(document.getElementById("scrProfileSel")?.value || "");
}

(function(){
  populateScreenerProfileDropdown("");
})();
