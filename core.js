const API_KEY = "437d60511570400591e43c49b40139fb";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 ore
const mNames=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const mFull=["January","February","March","April","May","June","July","August","September","October","November","December"];
const mDays=[31,28,31,30,31,30,31,31,30,31,30,31];

function doyToStr(doy){
  let d=((doy%365)+365)%365,m=0;
  while(m<11&&d>=mDays[m]){d-=mDays[m];m++}
  return String(d+1).padStart(2,"0")+" "+mNames[m];
}

function dateToDoy(yr,mo,dy){
  let sum=0;
  for(let i=0;i<mo-1;i++)sum+=mDays[i];
  return Math.min(364,sum+dy-1);
}

function fmtPct(v){return (v>=0?"+":"")+v.toFixed(2)+"%";}

function matchesElectionCycle(yr, cycle){
  if(!cycle || cycle==="all") return true;
  if(cycle==="elec") return yr % 4 === 0;
  if(cycle==="post") return yr % 4 === 1;
  if(cycle==="mid")  return yr % 4 === 2;
  if(cycle==="pre")  return yr % 4 === 3;
  return true;
}

function hasAnyCache(sym){
  const item = st.cache[sym];
  return !!(item && item.byYr && Object.keys(item.byYr).length);
}

function isCacheFresh(sym){
  if(!hasAnyCache(sym)) return false;
  const item = st.cache[sym];
  if(!item.ts) return false;
  return (Date.now() - item.ts) < CACHE_TTL_MS;
}

function packToSlim(pack){
  const slimY={};
  Object.keys(pack.byYr).forEach(y=>{slimY[y]=pack.byYr[y].map(pt=>pt.doy+":"+pt.c).join("|");});
  return {y:slimY,m:pack.meta||{},ts:pack.ts||0};
}

function slimToPack(slim){
  if(slim.byYr) return slim;
  const byYr={};
  Object.keys(slim.y).forEach(yr=>{
    byYr[yr]=slim.y[yr].split("|").map(tok=>{
      const p=tok.split(":"),doy=parseInt(p[0],10);
      return {doy,dt:doyToStr(doy)+" "+yr,c:parseFloat(p[1])};
    });
  });
  return {byYr,meta:slim.m||{},ts:slim.ts||0};
}

let st={
  sym:"SPY",exch:"NYSE/NASDAQ",
  sDoy:120,eDoy:229,chartOffset:0,dir:"long",drag:false,anc:0,
  byYear:{},availYrs:[],selectedYrs:new Set(),
  drStart:{y:2017,m:0,d:1},drEnd:{y:2026,m:11,d:24},
  rows:[],cache:{},scrResults:[],scrScanning:false,scrStopFlag:false,scrPage:1,
  scrSortCol:"ann",scrSortAsc:false,
  apiCallTimestamps:[],
  dbReady:null
};

let linkedFileHandle = null;

function openSeasonaxDB(){
  return new Promise((resolve, reject)=>{
    const req = indexedDB.open("SeasonaxDB_v1", 1);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if(!db.objectStoreNames.contains("symbols")) db.createObjectStore("symbols");
    };
    req.onsuccess = e => resolve(e.target.result);
    req.onerror = e => reject(e.target.error);
  });
}

async function saveSymbolToDB(sym, pack){
  try{
    const db = await openSeasonaxDB();
    const tx = db.transaction("symbols", "readwrite");
    tx.objectStore("symbols").put(packToSlim(pack), sym);
  }catch(e){}
}

async function saveAllToDB(){
  try{
    const db = await openSeasonaxDB();
    const tx = db.transaction("symbols", "readwrite");
    const store = tx.objectStore("symbols");
    Object.keys(st.cache).forEach(sym => store.put(packToSlim(st.cache[sym]), sym));
  }catch(e){}
}

async function storeFileHandleInDB(handle){
  try{
    const db = await openSeasonaxDB();
    const tx = db.transaction("symbols", "readwrite");
    tx.objectStore("symbols").put(handle, "__FILE_HANDLE__");
  }catch(e){}
}

async function writeLinkedDBFile(){
  if(!linkedFileHandle) return;
  try{
    let perm = await linkedFileHandle.queryPermission({ mode: "readwrite" });
    if(perm !== "granted"){
      perm = await linkedFileHandle.requestPermission({ mode: "readwrite" });
      if(perm !== "granted") return;
    }
    const slimAll = {};
    Object.keys(st.cache).forEach(sym => { slimAll[sym] = packToSlim(st.cache[sym]); });
    const writable = await linkedFileHandle.createWritable();
    await writable.write("var SP500_PRELOADED_DB = " + JSON.stringify(slimAll) + ";");
    await writable.close();
  }catch(e){}
}

async function linkDiskDBFile(){
  try{
    if(!window.showOpenFilePicker){
      alert("Browserul nu suportă scrierea directă pe disc. Folosește Chrome sau Edge pe desktop.");
      return;
    }
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: "Seasonax DB JS", accept: { "application/javascript": [".js"] } }]
    });
    linkedFileHandle = handle;
    await storeFileHandleInDB(handle);
    await writeLinkedDBFile();
    const btn = document.getElementById("btnAutoFile");
    if(btn){ btn.textContent = "✅ Auto-Save: " + handle.name; btn.style.background = "#dcfce7"; }
    alert("Conectat! Toate companiile descărcate se salvează acum automat direct în " + handle.name);
  }catch(e){}
}

st.dbReady = (async ()=>{
  if(typeof SP500_PRELOADED_DB !== "undefined"){
    Object.keys(SP500_PRELOADED_DB).forEach(sym=>{ st.cache[sym]=slimToPack(SP500_PRELOADED_DB[sym]); });
  }
  try{
    const slimRaw=localStorage.getItem("seasonax_sp500_slim_v4");
    if(slimRaw){
      const obj=JSON.parse(slimRaw);
      Object.keys(obj).forEach(sym=>{ if(!st.cache[sym]) st.cache[sym]=slimToPack(obj[sym]); });
      await saveAllToDB();
      localStorage.removeItem("seasonax_sp500_slim_v4");
    }
  }catch(e){}
  try{
    const db = await openSeasonaxDB();
    await new Promise(res=>{
      const tx = db.transaction("symbols", "readonly");
      const store = tx.objectStore("symbols");
      const req = store.openCursor();
      req.onsuccess = e => {
        const cursor = e.target.result;
        if(cursor){
          if(cursor.key === "__FILE_HANDLE__"){
            linkedFileHandle = cursor.value;
          } else {
            const dbPack = slimToPack(cursor.value);
            if(!st.cache[cursor.key] || (dbPack.ts||0) > (st.cache[cursor.key].ts||0)){
              st.cache[cursor.key] = dbPack;
            }
          }
          cursor.continue();
        } else {
          res();
        }
      };
      req.onerror = () => res();
    });
  }catch(e){}
  if(linkedFileHandle){
    const btn = document.getElementById("btnAutoFile");
    if(btn){ btn.textContent = "✅ Auto-Save: " + linkedFileHandle.name; btn.style.background = "#dcfce7"; }
  }
})();

function saveCacheLocal(){
  saveAllToDB();
  writeLinkedDBFile();
}

function switchView(v){
  document.getElementById("chartView").style.display=v==="chart"?"block":"none";
  document.getElementById("screenerView").style.display=v==="screener"?"block":"none";
  document.getElementById("tabChart").className="nav-tab"+(v==="chart"?" active":"");
  document.getElementById("tabScreener").className="nav-tab"+(v==="screener"?" active":"");

  // Dacă treci pe tab-ul Seasonal Chart și nu e încărcat un simbol prin URL, preia filtrul curent din Screener
  if(v==="chart" && (!st.availYrs || !st.availYrs.length)){
    const scrCyc = document.getElementById("scrCycle")?.value || "all";
    const scrYrs = parseInt(document.getElementById("scrYears")?.value || "15", 10);
    const scrDir = document.querySelector("input[name='scrDir']:checked")?.value || "long";
    loadLive(st.sym || "SPY", undefined, undefined, scrDir, scrYrs, scrCyc);
  }
}

function getSelectedDataSource(){
  const el = document.getElementById("scrDataSrc");
  return el ? el.value : "auto";
}

function parseStooqCsv(csv){
  if(!csv || !csv.includes("Date,Open")) return null;
  const lines = csv.trim().split("\n");
  if(lines.length < 150) return null;
  const byYr = {};
  for(let i=1; i<lines.length; i++){
    const cols = lines[i].split(",");
    if(cols.length < 5) continue;
    const dtStr = cols[0].trim(), close = parseFloat(cols[4]);
    if(!dtStr || isNaN(close)) continue;
    const p = dtStr.split("-"), yr = parseInt(p[0],10), mo = parseInt(p[1],10), dy = parseInt(p[2],10);
    if(yr < 2002) continue;
    const doy = dateToDoy(yr,mo,dy), label = String(dy).padStart(2,"0")+" "+mNames[mo-1]+" "+yr;
    if(!byYr[yr]) byYr[yr] = [];
    byYr[yr].push({doy, dt:label, c:Math.round(close*100)/100});
  }
  if(Object.keys(byYr).length < 2) return null;
  return {byYr, meta:{exchange:"NYSE/NASDAQ", currency:"USD"}, ts:Date.now()};
}

function parseYahooJson(rawTxt){
  const json = JSON.parse(rawTxt);
  const res = json?.chart?.result?.[0];
  if(!res || !res.timestamp || !res.indicators?.quote?.[0]?.close) return null;
  const tsArr = res.timestamp;
  const adjArr = res.indicators?.adjclose?.[0]?.adjclose || res.indicators.quote[0].close;
  const byYr = {};
  for(let i=0; i<tsArr.length; i++){
    const close = adjArr[i];
    if(close == null || isNaN(close)) continue;
    const d = new Date(tsArr[i] * 1000);
    const yr = d.getUTCFullYear(), mo = d.getUTCMonth() + 1, dy = d.getUTCDate();
    if(yr < 2002) continue;
    const doy = dateToDoy(yr,mo,dy), label = String(dy).padStart(2,"0")+" "+mNames[mo-1]+" "+yr;
    if(!byYr[yr]) byYr[yr] = [];
    byYr[yr].push({doy, dt:label, c:Math.round(close*100)/100});
  }
  if(Object.keys(byYr).length < 2) return null;
  const exch = res.meta?.exchangeName || "NYSE/NASDAQ";
  return {byYr, meta:{exchange:exch, currency:res.meta?.currency || "USD"}, ts:Date.now()};
}

async function fetchWithTimeout(url, ms=5000){
  const ctrl = new AbortController();
  const id = setTimeout(()=>ctrl.abort(), ms);
  try{
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(id);
    if(!res.ok) throw new Error("HTTP " + res.status);
    return await res.text();
  }catch(e){
    clearTimeout(id);
    throw e;
  }
}

async function fetchFromFreeWeb(sym){
  const ySym = sym.includes("/") ? sym.replace("/","-") : sym.replace(".","-");
  const p1 = Math.floor(new Date("2002-01-01T00:00:00Z").getTime() / 1000);
  const p2 = Math.floor(Date.now() / 1000);
  const yahooUrl = ["https://","query1.finance","about:sanitized",encodeURIComponent(ySym),"?period1=",p1,"&period2=",p2,"&interval=1d"].join("");

  const stooqSym = sym.includes("/") ? sym.replace("/","").toLowerCase() : (sym.replace(".","-").toLowerCase() + ".us");
  const stooqUrl = ["https://","stooq",".com/q/d/l/?s=",encodeURIComponent(stooqSym),"&i=d"].join("");

  const pCors = ["https://","corsproxy",".io/?"].join("");
  const pAll  = ["https://","api.allorigins",".win/raw?url="].join("");
  const pCode = ["https://","api.codetabs",".com/v1/proxy?quest="].join("");

  const tasks = [
    fetchWithTimeout(pCors + encodeURIComponent(yahooUrl), 5000).then(t=>{ const p=parseYahooJson(t); if(!p) throw 0; return p; }),
    fetchWithTimeout(pAll  + encodeURIComponent(yahooUrl), 5000).then(t=>{ const p=parseYahooJson(t); if(!p) throw 0; return p; }),
    fetchWithTimeout(pCode + encodeURIComponent(yahooUrl), 5000).then(t=>{ const p=parseYahooJson(t); if(!p) throw 0; return p; }),
    fetchWithTimeout(pCors + encodeURIComponent(stooqUrl), 5000).then(t=>{ const p=parseStooqCsv(t); if(!p) throw 0; return p; }),
    fetchWithTimeout(pCode + encodeURIComponent(stooqUrl), 5000).then(t=>{ const p=parseStooqCsv(t); if(!p) throw 0; return p; })
  ];

  try{
    return await Promise.any(tasks);
  }catch(e){
    return null;
  }
}

async function fetchFromTwelveData(sym){
  st.apiCallTimestamps.push(Date.now());
  const host=["https://","api.","twelvedata",".com"].join("");
  const base="/time_"+"series?symbol="+encodeURIComponent(sym)+"&interval=1day&outputsize=5000&order=ASC&apikey="+API_KEY;
  const res=await fetch(host+base);
  const data=await res.json();
  if(data.status==="error"||!data.values||!data.values.length){
    throw new Error(data.message||"Limită API atinsă pentru "+sym);
  }
  const byYr={};
  for(const row of data.values){
    const dtStr=row.datetime,close=parseFloat(row.close);
    if(!dtStr||isNaN(close))continue;
    const p=dtStr.split("-"),yr=parseInt(p[0],10),mo=parseInt(p[1],10),dy=parseInt(p[2],10);
    if(yr<2002)continue;
    const doy=dateToDoy(yr,mo,dy),label=String(dy).padStart(2,"0")+" "+mNames[mo-1]+" "+yr;
    if(!byYr[yr])byYr[yr]=[];
    byYr[yr].push({doy,dt:label,c:Math.round(close*100)/100});
  }
  return {byYr, meta:data.meta||{}, ts:Date.now()};
}

async function fetchSymbolSeries(sym, forceRefresh=false){
  if(st.dbReady) await st.dbReady;
  if(!forceRefresh && isCacheFresh(sym)) return st.cache[sym];

  const srcMode = getSelectedDataSource();
  let pack = null;

  if(srcMode === "stooq" || srcMode === "auto"){
    pack = await fetchFromFreeWeb(sym);
  }
  if(!pack && (srcMode === "td" || srcMode === "auto")){
    try{
      pack = await fetchFromTwelveData(sym);
    }catch(err){
      if(st.cache[sym]) return st.cache[sym];
      throw err;
    }
  }
  if(!pack){
    if(st.cache[sym]) return st.cache[sym];
    throw new Error("Nu s-au putut prelua datele pentru " + sym);
  }

  st.cache[sym] = pack;
  await saveSymbolToDB(sym, pack);
  await writeLinkedDBFile();
  return pack;
}

async function loadLive(sym,customSDoy,customEDoy,customDir,customYrsCount,customCycle){
  if(st.dbReady) await st.dbReady;
  const badge=document.getElementById("statusBadge");st.sym=sym;
  if(customSDoy!==undefined)st.sDoy=customSDoy;
  if(customEDoy!==undefined)st.eDoy=customEDoy;
  if(customDir!==undefined){st.dir=customDir;updB();}

  // Preia automat filtrul din Screener dacă nu a fost specificat explicit
  const activeCycle = customCycle !== undefined ? customCycle : (document.getElementById("scrCycle")?.value || "all");
  const activeYrsCnt = customYrsCount !== undefined ? customYrsCount : (parseInt(document.getElementById("scrYears")?.value || "15", 10));

  const cached = isCacheFresh(sym);
  badge.style.background="#fef3c7";badge.style.color="#92400e";
  badge.textContent=cached ? ("⚡ DB Local (<24h): "+sym+"...") : ("⏳ Se încarcă "+sym+"...");
  try{
    const pack=await fetchSymbolSeries(sym);
    const validYrs=Object.keys(pack.byYr).map(Number).filter(y=>pack.byYr[y].length>=140).sort((a,b)=>a-b);
    st.exch=(pack.meta.exchange||"LIVE")+" • "+(pack.meta.currency||"USD");st.byYear=pack.byYr;st.availYrs=validYrs;
    const baseYrs=validYrs.filter(y=>y<=2025);
    let sliceYrs=baseYrs.slice(-activeYrsCnt);
    if(activeCycle && activeCycle!=="all")sliceYrs=sliceYrs.filter(y=>matchesElectionCycle(y,activeCycle));
    st.selectedYrs=new Set(sliceYrs);
    st.drStart={y:sliceYrs[0]||validYrs[0],m:0,d:1};st.drEnd={y:sliceYrs[sliceYrs.length-1]||validYrs[validYrs.length-1],m:11,d:31};
    document.getElementById("bY").textContent=sliceYrs.length+" years"+(activeCycle&&activeCycle!=="all"?" ("+activeCycle+")":"")+" ▾";
    document.getElementById("availCntLbl").textContent=validYrs.length+" ("+validYrs[0]+"–"+validYrs[validYrs.length-1]+")";
    initCalControls();
    renderYearCheckboxes();
    if(typeof highlightCycleOption === "function") highlightCycleOption(activeCycle);
    badge.style.background="#dcfce7";badge.style.color="#166534";
    badge.textContent=(cached?"⚡ DB Local (<24h): ":"● Date Reale Live: ")+sym+" ("+sliceYrs.length+" ani selectați)";
    calc();
  }catch(err){badge.style.background="#fee2e2";badge.style.color="#991b1b";badge.textContent="❌ "+err.message;}
}
