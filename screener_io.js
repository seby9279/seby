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
