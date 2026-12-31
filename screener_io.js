const SCR_NOTES_LS_KEY = "seasonax_scr_notes_v1";
const SCR_FAVS_LS_KEY = "seasonax_scr_favorites_v1";

function normSymKey(sym){
  return String(sym || "").trim().toUpperCase();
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
  if(cycle !== undefined && cycle !== null && String(cycle) !== ""){
    if(String(f.cycle || "all") !== String(cycle)) return false;
  }
  return true;
}

function buildFavPatternKey(sym, sDoy, eDoy, cycle){
  return [
    normSymKey(sym),
    Number(sDoy) || 0,
    Number(eDoy) || 0,
    String(cycle || "all").trim()
  ].join("|");
}

function getScreenerNotesMap(){
  try{
    const raw = localStorage.getItem(SCR_NOTES_LS_KEY);
    if(raw !== null){
      const obj = JSON.parse(raw);
      if(obj && typeof obj === "object" && Object.keys(obj).length > 0) return obj;
    }
    const remoteNotes = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__ && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.notes && typeof SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.notes === "object")
      ? SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.notes
      : {};
    if(Object.keys(remoteNotes).length > 0){
      localStorage.setItem(SCR_NOTES_LS_KEY, JSON.stringify(remoteNotes));
      return remoteNotes;
    }
    return raw !== null ? (JSON.parse(raw) || {}) : {};
  }catch(e){
    return {};
  }
}

function getNoteForPattern(sym, sDoy, eDoy, cycle){
  const map = getScreenerNotesMap();
  const exactKey = buildFavPatternKey(sym, sDoy, eDoy, cycle);
  if(map[exactKey] !== undefined) return String(map[exactKey] || "");
  const shortKey = normSymKey(sym) + "|" + (Number(sDoy) || 0) + "|" + (Number(eDoy) || 0);
  if(map[shortKey] !== undefined) return String(map[shortKey] || "");
  const fallbackKey = normSymKey(sym);
  return map[fallbackKey] !== undefined ? String(map[fallbackKey] || "") : "";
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
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();
}

function getScreenerFavorites(){
  try{
    const raw = localStorage.getItem(SCR_FAVS_LS_KEY);
    if(raw !== null){
      const arr = JSON.parse(raw);
      if(Array.isArray(arr) && arr.length > 0) return arr;
    }
    const remoteFavs = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__ && Array.isArray(SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.favorites))
      ? SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.favorites
      : [];
    if(remoteFavs.length > 0){
      localStorage.setItem(SCR_FAVS_LS_KEY, JSON.stringify(remoteFavs));
      return remoteFavs;
    }
    return raw !== null ? (JSON.parse(raw) || []) : [];
  }catch(e){
    return [];
  }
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
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters();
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
      list.unshift(Object.assign({}, found, {
        favKey: buildFavPatternKey(sym, found.sDoy, found.eDoy, found.cycle || cycle),
        comment: note,
        addedAt: Date.now()
      }));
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
