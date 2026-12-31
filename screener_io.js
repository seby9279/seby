const SCR_NOTES_LS_KEY = "seasonax_scr_notes_v1";
const SCR_FAVS_LS_KEY = "seasonax_scr_favorites_v1";
const SCR_PROFILES_LS_KEY = "seasonax_scr_custom_profiles_v1";
const SCR_DEL_PROFILES_LS_KEY = "seasonax_scr_deleted_profiles_v1";

function normSymKey(sym){
  return String(sym || "").trim().toUpperCase();
}

function buildFavPatternKey(sym, sDoy, eDoy, cycle){
  return [
    normSymKey(sym),
    Number(sDoy) || 0,
    Number(eDoy) || 0,
    String(cycle || "all").trim()
  ].join("|");
}

function isSameFavEntry(f, sym, sDoy, eDoy, cycle){
  if(!f) return false;
  if(normSymKey(f.sym) !== normSymKey(sym)) return false;
  if(sDoy !== undefined && sDoy !== null && !isNaN(Number(sDoy))){
    if(Number(f.sDoy) !== Number(sDoy)) return false;
  }
  if(eDoy !== undefined && eDoy !== null && !isNaN(Number(eDoy))){
    if(Number(f.eDoy) !== Number(eDoy)) return false;
  }
  if(cycle !== undefined && cycle !== null && String(cycle).trim() !== ""){
    if(String(f.cycle || "all").trim() !== String(cycle).trim()) return false;
  }
  return true;
}

function getScreenerNotesMap(){
  const merged = {};
  try{
    const sticky = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__)
      ? SAVED_SCREENER_PROFILES.__STICKY_FILTERS__
      : null;
    if(sticky && sticky.notes && typeof sticky.notes === "object"){
      Object.assign(merged, sticky.notes);
    }
    if(sticky && Array.isArray(sticky.favorites)){
      sticky.favorites.forEach(f => {
        if(f && f.sym && f.comment && String(f.comment).trim() !== ""){
          const kFull = buildFavPatternKey(f.sym, f.sDoy, f.eDoy, f.cycle);
          const kShort = normSymKey(f.sym) + "|" + (Number(f.sDoy) || 0) + "|" + (Number(f.eDoy) || 0);
          merged[kFull] = String(f.comment);
          merged[kShort] = String(f.comment);
        }
      });
    }
  }catch(e){}

  try{
    const stickyLs = JSON.parse(localStorage.getItem("seasonax_scr_sticky_filters_v1") || "null");
    if(stickyLs && stickyLs.notes && typeof stickyLs.notes === "object"){
      Object.assign(merged, stickyLs.notes);
    }
    if(stickyLs && Array.isArray(stickyLs.favorites)){
      stickyLs.favorites.forEach(f => {
        if(f && f.sym && f.comment && String(f.comment).trim() !== ""){
          const kFull = buildFavPatternKey(f.sym, f.sDoy, f.eDoy, f.cycle);
          const kShort = normSymKey(f.sym) + "|" + (Number(f.sDoy) || 0) + "|" + (Number(f.eDoy) || 0);
          merged[kFull] = String(f.comment);
          merged[kShort] = String(f.comment);
        }
      });
    }
  }catch(e){}

  try{
    const obj = JSON.parse(localStorage.getItem(SCR_NOTES_LS_KEY) || "{}");
    if(obj && typeof obj === "object"){
      Object.assign(merged, obj);
    }
  }catch(e){}

  return merged;
}

function getNoteForPattern(sym, sDoy, eDoy, cycle){
  const map = getScreenerNotesMap();
  const exactKey = buildFavPatternKey(sym, sDoy, eDoy, cycle);
  if(map[exactKey] !== undefined && String(map[exactKey]).trim() !== "") return String(map[exactKey]);
  const legacyKey = normSymKey(sym) + "_" + (Number(sDoy) || 0) + "_" + (Number(eDoy) || 0) + "_" + String(cycle || "all").trim();
  if(map[legacyKey] !== undefined && String(map[legacyKey]).trim() !== "") return String(map[legacyKey]);
  const shortKey = normSymKey(sym) + "|" + (Number(sDoy) || 0) + "|" + (Number(eDoy) || 0);
  if(map[shortKey] !== undefined && String(map[shortKey]).trim() !== "") return String(map[shortKey]);
  const oldPipeKey = normSymKey(sym) + "_" + (Number(sDoy) || 0) + "_" + (Number(eDoy) || 0);
  if(map[oldPipeKey] !== undefined && String(map[oldPipeKey]).trim() !== "") return String(map[oldPipeKey]);
  const fallbackKey = normSymKey(sym);
  if(map[fallbackKey] !== undefined && String(map[fallbackKey]).trim() !== "") return String(map[fallbackKey]);

  const favs = getScreenerFavorites();
  const favMatch = favs.find(f => isSameFavEntry(f, sym, sDoy, eDoy, cycle) && f.comment)
    || favs.find(f => isSameFavEntry(f, sym, sDoy, eDoy) && f.comment);
  return favMatch ? String(favMatch.comment || "") : "";
}

function saveNoteForPattern(sym, sDoy, eDoy, cycle, noteText){
  const map = getScreenerNotesMap();
  const exactKey = buildFavPatternKey(sym, sDoy, eDoy, cycle);
  const shortKey = normSymKey(sym) + "|" + (Number(sDoy) || 0) + "|" + (Number(eDoy) || 0);
  const clean = String(noteText || "");
  if(clean.trim() === ""){
    delete map[exactKey];
    delete map[shortKey];
  } else {
    map[exactKey] = clean;
    map[shortKey] = clean;
  }
  try{ localStorage.setItem(SCR_NOTES_LS_KEY, JSON.stringify(map)); }catch(e){}
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters(false);
}

function getScreenerFavorites(){
  let localArr = null;
  try{
    const raw = localStorage.getItem(SCR_FAVS_LS_KEY);
    if(raw !== null){
      const parsed = JSON.parse(raw);
      if(Array.isArray(parsed)) localArr = parsed;
    }
  }catch(e){}

  const remoteSticky = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__)
    ? SAVED_SCREENER_PROFILES.__STICKY_FILTERS__
    : null;
  const remoteArr = (remoteSticky && Array.isArray(remoteSticky.favorites)) ? remoteSticky.favorites : [];

  if(localArr !== null && localArr.length > 0){
    if(remoteArr.length > 0){
      return localArr.map(item => {
        if(!item || (item.comment && String(item.comment).trim() !== "")) return item;
        const rMatch = remoteArr.find(rf => isSameFavEntry(rf, item.sym, item.sDoy, item.eDoy, item.cycle) || isSameFavEntry(rf, item.sym, item.sDoy, item.eDoy));
        return (rMatch && rMatch.comment) ? Object.assign({}, item, { comment: rMatch.comment }) : item;
      });
    }
    return localArr;
  }

  if(remoteArr.length > 0){
    try{ localStorage.setItem(SCR_FAVS_LS_KEY, JSON.stringify(remoteArr)); }catch(e){}
    return remoteArr.slice();
  }

  return localArr || [];
}

function saveScreenerFavorites(list){
  const cleanList = Array.isArray(list) ? list : [];
  try{
    localStorage.setItem(SCR_FAVS_LS_KEY, JSON.stringify(cleanList));
    const stickyRaw = JSON.parse(localStorage.getItem("seasonax_scr_sticky_filters_v1") || "null");
    if(stickyRaw && typeof stickyRaw === "object"){
      stickyRaw.favorites = cleanList;
      stickyRaw.updatedAt = Date.now();
      localStorage.setItem("seasonax_scr_sticky_filters_v1", JSON.stringify(stickyRaw));
      localStorage.setItem("seasonax_scr_sticky_ts_v1", String(stickyRaw.updatedAt));
    }
    if(typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__){
      SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.favorites = cleanList;
      SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.updatedAt = Date.now();
    }
  }catch(e){}
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters(true);
}

function toggleScreenerFavorite(sym, sDoy, eDoy, cycle){
  const list = getScreenerFavorites();
  const idx = list.findIndex(f => isSameFavEntry(f, sym, sDoy, eDoy, cycle));

  if(idx !== -1){
    list.splice(idx, 1);
    saveScreenerFavorites(list);
  } else {
    const rows = (typeof st !== "undefined" && Array.isArray(st.scrResults)) ? st.scrResults : [];
    const found = rows.find(r => isSameFavEntry(r, sym, sDoy, eDoy, cycle))
      || rows.find(r => isSameFavEntry(r, sym, sDoy, eDoy))
      || rows.find(r => normSymKey(r.sym) === normSymKey(sym));
    if(found){
      const note = getNoteForPattern(sym, found.sDoy, found.eDoy, found.cycle || cycle);
      list.unshift(Object.assign({}, found, { comment: note, addedAt: Date.now() }));
      saveScreenerFavorites(list);
    }
  }
  if(typeof renderScreenerTable === "function") renderScreenerTable();
  if(typeof updateChartFavButtonUI === "function") updateChartFavButtonUI();
}

function removeFromScreenerFavorites(sym, sDoy, eDoy, cycle){
  const list = getScreenerFavorites();
  const next = list.filter(f => !isSameFavEntry(f, sym, sDoy, eDoy, cycle));
  saveScreenerFavorites(next);
  if(typeof renderScreenerTable === "function") renderScreenerTable();
  if(typeof updateChartFavButtonUI === "function") updateChartFavButtonUI();
}

function updateFavoriteComment(sym, commentVal, sDoy, eDoy, cycle){
  const clean = String(commentVal || "");
  saveNoteForPattern(sym, sDoy, eDoy, cycle, clean);
  const list = getScreenerFavorites();
  let changed = false;
  for(let i = 0; i < list.length; i++){
    if(isSameFavEntry(list[i], sym, sDoy, eDoy, cycle) || isSameFavEntry(list[i], sym, sDoy, eDoy)){
      list[i].comment = clean;
      changed = true;
    }
  }
  if(changed) saveScreenerFavorites(list);
}

function getAllScreenerProfilesMap(){
  const merged = {};
  if(typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && typeof SAVED_SCREENER_PROFILES === "object"){
    Object.keys(SAVED_SCREENER_PROFILES).forEach(k => {
      if(k !== "__STICKY_FILTERS__" && SAVED_SCREENER_PROFILES[k] && typeof SAVED_SCREENER_PROFILES[k] === "object"){
        merged[k] = SAVED_SCREENER_PROFILES[k];
      }
    });
  }
  try{
    const localP = JSON.parse(localStorage.getItem(SCR_PROFILES_LS_KEY) || "{}");
    if(localP && typeof localP === "object"){
      Object.keys(localP).forEach(k => {
        if(k !== "__STICKY_FILTERS__" && localP[k] && typeof localP[k] === "object"){
          merged[k] = localP[k];
        }
      });
    }
  }catch(e){}
  return merged;
}

function populateScreenerProfilesDropdown(selectedName){
  const sel = document.getElementById("scrProfileSel");
  if(!sel) return;
  const map = getAllScreenerProfilesMap();
  const names = Object.keys(map).sort((a, b) => a.localeCompare(b));
  let html = '<option value="">-- Alege Profil (' + names.length + ') --</option>';
  names.forEach(name => {
    const isSel = (selectedName && selectedName === name) ? " selected" : "";
    const safeVal = name.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    html += '<option value="' + safeVal + '"' + isSel + '>' + safeVal + '</option>';
  });
  sel.innerHTML = html;
}

function applyScreenerProfile(profileName){
  if(!profileName) return;
  const map = getAllScreenerProfilesMap();
  const prof = map[profileName];
  if(!prof || typeof prof !== "object") return;
  if(typeof applyScreenerStickyObject === "function"){
    applyScreenerStickyObject(prof);
  }
  if(typeof saveStickyScreenerFilters === "function"){
    saveStickyScreenerFilters(false);
  }
  if(typeof runScreener === "function"){
    runScreener(true);
  }
}

async function saveCurrentProfile(){
  const curSel = document.getElementById("scrProfileSel")?.value || "";
  const nameRaw = window.prompt("Numele profilului de filtre:", curSel || "Profil Nou");
  if(!nameRaw) return;
  const name = nameRaw.trim();
  if(!name || name === "__STICKY_FILTERS__") return;

  const payload = typeof collectScreenerStickyPayload === "function" ? collectScreenerStickyPayload() : {};
  delete payload.favorites;
  delete payload.notes;

  try{
    const localP = JSON.parse(localStorage.getItem(SCR_PROFILES_LS_KEY) || "{}");
    localP[name] = payload;
    localStorage.setItem(SCR_PROFILES_LS_KEY, JSON.stringify(localP));

    const delArr = JSON.parse(localStorage.getItem(SCR_DEL_PROFILES_LS_KEY) || "[]");
    if(Array.isArray(delArr) && delArr.includes(name)){
      localStorage.setItem(SCR_DEL_PROFILES_LS_KEY, JSON.stringify(delArr.filter(x => x !== name)));
    }
  }catch(e){}

  if(typeof window.SAVED_SCREENER_PROFILES !== "object" || !window.SAVED_SCREENER_PROFILES){
    window.SAVED_SCREENER_PROFILES = {};
  }
  window.SAVED_SCREENER_PROFILES[name] = payload;
  populateScreenerProfilesDropdown(name);

  if(typeof saveStickyScreenerFilters === "function"){
    saveStickyScreenerFilters(true);
  }
}

async function deleteCurrentProfile(){
  const sel = document.getElementById("scrProfileSel");
  const name = sel ? sel.value : "";
  if(!name){
    alert("Selectează mai întâi un profil din listă.");
    return;
  }
  if(!confirm("Ștergi profilul '" + name + "'?")) return;

  try{
    const localP = JSON.parse(localStorage.getItem(SCR_PROFILES_LS_KEY) || "{}");
    delete localP[name];
    localStorage.setItem(SCR_PROFILES_LS_KEY, JSON.stringify(localP));

    const delArr = JSON.parse(localStorage.getItem(SCR_DEL_PROFILES_LS_KEY) || "[]");
    if(Array.isArray(delArr) && !delArr.includes(name)){
      delArr.push(name);
      localStorage.setItem(SCR_DEL_PROFILES_LS_KEY, JSON.stringify(delArr));
    }
  }catch(e){}

  if(window.SAVED_SCREENER_PROFILES && window.SAVED_SCREENER_PROFILES[name]){
    delete window.SAVED_SCREENER_PROFILES[name];
  }
  populateScreenerProfilesDropdown("");
  if(typeof saveStickyScreenerFilters === "function"){
    saveStickyScreenerFilters(true);
  }
}

async function syncProfilesFromGithub(){
  populateScreenerProfilesDropdown(document.getElementById("scrProfileSel")?.value || "");
}

setTimeout(() => {
  populateScreenerProfilesDropdown("");
}, 120);

function expScreenerCSV(){
  exportScreenerCSV();
}

function exportScreenerCSV(){
  const rows = typeof getFilteredScreenerRows === "function" ? getFilteredScreenerRows() : (st.scrResults || []);
  if(!rows.length){
    alert("Nu există rezultate de exportat.");
    return;
  }
  const headers = ["Symbol","Company","MktCapB","Start","End","Days","AvgRetPct","AnnRetPct","WinPct","Wins","TotalCycles","SXHitPct","4YTargetPct","VolFactor","RealOddsPct","4YHit","CombTargetPct","TargetUSD","TargetEUR","CombHit","AvgDropPct","MaxDropPct","Comment"];
  const lines = [
    headers.join(","),
    ...rows.map(r => {
      const note = getNoteForPattern(r.sym, r.sDoy, r.eDoy, r.cycle).replace(/"/g, '""');
      return [
        r.sym,
        '"' + String(r.name || r.sym).replace(/"/g, '""') + '"',
        (r.marketCapB || 0).toFixed(1),
        r.sStr,
        r.eStr,
        r.days,
        (r.avgRet || 0).toFixed(2),
        (r.annRet || 0).toFixed(2),
        (r.winPct || 0).toFixed(1),
        r.wins || 0,
        r.cnt || 0,
        (r.sxHitRate || 0).toFixed(0),
        (r.quantRet || 0).toFixed(2),
        (r.volFactor || 1).toFixed(2),
        (r.rOdds || 0).toFixed(0),
        (r.qHitHits || 0) + "/" + (r.qHitTotal || 0),
        (r.avgTarget || 0).toFixed(2),
        (r.targetPriceUsd || 0).toFixed(2),
        (r.targetPriceEur || 0).toFixed(2),
        (r.combHits || 0) + "/" + (r.qHitTotal || 0),
        (r.avgDropPct || 0).toFixed(2),
        (r.worstDropPct || 0).toFixed(2),
        '"' + note + '"'
      ].join(",");
    })
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  a.download = "seasonax_screener_results.csv";
  a.click();
}
