const SCR_STICKY_LS_KEY = "seasonax_scr_sticky_filters_v1";
const SCR_STICKY_TS_KEY = "seasonax_scr_sticky_ts_v1";
const SCR_PROFILES_LS_KEY = "seasonax_scr_custom_profiles_v1";
const SCR_SESSION_DATE_KEY = "seasonax_scr_session_date_v1";
const SCR_GH_API = ["https://api", "github", "com"].join(".") + "/repos/";
const SCR_GH_RAW = ["https://raw", "githubusercontent", "com"].join(".") + "/";

let scrCloudPushTimer = null;
let scrCloudPushInFlight = false;
let scrCloudPushQueued = false;

function getTodayIsoDateStr(){
  const now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
}

function getInitialScreenerDate(){
  try{
    const params = new URLSearchParams(window.location.search);
    const urlDate = params.get("scrDate");
    if(urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate)){
      sessionStorage.setItem(SCR_SESSION_DATE_KEY, urlDate);
      return urlDate;
    }
    const navEntries = (typeof performance !== "undefined" && performance.getEntriesByType)
      ? performance.getEntriesByType("navigation")
      : [];
    const navType = (navEntries && navEntries[0] && navEntries[0].type) || "";
    if(navType === "reload" || navType === "navigate"){
      sessionStorage.removeItem(SCR_SESSION_DATE_KEY);
      return getTodayIsoDateStr();
    }
    const sessDate = sessionStorage.getItem(SCR_SESSION_DATE_KEY);
    if(sessDate && /^\d{4}-\d{2}-\d{2}$/.test(sessDate)) return sessDate;
  }catch(e){}
  return getTodayIsoDateStr();
}

function collectScreenerStickyPayload(){
  let colOrder = null;
  let favList = [];
  let notesMap = {};
  try{ colOrder = JSON.parse(localStorage.getItem("seasonax_scr_col_order_v1") || "null"); }catch(e){}
  try{ favList = JSON.parse(localStorage.getItem("seasonax_scr_favorites_v1") || "[]"); }catch(e){}
  try{ notesMap = JSON.parse(localStorage.getItem("seasonax_scr_notes_v1") || "{}"); }catch(e){}
  return {
    updatedAt: Date.now(),
    market: document.getElementById("scrMarket")?.value,
    years: document.getElementById("scrYears")?.value,
    days: document.getElementById("scrDays")?.value,
    startShift: document.getElementById("scrStartShift")?.value,
    strictHist: document.getElementById("scrStrictHist")?.value,
    dir: "long",
    cycle: document.getElementById("scrCycle")?.value,
    winFilter: document.getElementById("scrWinFilter")?.value,
    maxResults: document.getElementById("scrMaxResults")?.value,
    minMarketCap: document.getElementById("scrMinMarketCap")?.value,
    maxDivPct: document.getElementById("scrMaxDivPct")?.value,
    combHitStrict: document.getElementById("scrCombHitStrict")?.value,
    minTargetAvg: document.getElementById("scrMinTargetAvg")?.value,
    maxDropLimit: document.getElementById("scrMaxDropLimit")?.value,
    dataSrc: document.getElementById("scrDataSrc")?.value,
    acRec: document.getElementById("scrAcRec")?.value,
    acVol: document.getElementById("scrAcVol")?.value,
    oddsFilter: document.getElementById("scrOddsFilter")?.value,
    minCycles: document.getElementById("scrMinCycles")?.value,
    pageSize: document.getElementById("scrPageSize")?.value,
    colOrder: Array.isArray(colOrder) ? colOrder : null,
    favorites: Array.isArray(favList) ? favList : [],
    notes: (notesMap && typeof notesMap === "object") ? notesMap : {}
  };
}

function applyScreenerStickyObject(saved, skipFavAndNotes){
  if(!saved || typeof saved !== "object") return;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if(el && val !== undefined && val !== null) el.value = String(val);
  };

  setVal("scrMarket", saved.market);
  setVal("scrYears", saved.years);

  const validDays = ["5-30", "31-60", "61-90"];
  if(saved.days && validDays.includes(String(saved.days))){
    setVal("scrDays", saved.days);
  } else {
    setVal("scrDays", "5-30");
  }

  const validShifts = ["0", "1", "2", "3"];
  if(saved.startShift !== undefined && validShifts.includes(String(saved.startShift))){
    setVal("scrStartShift", saved.startShift);
  } else {
    setVal("scrStartShift", "0");
  }

  setVal("scrStrictHist", saved.strictHist);
  setVal("scrCycle", saved.cycle);
  setVal("scrWinFilter", saved.winFilter);
  setVal("scrMaxResults", saved.maxResults);
  setVal("scrMinMarketCap", saved.minMarketCap);
  setVal("scrMaxDivPct", saved.maxDivPct);
  setVal("scrCombHitStrict", saved.combHitStrict);
  setVal("scrMinTargetAvg", saved.minTargetAvg);
  setVal("scrMaxDropLimit", saved.maxDropLimit);
  setVal("scrDataSrc", saved.dataSrc);
  setVal("scrAcRec", saved.acRec);
  setVal("scrAcVol", saved.acVol);
  setVal("scrOddsFilter", saved.oddsFilter);
  setVal("scrMinCycles", saved.minCycles);
  setVal("scrPageSize", saved.pageSize);

  if(Array.isArray(saved.colOrder) && saved.colOrder.length){
    try{ localStorage.setItem("seasonax_scr_col_order_v1", JSON.stringify(saved.colOrder)); }catch(e){}
  }
  if(!skipFavAndNotes){
    if(Array.isArray(saved.favorites)){
      try{ localStorage.setItem("seasonax_scr_favorites_v1", JSON.stringify(saved.favorites)); }catch(e){}
    }
    if(saved.notes && typeof saved.notes === "object"){
      try{ localStorage.setItem("seasonax_scr_notes_v1", JSON.stringify(saved.notes)); }catch(e){}
    }
  }
}

function getAllCustomProfilesMap(){
  const merged = {};
  if(typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && typeof SAVED_SCREENER_PROFILES === "object"){
    Object.keys(SAVED_SCREENER_PROFILES).forEach(k => {
      if(k !== "__STICKY_FILTERS__" && SAVED_SCREENER_PROFILES[k] && typeof SAVED_SCREENER_PROFILES[k] === "object"){
        merged[k] = SAVED_SCREENER_PROFILES[k];
      }
    });
  }
  try{
    const loc = JSON.parse(localStorage.getItem(SCR_PROFILES_LS_KEY) || "{}");
    if(loc && typeof loc === "object"){
      Object.keys(loc).forEach(k => {
        if(k !== "__STICKY_FILTERS__" && loc[k] && typeof loc[k] === "object"){
          merged[k] = loc[k];
        }
      });
    }
  }catch(e){}
  return merged;
}

function renderScreenerProfilesDropdown(selectedName){
  const sel = document.getElementById("scrProfileSel");
  if(!sel) return;
  const map = getAllCustomProfilesMap();
  const names = Object.keys(map).sort((a, b) => a.localeCompare(b));
  const curVal = selectedName !== undefined ? selectedName : sel.value;
  sel.innerHTML = '<option value="">-- Alege Profil --</option>' +
    names.map(n => '<option value="' + n.replace(/"/g, "&quot;") + '"' + (n === curVal ? " selected" : "") + '>' + n + '</option>').join("");
}

function applyScreenerProfile(name){
  if(!name) return;
  const map = getAllCustomProfilesMap();
  const prof = map[name];
  if(!prof) return;
  applyScreenerStickyObject(prof, true);
  const curDate = document.getElementById("scrStartDate")?.value;
  if(curDate) syncScreenerCycleWithDate(curDate);
  saveStickyScreenerFilters(false);
  if(typeof runScreener === "function") runScreener(true);
}

function saveCurrentProfile(){
  const sel = document.getElementById("scrProfileSel");
  const defaultName = (sel && sel.value) ? sel.value : "";
  const name = prompt("Numele profilului de filtre (ex: Pre-Election High Hit):", defaultName);
  if(!name || !name.trim()) return;
  const cleanName = name.trim();
  if(cleanName === "__STICKY_FILTERS__") return;

  const payload = collectScreenerStickyPayload();
  delete payload.favorites;
  delete payload.notes;

  const map = getAllCustomProfilesMap();
  map[cleanName] = payload;
  try{ localStorage.setItem(SCR_PROFILES_LS_KEY, JSON.stringify(map)); }catch(e){}
  if(typeof window.SAVED_SCREENER_PROFILES !== "object" || !window.SAVED_SCREENER_PROFILES){
    window.SAVED_SCREENER_PROFILES = {};
  }
  window.SAVED_SCREENER_PROFILES[cleanName] = payload;

  renderScreenerProfilesDropdown(cleanName);
  saveStickyScreenerFilters(true);
}

function deleteCurrentProfile(){
  const sel = document.getElementById("scrProfileSel");
  const name = sel ? sel.value : "";
  if(!name){
    alert("Selectează mai întâi un profil din listă.");
    return;
  }
  if(!confirm("Ștergi profilul '" + name + "'?")) return;
  const map = getAllCustomProfilesMap();
  delete map[name];
  try{ localStorage.setItem(SCR_PROFILES_LS_KEY, JSON.stringify(map)); }catch(e){}
  if(window.SAVED_SCREENER_PROFILES && window.SAVED_SCREENER_PROFILES[name]){
    delete window.SAVED_SCREENER_PROFILES[name];
  }
  renderScreenerProfilesDropdown("");
  saveStickyScreenerFilters(true);
}

function getScrGithubCfg(){
  try{
    const raw = JSON.parse(localStorage.getItem("seasonax_4y_gh_cfg_v1") || "null");
    if(raw && raw.repo && raw.token){
      return {
        repo: raw.repo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, ""),
        token: raw.token.trim()
      };
    }
  }catch(e){}
  return null;
}

async function pushScreenerStickyToGithub(payload){
  const cfg = getScrGithubCfg();
  if(!cfg || !cfg.repo || !cfg.token) return false;
  if(scrCloudPushInFlight){
    scrCloudPushQueued = true;
    return true;
  }
  scrCloudPushInFlight = true;
  try{
    const apiUrl = SCR_GH_API + cfg.repo + "/contents/profiles.js";
    const headers = { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" };

    for(let attempt = 0; attempt < 2; attempt++){
      let sha = null;
      let profilesObj = Object.assign({}, getAllCustomProfilesMap());

      const getRes = await fetch(apiUrl + "?t=" + Date.now() + "_" + attempt, { headers, cache: "no-store" });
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
            if(parsed && typeof parsed === "object"){
              profilesObj = Object.assign({}, parsed, getAllCustomProfilesMap());
            }
          }
        }
      }

      profilesObj.__STICKY_FILTERS__ = payload;
      const fileTxt = "var SAVED_SCREENER_PROFILES = " + JSON.stringify(profilesObj, null, 2) + ";\n";
      const bytesOut = new TextEncoder().encode(fileTxt);
      let binOut = "";
      for(let i = 0; i < bytesOut.length; i++) binOut += String.fromCharCode(bytesOut[i]);

      const putRes = await fetch(apiUrl, {
        method: "PUT",
        cache: "no-store",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Sync screener sticky filters, columns & favorites",
          content: btoa(binOut),
          ...(sha ? { sha } : {})
        })
      });
      if(putRes.ok){
        window.SAVED_SCREENER_PROFILES = profilesObj;
        return true;
      }
    }
  }catch(e){} finally {
    scrCloudPushInFlight = false;
    if(scrCloudPushQueued){
      scrCloudPushQueued = false;
      pushScreenerStickyToGithub(collectScreenerStickyPayload());
    }
  }
  return false;
}

async function pullScreenerStickyFromGithub(forceApply){
  const cfg = getScrGithubCfg();
  let remoteProfiles = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && typeof SAVED_SCREENER_PROFILES === "object")
    ? SAVED_SCREENER_PROFILES
    : null;

  if(cfg && cfg.repo && forceApply){
    try{
      let decoded = null;
      if(cfg.token){
        const res = await fetch(SCR_GH_API + cfg.repo + "/contents/profiles.js?t=" + Date.now(), {
          cache: "no-store",
          headers: { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" }
        }).catch(() => null);
        if(res && res.ok){
          const j = await res.json();
          if(j && j.content){
            const bin = atob(j.content.replace(/\s+/g, ""));
            const bytes = new Uint8Array(bin.length);
            for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            decoded = new TextDecoder().decode(bytes);
          }
        }
      }
      if(!decoded){
        const rawRes = await fetch(SCR_GH_RAW + cfg.repo + "/main/profiles.js?t=" + Date.now(), { cache: "no-store" }).catch(() => null);
        if(rawRes && rawRes.ok) decoded = await rawRes.text();
      }
      if(decoded){
        const eqIdx = decoded.indexOf("=");
        if(eqIdx !== -1){
          let jsStr = decoded.slice(eqIdx + 1).trim();
          if(jsStr.endsWith(";")) jsStr = jsStr.slice(0, -1).trim();
          const parsed = JSON.parse(jsStr);
          if(parsed && typeof parsed === "object"){
            remoteProfiles = parsed;
            window.SAVED_SCREENER_PROFILES = parsed;
            const customOnly = {};
            Object.keys(parsed).forEach(k => { if(k !== "__STICKY_FILTERS__") customOnly[k] = parsed[k]; });
            try{ localStorage.setItem(SCR_PROFILES_LS_KEY, JSON.stringify(customOnly)); }catch(e){}
            renderScreenerProfilesDropdown();
          }
        }
      }
    }catch(e){}
  }

  const remoteSticky = remoteProfiles && remoteProfiles.__STICKY_FILTERS__;
  if(!remoteSticky || typeof remoteSticky !== "object") return false;

  const localTs = Number(localStorage.getItem(SCR_STICKY_TS_KEY) || "0");
  const remoteTs = Number(remoteSticky.updatedAt) || 0;

  if(forceApply || remoteTs > localTs){
    const prevMarket = document.getElementById("scrMarket")?.value;
    const prevYears = document.getElementById("scrYears")?.value;
    const prevDays = document.getElementById("scrDays")?.value;
    const prevCycle = document.getElementById("scrCycle")?.value;
    const prevMiss = document.getElementById("scrCombHitStrict")?.value;

    try{
      localStorage.setItem(SCR_STICKY_LS_KEY, JSON.stringify(remoteSticky));
      localStorage.setItem(SCR_STICKY_TS_KEY, String(remoteTs || Date.now()));
    }catch(e){}
    applyScreenerStickyObject(remoteSticky, false);

    const curDate = document.getElementById("scrStartDate")?.value;
    if(curDate) syncScreenerCycleWithDate(curDate);

    if(typeof renderScreenerTable === "function") renderScreenerTable();

    const scanParamsChanged =
      prevMarket !== document.getElementById("scrMarket")?.value ||
      prevYears !== document.getElementById("scrYears")?.value ||
      prevDays !== document.getElementById("scrDays")?.value ||
      prevCycle !== document.getElementById("scrCycle")?.value ||
      prevMiss !== document.getElementById("scrCombHitStrict")?.value;

    if((forceApply || scanParamsChanged) && typeof runScreener === "function"){
      runScreener(true);
    }
    return true;
  }
  return false;
}

async function syncProfilesFromGithub(){
  return pullScreenerStickyFromGithub(true);
}

function saveStickyScreenerFilters(immediate){
  try{
    const data = collectScreenerStickyPayload();
    localStorage.setItem(SCR_STICKY_LS_KEY, JSON.stringify(data));
    localStorage.setItem(SCR_STICKY_TS_KEY, String(data.updatedAt));

    clearTimeout(scrCloudPushTimer);
    if(immediate){
      pushScreenerStickyToGithub(data);
    } else {
      scrCloudPushTimer = setTimeout(() => {
        pushScreenerStickyToGithub(data);
      }, 900);
    }
  }catch(e){}
}

function restoreStickyScreenerFilters(){
  try{
    const localSaved = JSON.parse(localStorage.getItem(SCR_STICKY_LS_KEY) || "null");
    const localTs = Number(localStorage.getItem(SCR_STICKY_TS_KEY) || (localSaved && localSaved.updatedAt) || "0");
    const remoteSaved = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__)
      ? SAVED_SCREENER_PROFILES.__STICKY_FILTERS__
      : null;
    const remoteTs = Number(remoteSaved && remoteSaved.updatedAt) || 0;

    let chosen = localSaved;
    if(remoteSaved && remoteTs > localTs){
      chosen = remoteSaved;
      localStorage.setItem(SCR_STICKY_LS_KEY, JSON.stringify(remoteSaved));
      localStorage.setItem(SCR_STICKY_TS_KEY, String(remoteTs));
    }
    if(chosen) applyScreenerStickyObject(chosen, false);
  }catch(e){}
}

function refreshScrCloudButtonVisual(){
  try{
    const cfg = getScrGithubCfg();
    const btn = document.getElementById("btnGhSync");
    const cfgBtn = document.getElementById("btnGhCfg");
    if(btn && cfg && cfg.repo && cfg.token){
      btn.textContent = "🔄 Sync";
      btn.style.background = "#dcfce7";
      btn.style.color = "#166534";
      btn.style.borderColor = "#86efac";
      btn.title = "Sincronizează instant setările, coloanele, favoritele și profilurile cu Cloud";
      if(cfgBtn) cfgBtn.style.display = "inline-block";
    } else if(btn){
      btn.textContent = "☁️ Cloud Sync";
      if(cfgBtn) cfgBtn.style.display = "none";
    }
  }catch(e){}
}

async function onScrCloudSyncClick(){
  const cfg = getScrGithubCfg();
  if(!cfg || !cfg.repo || !cfg.token){
    setupGithubToken();
    return;
  }
  const badge = document.getElementById("statusBadge");
  if(badge){
    badge.style.background = "#e0f2fe";
    badge.style.color = "#0369a1";
    badge.textContent = "⏳ Sincronizez cu Cloud...";
  }

  const localTs = Number(localStorage.getItem(SCR_STICKY_TS_KEY) || "0");
  const payload = collectScreenerStickyPayload();
  let pushedOk = true;
  if(localTs > 0){
    pushedOk = await pushScreenerStickyToGithub(payload);
  }

  await pullScreenerStickyFromGithub(true);
  if(typeof renderScreenerTable === "function"){
    renderScreenerTable();
  }
  if(badge){
    const favCnt = typeof getScreenerFavorites === "function" ? getScreenerFavorites().length : 0;
    if(!pushedOk){
      badge.style.background = "#fee2e2";
      badge.style.color = "#991b1b";
      badge.textContent = "⚠️ Eroare la trimitere în GitHub (verifică token-ul cu ⚙️)!";
    } else {
      badge.style.background = "#dcfce7";
      badge.style.color = "#166534";
      badge.textContent = "✅ Sincronizat PC ↔ Telefon (" + favCnt + " favorite)!";
    }
  }
}

function setupGithubToken(){
  let cur = getScrGithubCfg() || { repo: "seby9279/seby", token: "" };
  const repo = prompt("Introdu Repository-ul GitHub (ex: seby9279/seby):", cur.repo || "seby9279/seby");
  if(!repo) return;
  const token = prompt("Introdu GitHub Token (ghp_...):", cur.token || "");
  if(!token) return;

  const cleanCfg = {
    repo: repo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, ""),
    token: token.trim()
  };
  try{ localStorage.setItem("seasonax_4y_gh_cfg_v1", JSON.stringify(cleanCfg)); }catch(e){}

  refreshScrCloudButtonVisual();
  onScrCloudSyncClick();
}

(function(){
  const scrEl = document.getElementById("screenerView");
  if(!scrEl) return;

  const initDate = getInitialScreenerDate();

  scrEl.innerHTML = `
  <div class="scr-banner">
    <h2>Seasonality Screener</h2>
    <p>Spot better seasonal opportunities faster across S&amp;P 500, STOXX Europe 600 &amp; FTSE All-World (by Market Cap) companies. It only takes one click.</p>
  </div>
  <div class="scr-sx-wrap">
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:4px">
      <div style="display:flex;align-items:center;gap:8px"><span class="tag-sx">SEASONAX FILTERS</span><span style="font-size:11px;color:#64748b">Parametrii clasici de sezonalitate anuală &amp; ciclu electoral (Long / Buy)</span></div>
      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;color:#475569">📁 Profiluri:</span>
        <select id="scrProfileSel" onchange="applyScreenerProfile(this.value)" style="padding:4px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;font-weight:600;min-width:165px"></select>
        <button class="btn teal-solid" style="padding:4px 9px;font-size:11px" onclick="saveCurrentProfile()">💾 Save Profile</button>
        <button class="btn" style="padding:4px 8px;font-size:11px;color:#e0483e" onclick="deleteCurrentProfile()" title="Șterge profilul selectat">🗑</button>
        <button class="btn" id="btnGhSync" style="padding:4px 8px;font-size:11px" onclick="onScrCloudSyncClick()">☁️ Cloud Sync</button>
        <button class="btn" id="btnGhCfg" style="display:none;padding:4px 7px;font-size:11px" onclick="setupGithubToken()" title="Schimbă Repository sau Token GitHub">⚙️</button>
      </div>
    </div>
    <div class="scr-filters" style="grid-template-columns:repeat(auto-fit,minmax(125px,1fr))">
      <div class="sf-grp">
        <label>Market ⓘ</label>
        <select id="scrMarket" onchange="saveStickyScreenerFilters();runScreener(true)">
          <option value="sp_eu" selected>🇺🇸🇪🇺 S&amp;P 500 + STOXX Europe 600</option>
          <option value="sp500">🇺🇸 S&amp;P 500 (500 Companii)</option>
          <option value="eu600">🇪🇺 STOXX Europe 600 (~600 EU)</option>
          <option value="ftse_all">🌍 FTSE All-World + S&amp;P + EU (~1500+)</option>
          <option value="ftse_intl">🌐 FTSE Non-US + Europa (~1000+)</option>
          <option value="top50">🇺🇸 US Top 50 Mega-Cap</option>
          <option value="tech">🇺🇸 US Information Technology</option>
          <option value="fin">🇺🇸 US Financials &amp; Real Estate</option>
          <option value="hc">🇺🇸 US Health Care</option>
          <option value="cons">🇺🇸 US Consumer &amp; Comm.</option>
          <option value="ind">🇺🇸 US Industrials &amp; Energy</option>
          <option value="cached">⚡ Doar simbolurile din Cache</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Start date ⓘ</label>
        <input type="date" id="scrStartDate" value="${initDate}" onchange="onScreenerStartDateChange(this.value)">
      </div>
      <div class="sf-grp">
        <label>Start flex. ⓘ</label>
        <select id="scrStartShift" onchange="saveStickyScreenerFilters();runScreener(true)">
          <option value="0" selected>Exact (0 zile)</option>
          <option value="1">± 1 zi</option>
          <option value="2">± 2 zile</option>
          <option value="3">± 3 zile</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Examination period ⓘ</label>
        <select id="scrYears" onchange="saveStickyScreenerFilters();runScreener(true)">
          <option value="10">10 years</option>
          <option value="15">15 years</option>
          <option value="20">20 years</option>
          <option value="25">25 years</option>
          <option value="30">30 years</option>
          <option value="40" selected>40 years</option>
          <option value="99">Max available (All)</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Istoric ani ⓘ</label>
        <select id="scrStrictHist" onchange="saveStickyScreenerFilters();renderScreenerTable()">
          <option value="1" selected>Doar complet (N/N)</option>
          <option value="0">Orice (&gt;= 2 ani)</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Time period ⓘ</label>
        <select id="scrDays" onchange="saveStickyScreenerFilters();runScreener(true)">
          <option value="5-30" selected>5 - 30 days</option>
          <option value="31-60">31 - 60 days</option>
          <option value="61-90">61 - 90 days</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>U.S. election cycle ⓘ</label>
        <select id="scrCycle" onchange="saveStickyScreenerFilters();runScreener(true)">
          <option value="all">All years</option>
          <option value="elec">Election years (2024, 2020, 2016...)</option>
          <option value="post">Post-election years (2025, 2021, 2017...)</option>
          <option value="mid">Midterm years (2026, 2022, 2018...)</option>
          <option value="pre">Pre-election years (2027, 2023, 2019...)</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Filter win % ⓘ</label>
        <select id="scrWinFilter" onchange="saveStickyScreenerFilters();renderScreenerTable()">
          <option value="0" selected>---</option>
          <option value="60">&gt;= 60%</option>
          <option value="70">&gt;= 70%</option>
          <option value="75">&gt;= 75%</option>
          <option value="80">&gt;= 80%</option>
          <option value="85">&gt;= 85%</option>
          <option value="90">&gt;= 90%</option>
          <option value="95">&gt;= 95%</option>
          <option value="100">100% (Toate pozitive)</option>
        </select>
      </div>
      <div class="sf-grp" style="justify-content:flex-end">
        <label>&nbsp;</label>
        <button class="btn teal-solid" id="btnRunScr" onclick="toggleScreenerScan()">Scan Market</button>
      </div>
    </div>
  </div>
  <div class="scr-alpha-bar">
    <span class="tag-al">ALPHA 4Y FILTERS</span>
    <span><b>Max Ratări:</b>
      <select id="scrCombHitStrict" onchange="saveStickyScreenerFilters();runScreener(true)">
        <option value="0" selected>0</option>
        <option value="1">1</option>
        <option value="2">2</option>
        <option value="3">3</option>
        <option value="4">4</option>
        <option value="999">Toate</option>
      </select>
    </span>
    <span><b>Min. Comb. Target (%):</b>
      <input type="number" id="scrMinTargetAvg" value="7" step="0.5" placeholder="ex: 8" style="width:64px;padding:3px 6px;border:1px solid #0f766e;border-radius:4px;font-size:11.5px;font-weight:700;color:#0f766e" oninput="saveStickyScreenerFilters();renderScreenerTable()">
    </span>
    <span><b>Max Drop &lt;= (%):</b>
      <input type="number" id="scrMaxDropLimit" value="" step="0.5" min="0" placeholder="ex: 8" style="width:64px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px;font-weight:700;color:#991b1b" oninput="saveStickyScreenerFilters();renderScreenerTable()">
    </span>
    <span><b>Max Results:</b>
      <select id="scrMaxResults" onchange="saveStickyScreenerFilters();st.scrPage=1;renderScreenerTable()">
        <option value="10">Top 10</option>
        <option value="25">Top 25</option>
        <option value="50">Top 50</option>
        <option value="100" selected>Top 100</option>
        <option value="9999">Toate</option>
      </select>
    </span>
    <span><b>Min. Market Cap:</b>
      <select id="scrMinMarketCap" onchange="saveStickyScreenerFilters();runScreener(true)">
        <option value="0">Toate</option>
        <option value="10">&gt;= 10 B$</option>
        <option value="25">&gt;= 25 B$</option>
        <option value="50" selected>&gt;= 50 B$</option>
        <option value="100">&gt;= 100 B$</option>
        <option value="250">&gt;= 250 B$</option>
      </select>
    </span>
    <span><b>Max Target Div %:</b>
      <select id="scrMaxDivPct" onchange="saveStickyScreenerFilters();renderScreenerTable()">
        <option value="999">---</option>
        <option value="10">&lt;= 10%</option>
        <option value="15">&lt;= 15%</option>
        <option value="20">&lt;= 20%</option>
        <option value="25" selected>&lt;= 25%</option>
        <option value="35">&lt;= 35%</option>
        <option value="50">&lt;= 50%</option>
      </select>
    </span>
    <span><b>Data Source:</b>
      <select id="scrDataSrc" onchange="saveStickyScreenerFilters()">
        <option value="auto" selected>GitHub DB (Instant • Zilnic)</option>
      </select>
    </span>
    <span><b>Recency:</b>
      <select id="scrAcRec" onchange="saveStickyScreenerFilters();runScreener(true)">
        <option value="auto" selected>Auto (Quant 35%)</option>
        <option value="off">Off (Equal Weight)</option>
      </select>
    </span>
    <span><b>Auto Vol:</b>
      <select id="scrAcVol" onchange="saveStickyScreenerFilters();runScreener(true)">
        <option value="on" selected>ON (Decay)</option>
        <option value="off">OFF (1.00x)</option>
      </select>
    </span>
    <span><b>Min. Real Odds:</b>
      <select id="scrOddsFilter" onchange="saveStickyScreenerFilters();renderScreenerTable()">
        <option value="0" selected>---</option>
        <option value="55">&gt;= 55%</option>
        <option value="60">&gt;= 60%</option>
        <option value="65">&gt;= 65%</option>
        <option value="70">&gt;= 70%</option>
        <option value="75">&gt;= 75%</option>
        <option value="80">&gt;= 80%</option>
        <option value="85">&gt;= 85%</option>
        <option value="90">&gt;= 90%</option>
        <option value="95">&gt;= 95%</option>
        <option value="100">100%</option>
      </select>
    </span>
    <span><b>Min. Cycles:</b>
      <select id="scrMinCycles" onchange="saveStickyScreenerFilters();renderScreenerTable()">
        <option value="2">&gt;= 2 cyc</option>
        <option value="3">&gt;= 3 cyc</option>
        <option value="4">&gt;= 4 cyc</option>
        <option value="5" selected>&gt;= 5 cyc</option>
        <option value="6">&gt;= 6 cyc</option>
        <option value="7">&gt;= 7 cyc</option>
      </select>
    </span>
  </div>
  <div class="scr-main">
    <div class="prog-bar" id="scrProgBar"><div class="prog-fill" id="scrProgFill"></div></div>
    <div class="scr-topbar">
      <div class="scr-count" id="scrCountLbl">Pregătesc scanarea pieței...</div>
      <div class="pg-btns">
        <button class="btn" onclick="changeScrPage(-1)">&lt;</button>
        <span id="scrPageLbl" style="font-weight:600;padding:0 6px">Page 1 of 1</span>
        <button class="btn" onclick="changeScrPage(1)">&gt;</button>
        <select id="scrPageSize" onchange="saveStickyScreenerFilters();st.scrPage=1;renderScreenerTable()" style="padding:4px;border:1px solid #cbd5e1;border-radius:4px;font-size:11.5px">
          <option value="25">25</option><option value="50">50</option><option value="100" selected>100</option>
        </select>
        <button class="btn" onclick="resetScreenerColumns()" title="Resetează ordinea coloanelor la cea inițială">↺ Reset Cols</button>
        <button class="btn" onclick="expScreenerCSV()">⬇ Export CSV</button>
      </div>
    </div>
    <div class="card" style="padding:0">
      <div class="twrap" style="max-height:520px">
        <table id="scrTable">
          <thead id="scrTHead"></thead>
          <tbody id="scrTBody"></tbody>
        </table>
      </div>
    </div>

    <div style="margin-top:18px">
      <div class="scr-topbar" style="margin-bottom:8px">
        <div class="scr-count" id="scrFavCountLbl" style="color:#92400e">⭐ Lista Favorite (0)</div>
        <span style="font-size:11.5px;color:#64748b">Rămân salvate aici până apeși <b>+ Buy</b> (se mută automat în Portfolio cu tot cu comentariu) sau <b>✕ Remove</b></span>
      </div>
      <div class="card" style="padding:0;border:1.5px solid #fde68a">
        <div class="twrap" style="max-height:360px">
          <table id="scrFavTable">
            <thead id="scrFavTHead"></thead>
            <tbody id="scrFavTBody"></tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
  `;

  restoreStickyScreenerFilters();
  renderScreenerProfilesDropdown();
  const sdInp = document.getElementById("scrStartDate");
  if(sdInp) sdInp.value = initDate;
  syncScreenerCycleWithDate(initDate);
  refreshScrCloudButtonVisual();

  const tabScrBtn = document.getElementById("tabScreener");
  if(tabScrBtn){
    tabScrBtn.addEventListener("click", function(){
      const savedSessDate = sessionStorage.getItem(SCR_SESSION_DATE_KEY);
      const inp = document.getElementById("scrStartDate");
      if(savedSessDate && inp && inp.value !== savedSessDate){
        inp.value = savedSessDate;
        syncScreenerCycleWithDate(savedSessDate);
      }
      if(!Array.isArray(st.scrResults) || st.scrResults.length === 0){
        if(typeof runScreener === "function") runScreener(false);
      }
    });
  }

  window.addEventListener("load", () => {
    setTimeout(() => {
      pullScreenerStickyFromGithub(false);
    }, 1500);
  });
})();

function getElectionCycleForYear(yr){
  const y = Number(yr);
  if(!y || isNaN(y)) return "all";
  const mod = ((y % 4) + 4) % 4;
  if(mod === 0) return "elec";
  if(mod === 1) return "post";
  if(mod === 2) return "mid";
  return "pre";
}

function syncScreenerCycleWithDate(dateStr){
  if(!dateStr) return;
  const yr = parseInt(String(dateStr).split("-")[0], 10);
  if(!yr || isNaN(yr)) return;
  const cyc = getElectionCycleForYear(yr);
  const cycEl = document.getElementById("scrCycle");
  if(cycEl && cycEl.value !== cyc){
    cycEl.value = cyc;
  }
}

function onScreenerStartDateChange(dateStr){
  if(dateStr){
    try{ sessionStorage.setItem(SCR_SESSION_DATE_KEY, dateStr); }catch(e){}
  }
  syncScreenerCycleWithDate(dateStr);
  saveStickyScreenerFilters();
  if(typeof runScreener === "function") runScreener(true);
}
