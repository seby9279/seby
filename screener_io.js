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
    return remoteArr;
  }

  return localArr || [];
}
