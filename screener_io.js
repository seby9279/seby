function openFromScreener(sym,sDoy,eDoy,dir,yrs,cycle){
  const curYrs=parseInt(document.getElementById("scrYears")?.value,10)||yrs||15;
  const curCycle=document.getElementById("scrCycle")?.value||cycle||"all";
  const url=window.location.href.split("?")[0]+"?sym="+encodeURIComponent(sym)+"&s="+sDoy+"&e="+eDoy+"&dir="+dir+"&yrs="+curYrs+"&cycle="+encodeURIComponent(curCycle);
  window.open(url,"_blank");
}

function exportScreenerCSV(){
  const hd=["Rank,Symbol,Instrument,Annualized return,Average return,Quant Return,Vol Factor,Hit Prob,Real Odds,Median return,Pattern start,Pattern end,Cal days,Max profit,Max loss,Winners,Trades,Win ratio,Std dev,Sharpe"];
  const ln=st.scrResults.map((r,i)=>(i+1)+","+r.sym+",\""+r.name+"\","+fmtPct(r.ann)+","+fmtPct(r.avg)+","+fmtPct(r.qRet||0)+","+(r.vFac||1).toFixed(2)+"x,"+(r.hitP||0).toFixed(0)+"%,"+(r.rOdds||0).toFixed(0)+"%,"+fmtPct(r.med)+","+r.startStr+","+r.endStr+","+r.days+","+fmtPct(r.maxP)+","+fmtPct(r.maxL)+","+r.winners+","+r.trades+","+r.winRatio.toFixed(0)+"%,"+r.std.toFixed(2)+"%,"+r.sharpe.toFixed(2));
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([hd.concat(ln).join("\n")],{type:"text/csv"}));a.download="seasonax_screener_alphacycle.csv";a.click();
}

function saveDBFile(){
  const slimAll={};Object.keys(st.cache).forEach(sym=>{slimAll[sym]=packToSlim(st.cache[sym]);});
  const count=Object.keys(slimAll).length;if(!count){alert("Nu există încă date scanate de salvat.");return;}
  // Salvează direct ca fișier .js pe care îl poți pune în folderul aplicației!
  const jsContent = "const SP500_PRELOADED_DB = " + JSON.stringify(slimAll) + ";";
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([jsContent],{type:"application/javascript"}));
  a.download="sp500_db.js";
  a.click();
}

function loadDBFile(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=async e=>{
    try{
      let txt = e.target.result.trim();
      if(txt.startsWith("const SP500_PRELOADED_DB")) txt = txt.replace(/^const\s+SP500_PRELOADED_DB\s*=\s*/,"").replace(/;$/,"");
      const obj=JSON.parse(txt);let added=0;
      Object.keys(obj).forEach(sym=>{st.cache[sym]=slimToPack(obj[sym]);added++;});
      await saveAllToDB();
      alert("Au fost încărcate "+added+" companii în IndexedDB!");
      runScreener();
    }catch(err){alert("Fișier DB invalid: "+err.message);}
  };
  reader.readAsText(file);input.value="";
}

const urlParams=new URLSearchParams(window.location.search);
(async ()=>{
  if(st.dbReady) await st.dbReady;
  if(urlParams.get("sym")){
    switchView("chart");
    loadLive(urlParams.get("sym"),parseInt(urlParams.get("s"),10),parseInt(urlParams.get("e"),10),urlParams.get("dir")||"long",parseInt(urlParams.get("yrs"),10)||15,urlParams.get("cycle")||"all");
  }else{
    switchView("screener");
    renderScreenerTable();
    const badge=document.getElementById("statusBadge");
    if(badge){badge.textContent="● DB Pregătit ("+Object.keys(st.cache).length+" companii salvate)";}
    if(typeof runScreener === "function") runScreener();
  }
})();
