const SCR_NOTES_LS_KEY = "seasonax_scr_notes_v1";
const SCR_FAVS_LS_KEY  = "seasonax_scr_favorites_v1";

function buildFavPatternKey(sym, sDoy, eDoy, cycle){
  if(typeof getPatternStorageKey === "function"){
    return getPatternStorageKey(sym, sDoy, eDoy, cycle);
  }
  return String(sym || "").trim() + "_" + Number(sDoy || 0) + "_" + Number(eDoy || 0) + "_" + String(cycle || "all");
}

function getScreenerNotes(){
  try{ return JSON.parse(localStorage.getItem(SCR_NOTES_LS_KEY) || "{}") || {}; }catch(e){ return {}; }
}

function getScreenerNoteForSym(sym){
  const notes = getScreenerNotes();
  return notes[sym] || "";
}

function saveScreenerNoteForSym(sym, text){
  if(!sym) return;
  const notes = getScreenerNotes();
  const clean = String(text || "");
  if(clean.trim()) notes[sym] = clean;
  else delete notes[sym];
  try{ localStorage.setItem(SCR_NOTES_LS_KEY, JSON.stringify(notes)); }catch(e){}

  if(typeof st !== "undefined" && st.sym === sym){
    const cmtInp = document.getElementById("chartFavCommentInp");
    if(cmtInp && document.activeElement !== cmtInp) cmtInp.value = clean;
  }
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters(false);
}

function getScreenerFavorites(){
  try{
    const list = JSON.parse(localStorage.getItem(SCR_FAVS_LS_KEY) || "[]");
    if(!Array.isArray(list)) return [];
    return list.map(it => {
      if(it && !it.favKey) it.favKey = buildFavPatternKey(it.sym, it.sDoy, it.eDoy, it.cycle);
      return it;
    });
  }catch(e){
    return [];
  }
}

function saveScreenerFavorites(list){
  const cleanList = Array.isArray(list) ? list : [];
  try{
    localStorage.setItem(SCR_FAVS_LS_KEY, JSON.stringify(cleanList));
    localStorage.setItem("seasonax_scr_sticky_ts_v1", String(Date.now()));
  }catch(e){}
  if(typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__){
    SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.favorites = cleanList;
    SAVED_SCREENER_PROFILES.__STICKY_FILTERS__.updatedAt = Date.now();
  }
  if(typeof saveStickyScreenerFilters === "function") saveStickyScreenerFilters(true);
  if(typeof updateChartFavButtonUI === "function") updateChartFavButtonUI();
}

function toggleScreenerFavorite(sym, sDoy, eDoy, cycle){
  const favs = getScreenerFavorites();
  const hasExplicitWindow = (sDoy !== undefined && sDoy !== null);

  let idx = -1;
  if(hasExplicitWindow){
    const targetKey = buildFavPatternKey(sym, sDoy, eDoy, cycle);
    idx = favs.findIndex(f => f && (f.favKey === targetKey || buildFavPatternKey(f.sym, f.sDoy, f.eDoy, f.cycle) === targetKey));
  } else {
    const row = (st.scrResults || []).find(r => r.sym === sym);
    if(row){
      const targetKey = buildFavPatternKey(row.sym, row.sDoy, row.eDoy, row.cycle);
      idx = favs.findIndex(f => f && (f.favKey === targetKey || buildFavPatternKey(f.sym, f.sDoy, f.eDoy, f.cycle) === targetKey));
    } else {
      idx = favs.findIndex(f => f && f.sym === sym);
    }
  }

  if(idx !== -1){
    favs.splice(idx, 1);
    saveScreenerFavorites(favs);
    renderScreenerTable();
    return;
  }

  const row = (st.scrResults || []).find(r =>
    r.sym === sym &&
    (!hasExplicitWindow || (Number(r.sDoy) === Number(sDoy) && Number(r.eDoy) === Number(eDoy)))
  ) || (st.scrResults || []).find(r => r.sym === sym);
  if(!row) return;

  const favKey = buildFavPatternKey(row.sym, row.sDoy, row.eDoy, row.cycle);
  const patNote = (typeof getNoteForPattern === "function") ? getNoteForPattern(row.sym, row.sDoy, row.eDoy, row.cycle) : "";

  favs.unshift(Object.assign({}, row, {
    favKey,
    comment: patNote || row.comment || "",
    addedAt: Date.now()
  }));
  saveScreenerFavorites(favs);
  renderScreenerTable();
}

function removeFromScreenerFavorites(symOrFavKey, sDoy, eDoy, cycle){
  let favs = getScreenerFavorites();
  if(sDoy !== undefined && sDoy !== null){
    const targetKey = buildFavPatternKey(symOrFavKey, sDoy, eDoy, cycle);
    favs = favs.filter(f => f && f.favKey !== targetKey && buildFavPatternKey(f.sym, f.sDoy, f.eDoy, f.cycle) !== targetKey);
  } else if(String(symOrFavKey).includes("_")){
    favs = favs.filter(f => f && f.favKey !== symOrFavKey);
  } else {
    const idx = favs.findIndex(f => f && f.sym === symOrFavKey);
    if(idx !== -1) favs.splice(idx, 1);
  }
  saveScreenerFavorites(favs);
  renderScreenerTable();
}

function clearAllScreenerFavorites(){
  if(!confirm("Sigur vrei să golești toată lista de favorite?")) return;
  saveScreenerFavorites([]);
  renderScreenerTable();
}

function updateFavoriteComment(symOrFavKey, text, sDoy, eDoy, cycle){
  const favs = getScreenerFavorites();
  const clean = String(text || "");
  let targetItem = null;

  if(sDoy !== undefined && sDoy !== null){
    const targetKey = buildFavPatternKey(symOrFavKey, sDoy, eDoy, cycle);
    targetItem = favs.find(f => f && (f.favKey === targetKey || buildFavPatternKey(f.sym, f.sDoy, f.eDoy, f.cycle) === targetKey));
  } else if(String(symOrFavKey).includes("_")){
    targetItem = favs.find(f => f && f.favKey === symOrFavKey);
  } else {
    targetItem = favs.find(f => f && f.sym === symOrFavKey);
  }

  if(targetItem){
    targetItem.comment = clean;
    saveScreenerFavorites(favs);
    if(typeof saveNoteForPattern === "function"){
      saveNoteForPattern(targetItem.sym, targetItem.sDoy, targetItem.eDoy, targetItem.cycle, clean);
    }
    if(typeof st !== "undefined" && st.sym === targetItem.sym && typeof updateChartFavButtonUI === "function"){
      updateChartFavButtonUI();
    }
  }
}

function exportScreenerCSV(){
  const rows = getFilteredScreenerRows();
  if(!rows.length){ alert("Nu există rezultate de exportat."); return; }
  const hdr = [
    "Symbol","Company","Sector","Dir","Start","End","Days","Months",
    "Avg Return %","Annualized %","Win %","Wins","Total",
    "4Y Quant Target %","Combined Target %",
    "Price Today USD","Price Today EUR","Target Price USD","Target Price EUR",
    "Avg Drop %","Worst Drop %","4Y Vol Factor","Real Odds %","4Y Hit %",
    "Comment"
  ];
  const lines = [hdr.join(",")];
  rows.forEach(r => {
    const rawCmt = (typeof getNoteForPattern === "function" ? getNoteForPattern(r.sym, r.sDoy, r.eDoy, r.cycle) : "") || r.comment || "";
    const cmt = rawCmt.replace(/"/g, '""');
    lines.push([
      r.sym,
      '"' + (r.name || "").replace(/"/g,'""') + '"',
      '"' + (r.sec || "") + '"',
      r.dir.toUpperCase(),
      r.sStr,
      r.eStr,
      r.days,
      (r.months || (r.days/30.4375)).toFixed(1),
      r.avgRet.toFixed(2),
      r.annRet.toFixed(2),
      r.winPct.toFixed(1),
      r.wins,
      r.cnt,
      (r.quantRet !== undefined ? r.quantRet : r.avgRet).toFixed(2),
      (r.avgTarget !== undefined ? r.avgTarget : r.avgRet).toFixed(2),
      (r.lastPriceUsd || 0).toFixed(2),
      (r.lastPriceEur || 0).toFixed(2),
      (r.targetPriceUsd || 0).toFixed(2),
      (r.targetPriceEur || 0).toFixed(2),
      (r.avgDropPct || 0).toFixed(2),
      (r.worstDropPct || 0).toFixed(2),
      (r.volFactor || 1).toFixed(2),
      (r.rOdds !== undefined ? r.rOdds : r.winPct).toFixed(1),
      (r.qHitRate !== undefined ? r.qHitRate : r.winPct).toFixed(1),
      '"' + cmt + '"'
    ].join(","));
  });
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "seasonax_4y_screener_" + (document.getElementById("scrStartDate")?.value || "scan") + ".csv";
  a.click();
}

function openFromScreener(sym, sDoy, eDoy, dir, yrsCount, cycle, yrOffset){
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("view", "chart");
  url.searchParams.set("sym", sym);
  if(sDoy !== undefined && sDoy !== null) url.searchParams.set("s", String(sDoy));
  if(eDoy !== undefined && eDoy !== null) url.searchParams.set("e", String(eDoy));
  url.searchParams.set("dir", "long");
  if(yrsCount !== undefined && yrsCount !== null) url.searchParams.set("yrs", String(yrsCount));
  if(cycle) url.searchParams.set("cyc", String(cycle));
  if(yrOffset) url.searchParams.set("off", String(yrOffset));
  window.open(url.toString(), "_blank");
}

(function optimizeChartTabStartup(){
  const params = new URLSearchParams(window.location.search);
  if(params.get("view") === "chart"){
    window._skipAutoInitialScan = true;
    const origRunScreener = window.runScreener;
    if(typeof origRunScreener === "function"){
      window.runScreener = function(forceRescan){
        const cv = document.getElementById("chartView");
        if(!forceRescan && cv && cv.style.display !== "none") return;
        return origRunScreener.apply(this, arguments);
      };
    }
  }
})();
