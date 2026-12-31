document.getElementById("root").insertAdjacentHTML("beforeend", `
<div id="screenerView" class="view-sec">
  <div class="scr-banner">
    <h2>Seasonality Screener</h2>
    <p>Spot better seasonal opportunities faster across S&amp;P 500, STOXX Europe 600 &amp; FTSE All-World (by Market Cap) companies. It only takes one click.</p>
  </div>
  <div class="scr-filters">
    <div class="sf-row" style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px dashed #cbd5e1;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-size:10px;font-weight:800;color:#009bb0;text-transform:uppercase;letter-spacing:.4px;background:#e6f7f9;padding:3px 7px;border-radius:4px">SEASONAX FILTERS</span>
        <span style="font-size:11px;color:#475569">Parametrii clasici de sezonalitate anuală &amp; ciclu electoral (Long / Buy)</span>
      </div>
      <div class="sf-prof-box" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;color:#0f172a">📁 Profiluri:</span>
        <select id="scrProfileSel" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;min-width:155px;background:#fff" onchange="applyScreenerProfile(this.value)">
          <option value="">-- Alege Profil (0) --</option>
        </select>
        <button class="btn teal-solid" style="height:28px;padding:0 9px;font-size:11px" onclick="saveCurrentProfile()" title="Salvează filtrele curente ca profil">💾 Save Profile</button>
        <button class="btn" style="height:28px;padding:0 7px;font-size:11px;color:#e0483e" onclick="deleteCurrentProfile()" title="Șterge profilul selectat">🗑</button>
        <button class="btn" style="height:28px;padding:0 8px;font-size:11px;background:#eef2ff;border-color:#c7d2fe;color:#3730a3;font-weight:700" onclick="forcePushScreenerCloudNow()" title="Sincronizează filtrele, profilurile, coloanele și favoritele cu GitHub Cloud (PC ↔ Telefon)">🔄 Sync</button>
      </div>
    </div>

    <div class="sf-row" style="margin-bottom:8px">
      <div class="sf-grp">
        <label>Market <span class="info-i">i</span></label>
        <select id="scrMarket" onchange="saveStickyScreenerFilters(true);runScreener(true)">
          <option value="sp_eu" selected>🇺🇸🇪🇺 S&amp;P 500 + STOXX 600 (~1100)</option>
          <option value="sp500">🇺🇸 S&amp;P 500 (All 500)</option>
          <option value="eu600">🇪🇺 STOXX Europe 600 (600)</option>
          <option value="ftse_all">🌍 FTSE All-World (~1500+)</option>
          <option value="ftse_intl">🌐 FTSE International (Ex-US)</option>
          <option value="top50">S&amp;P 500 (Top 50 Mega Cap)</option>
          <option value="tech">S&amp;P 500 - Tech</option>
          <option value="fin">S&amp;P 500 - Financials</option>
          <option value="hc">S&amp;P 500 - Healthcare</option>
          <option value="cons">S&amp;P 500 - Consumer</option>
          <option value="ind">S&amp;P 500 - Industrials &amp; Energy</option>
          <option value="cached">Cached Symbols Only</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Start date <span class="info-i">i</span></label>
        <input type="date" id="scrStartDate" value="2026-12-31" onchange="onScreenerStartDateChanged(this.value)">
      </div>
      <div class="sf-grp">
        <label>Start flex. <span class="info-i">i</span></label>
        <select id="scrStartShift" onchange="saveStickyScreenerFilters(true);runScreener(true)" title="Caută cea mai bună zi de intrare în jurul datei de start">
          <option value="0">Exact (0 zile)</option>
          <option value="1">± 1 zi</option>
          <option value="2">± 2 zile</option>
          <option value="3" selected>± 3 zile</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Examination period <span class="info-i">i</span></label>
        <select id="scrYears" onchange="onScreenerYearsChanged()">
          <option value="40" selected>40 years</option>
          <option value="30">30 years</option>
          <option value="25">25 years</option>
          <option value="20">20 years</option>
          <option value="15">15 years</option>
          <option value="10">10 years</option>
          <option value="5">5 years</option>
          <option value="99">Max Available</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Istoric ani <span class="info-i">i</span></label>
        <select id="scrExactYearsOnly" onchange="saveStickyScreenerFilters(true);renderScreenerTable()" title="Filtrează companiile care au suficienți ani istorici">
          <option value="exact" selected>Doar complet (MIN)</option>
          <option value="all">Toate companiile</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Time period <span class="info-i">i</span></label>
        <select id="scrDays" onchange="saveStickyScreenerFilters(true);runScreener(true)">
          <option value="5-30" selected>5 - 30 days</option>
          <option value="5-20">5 - 20 days</option>
          <option value="15-45">15 - 45 days</option>
          <option value="30-90">30 - 90 days</option>
          <option value="60-180">60 - 180 days</option>
          <option value="5-15">5 - 15 days</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>U.S. election cycle <span class="info-i">i</span></label>
        <select id="scrCycle" onchange="saveStickyScreenerFilters(true);runScreener(true)">
          <option value="all">All years</option>
          <option value="mid" selected>Midterm years (2026)</option>
          <option value="pre">Pre-election years (2027)</option>
          <option value="elec">Election years (2028)</option>
          <option value="post">Post-election years (2029)</option>
        </select>
      </div>
      <div class="sf-grp">
        <label>Filter win % <span class="info-i">i</span></label>
        <select id="scrWinFilter" onchange="saveStickyScreenerFilters(true);renderScreenerTable()">
          <option value="all" selected>---</option>
          <option value="100">100%</option>
          <option value="95">&gt;= 95%</option>
          <option value="90">&gt;= 90%</option>
          <option value="85">&gt;= 85%</option>
          <option value="80">&gt;= 80%</option>
          <option value="75">&gt;= 75%</option>
          <option value="70">&gt;= 70%</option>
        </select>
      </div>
      <button class="btn-scan" id="btnRunScr" onclick="toggleScreenerScan()">Scan Market</button>
    </div>

    <div class="sf-row" style="padding-top:8px;border-top:1px solid #e2e8f0;background:#f8faff;margin:0 -16px -10px;padding-left:16px;padding-right:16px;padding-bottom:10px">
      <span style="font-size:10px;font-weight:800;color:#4f46e5;text-transform:uppercase;letter-spacing:.4px;background:#eef2ff;padding:3px 7px;border-radius:4px">ALPHA 4Y FILTERS</span>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Max Ratări:</span>
        <select id="scrCombHitStrict" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff;font-weight:600;color:#0f172a" onchange="saveStickyScreenerFilters(true);runScreener(true)">
          <option value="999" selected>Toate</option>
          <option value="0">0 ratări (100% Hit)</option>
          <option value="1">Max 1 ratare</option>
          <option value="2">Max 2 ratări</option>
          <option value="3">Max 3 ratări</option>
        </select>
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Min. Comb. Target (%):</span>
        <input type="number" id="scrMinTargetAvg" value="1" step="0.5" placeholder="Ex: 5" style="width:65px;height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:12px;font-weight:700;color:#0f766e" oninput="saveStickyScreenerFilters(false);renderScreenerTable()" onchange="saveStickyScreenerFilters(true)">
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Max Drop &lt;= (%):</span>
        <input type="number" id="scrMaxDrop" value="7" step="0.5" min="0" placeholder="Ex: 10" style="width:65px;height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:12px;font-weight:700;color:#e0483e" oninput="saveStickyScreenerFilters(false);renderScreenerTable()" onchange="saveStickyScreenerFilters(true)">
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Max Results:</span>
        <select id="scrTopN" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff" onchange="saveStickyScreenerFilters(true);renderScreenerTable()">
          <option value="9999" selected>Toate</option>
          <option value="20">Top 20</option>
          <option value="30">Top 30</option>
          <option value="50">Top 50</option>
          <option value="100">Top 100</option>
        </select>
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Min. Market Cap:</span>
        <select id="scrMinMarketCap" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff" onchange="saveStickyScreenerFilters(true);runScreener(true)">
          <option value="0">All Caps</option>
          <option value="1">&gt;= 1 B$</option>
          <option value="2">&gt;= 2 B$</option>
          <option value="5">&gt;= 5 B$</option>
          <option value="10">&gt;= 10 B$</option>
          <option value="20">&gt;= 20 B$</option>
          <option value="50" selected>&gt;= 50 B$</option>
          <option value="100">&gt;= 100 B$</option>
        </select>
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Max Target Div %:</span>
        <select id="scrMaxTargetDiv" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff" onchange="saveStickyScreenerFilters(true);renderScreenerTable()">
          <option value="999">Toate</option>
          <option value="10">&lt;= 10%</option>
          <option value="15" selected>&lt;= 15%</option>
          <option value="20">&lt;= 20%</option>
          <option value="25">&lt;= 25%</option>
          <option value="30">&lt;= 30%</option>
          <option value="40">&lt;= 40%</option>
          <option value="50">&lt;= 50%</option>
        </select>
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Data Source:</span>
        <select id="scrDataSource" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff" onchange="saveStickyScreenerFilters(true)">
          <option value="github" selected>GitHub DB (Instant • Zilnic)</option>
          <option value="yahoo">Yahoo Live (Online Direct)</option>
        </select>
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Recency:</span>
        <select id="scrAcRec" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff" onchange="saveStickyScreenerFilters(true);runScreener(true)">
          <option value="auto" selected>Auto (Quant 35%)</option>
          <option value="off">Equal Weight</option>
        </select>
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Auto Vol:</span>
        <select id="scrAcVol" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff" onchange="saveStickyScreenerFilters(true);runScreener(true)">
          <option value="on" selected>ON (Decay)</option>
          <option value="off">OFF (1.0x)</option>
        </select>
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Min. Real Odds:</span>
        <select id="scrAcProb" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff" onchange="saveStickyScreenerFilters(true);renderScreenerTable()">
          <option value="0">All</option>
          <option value="65">&gt;= 65%</option>
          <option value="75">&gt;= 75%</option>
          <option value="80" selected>&gt;= 80%</option>
          <option value="85">&gt;= 85%</option>
          <option value="90">&gt;= 90%</option>
        </select>
      </div>
      <div style="display:flex;align-items:center;gap:4px">
        <span style="font-size:11px;font-weight:600;color:#334155">Min. Cycles:</span>
        <select id="scrAcMinCy" style="height:28px;border:1px solid #cbd5e1;border-radius:4px;padding:0 6px;font-size:11.5px;background:#fff" onchange="saveStickyScreenerFilters(true);renderScreenerTable()">
          <option value="2" selected>&gt;= 2 cyc</option>
          <option value="3">&gt;= 3 cyc</option>
          <option value="4">&gt;= 4 cyc</option>
          <option value="5">&gt;= 5 cyc</option>
        </select>
      </div>
    </div>
    <div id="scrProgBar" class="prog-bar"><div id="scrProgFill" class="prog-fill"></div></div>
  </div>

  <div class="scr-body">
    <div class="scr-res-hdr">
      <div class="scr-count" id="scrCountLbl">Showing 0 – 0 of 0 seasonal patterns</div>
      <div class="scr-pag">
        <button class="btn" id="btnPrevPage" onclick="changeScrPage(-1)" disabled>&lt;</button>
        <span id="scrPageLbl" style="font-weight:600;color:#0f172a">Page 1 of 1</span>
        <button class="btn" id="btnNextPage" onclick="changeScrPage(1)" disabled>&gt;</button>
        <select id="scrPageSizeSel" style="border:1px solid #cbd5e1;border-radius:4px;padding:3px 6px;font-size:11px" onchange="st.scrPageSize=+this.value;st.scrPage=1;renderScreenerTable()">
          <option value="25">25</option><option value="50">50</option><option value="100" selected>100</option>
        </select>
        <button class="btn" style="padding:3px 8px;font-size:11px" onclick="resetScreenerColumns()" title="Resetează ordinea coloanelor">↺ Reset Cols</button>
        <button class="btn" style="padding:3px 8px;font-size:11px" onclick="expScreenerCSV()">⬇ Export CSV</button>
      </div>
    </div>
    <div class="card">
      <div class="twrap">
        <table id="scrTbl">
          <thead id="scrTHead">
            <tr>
              <th style="text-align:left" onclick="sortScreener('sym')">Symbol</th>
              <th style="text-align:left" onclick="sortScreener('name')">Company</th>
              <th onclick="sortScreener('marketCapB')">Mkt Cap</th>
              <th onclick="sortScreener('sDoy')">Start</th>
              <th onclick="sortScreener('eDoy')">End</th>
              <th onclick="sortScreener('days')">Period</th>
              <th class="th-sx" onclick="sortScreener('avgRet')">Avg Ret (SX)</th>
              <th class="th-sx" onclick="sortScreener('annRet')">Ann. Ret</th>
              <th class="th-sx" onclick="sortScreener('winPct')">Win %</th>
              <th class="th-sx" onclick="sortScreener('sxHitRate')">SX Hit</th>
              <th class="th-al" onclick="sortScreener('quantRet')">4Y Target</th>
              <th class="th-al" onclick="sortScreener('volFactor')">Vol.F</th>
              <th class="th-al" onclick="sortScreener('rOdds')">Real Odds</th>
              <th class="th-al" onclick="sortScreener('qHitRate')">4Y Hit</th>
              <th class="th-cb" onclick="sortScreener('avgTarget')">Comb. Target</th>
              <th class="th-cb" onclick="sortScreener('targetPriceUsd')">Target Price ($ / €)</th>
              <th class="th-cb" onclick="sortScreener('combHits')">Comb. Hit</th>
              <th onclick="sortScreener('avgDropPct')">Avg Drop</th>
              <th onclick="sortScreener('worstDropPct')">Max Drop</th>
              <th style="text-align:center">Fav / Buy</th>
              <th style="text-align:left">Comentariu Pattern</th>
            </tr>
          </thead>
          <tbody id="scrTBody"></tbody>
        </table>
      </div>
    </div>

    <div class="card" style="margin-top:12px">
      <div class="ch" style="padding:8px 12px">
        <b style="color:#b45309;font-size:12.5px">⭐ Lista Favorite (<span id="scrFavCount">0</span>)</b>
        <span style="font-size:11px;color:#64748b">Rămân salvate aici până apeși <b>+ Buy</b> (se mută automat în Portfolio cu tot cu comentariu) sau <b>✕ Remove</b></span>
      </div>
      <div class="twrap">
        <table id="scrFavTbl">
          <thead id="scrFavTHead"></thead>
          <tbody id="scrFavTBody"></tbody>
        </table>
      </div>
    </div>
  </div>
</div>
`);
const SCR_STICKY_LS_KEY = "seasonax_scr_sticky_filters_v1";
const SCR_STICKY_TS_KEY = "seasonax_scr_sticky_ts_v1";
const SCR_SESSION_DATE_KEY = "seasonax_scr_session_date_v1";
const SCR_GH_CFG_KEY = "seasonax_4y_gh_cfg_v1";
const SCR_GH_API = ["https://api", "github", "com"].join(".") + "/repos/";
const SCR_GH_RAW = ["https://raw", "githubusercontent", "com"].join(".") + "/";

const SCR_FILTER_IDS = [
  "scrMarket", "scrStartShift", "scrYears", "scrExactYearsOnly", "scrDays", "scrCycle", "scrWinFilter",
  "scrCombHitStrict", "scrMinTargetAvg", "scrMaxDrop", "scrTopN", "scrMinMarketCap",
  "scrMaxTargetDiv", "scrDataSource", "scrAcRec", "scrAcVol", "scrAcProb", "scrAcMinCy"
];

function getScrGithubCfg(){
  try{
    const raw = JSON.parse(localStorage.getItem(SCR_GH_CFG_KEY) || "null");
    if(raw && raw.repo && raw.token){
      return {
        repo: raw.repo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, ""),
        token: raw.token.trim()
      };
    }
  }catch(e){}
  return null;
}

function getEffectiveScreenerDate(){
  const inp = document.getElementById("scrStartDate");
  if(inp && inp.value && /^\d{4}-\d{2}-\d{2}$/.test(inp.value)) return inp.value;
  try{
    const sess = sessionStorage.getItem(SCR_SESSION_DATE_KEY);
    if(sess && /^\d{4}-\d{2}-\d{2}$/.test(sess)) return sess;
  }catch(e){}
  const tom = new Date(Date.now() + 86400000);
  return tom.toISOString().slice(0, 10);
}

function setSessionScreenerDate(dateStr){
  if(!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return;
  try{ sessionStorage.setItem(SCR_SESSION_DATE_KEY, dateStr); }catch(e){}
  const inp = document.getElementById("scrStartDate");
  if(inp && inp.value !== dateStr) inp.value = dateStr;
}

function syncScreenerCycleWithDate(dateStr){
  if(!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const yr = parseInt(dateStr.slice(0, 4), 10);
  if(isNaN(yr) || yr < 1900) return false;
  const mapByMod = { 0: "elec", 1: "post", 2: "mid", 3: "pre" };
  const targetCyc = mapByMod[yr % 4];
  const cycSel = document.getElementById("scrCycle");
  if(!cycSel || !targetCyc || cycSel.value === "all") return false;
  if(cycSel.value !== targetCyc){
    cycSel.value = targetCyc;
    return true;
  }
  return false;
}

function onScreenerStartDateChanged(dateStr){
  setSessionScreenerDate(dateStr);
  syncScreenerCycleWithDate(dateStr);
  saveStickyScreenerFilters(true);
  if(typeof runScreener === "function") runScreener(true);
}

function getLockedScreenerYearsValue(){
  const yrsSel = document.getElementById("scrYears");
  if(yrsSel && yrsSel.value) return parseInt(yrsSel.value, 10);
  try{
    const saved = JSON.parse(localStorage.getItem(SCR_STICKY_LS_KEY) || "null");
    if(saved && saved.scrYears) return parseInt(saved.scrYears, 10);
  }catch(e){}
  return 40;
}

function applyChartAndYearsLockState(){
  const lockedYrs = getLockedScreenerYearsValue();
  const lockedCycle = document.getElementById("scrCycle")?.value || "all";

  if(typeof st !== "undefined"){
    st.chartExamYears = lockedYrs;
    if(lockedCycle) st.activeChartCycle = lockedCycle;
  }

  const chartYrsSel = document.getElementById("chartExamYears");
  if(chartYrsSel && !isNaN(lockedYrs)){
    chartYrsSel.value = String(lockedYrs);
  }
}

function onScreenerYearsChanged(){
  applyChartAndYearsLockState();
  saveStickyScreenerFilters(true);
  if(typeof runScreener === "function") runScreener(true);
}

function collectScreenerStickyPayload(){
  const payload = { updatedAt: Date.now() };
  SCR_FILTER_IDS.forEach(id => {
    const el = document.getElementById(id);
    if(el) payload[id] = el.value;
  });
  try{
    const colOrder = JSON.parse(localStorage.getItem("seasonax_scr_col_order_v1") || "null");
    if(Array.isArray(colOrder) && colOrder.length > 0) payload.colOrder = colOrder;
  }catch(e){}
  try{
    const chartColOrder = JSON.parse(localStorage.getItem("seasonax_chart_col_order_v1") || "null");
    if(Array.isArray(chartColOrder) && chartColOrder.length > 0) payload.chartColOrder = chartColOrder;
  }catch(e){}
  try{
    const favs = JSON.parse(localStorage.getItem("seasonax_scr_favorites_v1") || "null");
    if(Array.isArray(favs)) payload.favorites = favs;
  }catch(e){}
  try{
    const notes = JSON.parse(localStorage.getItem("seasonax_scr_notes_v1") || "null");
    if(notes && typeof notes === "object") payload.notes = notes;
  }catch(e){}
  return payload;
}

function applyScreenerStickyObject(obj){
  if(!obj || typeof obj !== "object") return;
  SCR_FILTER_IDS.forEach(id => {
    if(obj[id] !== undefined && obj[id] !== null){
      const el = document.getElementById(id);
      if(el) el.value = String(obj[id]);
    }
  });
  if(Array.isArray(obj.colOrder) && obj.colOrder.length > 0){
    try{ localStorage.setItem("seasonax_scr_col_order_v1", JSON.stringify(obj.colOrder)); }catch(e){}
  }
  if(Array.isArray(obj.chartColOrder) && obj.chartColOrder.length > 0){
    try{ localStorage.setItem("seasonax_chart_col_order_v1", JSON.stringify(obj.chartColOrder)); }catch(e){}
  }
  if(Array.isArray(obj.favorites)){
    try{ localStorage.setItem("seasonax_scr_favorites_v1", JSON.stringify(obj.favorites)); }catch(e){}
  }
  if(obj.notes && typeof obj.notes === "object"){
    try{
      const prevNotes = JSON.parse(localStorage.getItem("seasonax_scr_notes_v1") || "{}");
      const mergedNotes = Object.assign({}, obj.notes, prevNotes);
      localStorage.setItem("seasonax_scr_notes_v1", JSON.stringify(mergedNotes));
    }catch(e){}
  }
  applyChartAndYearsLockState();
}

let _scrCloudPushTimer = null;

async function pushScreenerStickyToGithub(payload){
  const cfg = getScrGithubCfg();
  if(!cfg || !cfg.repo || !cfg.token) return false;
  try{
    const apiUrl = SCR_GH_API + cfg.repo + "/contents/profiles.js";
    const headers = { "Authorization": "Bearer " + cfg.token, "Accept": "application/vnd.github+json" };

    let localCustomProfiles = {};
    try{
      const rawP = JSON.parse(localStorage.getItem("seasonax_scr_custom_profiles_v1") || "{}");
      if(rawP && typeof rawP === "object") localCustomProfiles = rawP;
    }catch(e){}

    let deletedProfiles = [];
    try{
      const delArr = JSON.parse(localStorage.getItem("seasonax_scr_deleted_profiles_v1") || "[]");
      if(Array.isArray(delArr)) deletedProfiles = delArr;
    }catch(e){}

    for(let attempt = 0; attempt < 2; attempt++){
      let sha = null;
      let profilesObj = (typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && typeof SAVED_SCREENER_PROFILES === "object")
        ? Object.assign({}, SAVED_SCREENER_PROFILES)
        : {};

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
            if(parsed && typeof parsed === "object") profilesObj = parsed;
          }
        }
      }

      deletedProfiles.forEach(delName => {
        if(delName && delName !== "__STICKY_FILTERS__") delete profilesObj[delName];
      });

      Object.keys(localCustomProfiles).forEach(k => {
        if(k && k !== "__STICKY_FILTERS__" && localCustomProfiles[k] && typeof localCustomProfiles[k] === "object"){
          profilesObj[k] = localCustomProfiles[k];
        }
      });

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
          message: "Sync screener sticky filters, profiles, columns & favorites",
          content: btoa(binOut),
          ...(sha ? { sha } : {})
        })
      });
      if(putRes.ok){
        window.SAVED_SCREENER_PROFILES = profilesObj;
        try{ localStorage.removeItem("seasonax_scr_deleted_profiles_v1"); }catch(e){}
        if(typeof populateScreenerProfilesDropdown === "function"){
          populateScreenerProfilesDropdown(document.getElementById("scrProfileSel")?.value || "");
        }
        return true;
      }
    }
  }catch(e){}
  return false;
}

function saveStickyScreenerFilters(syncCloud){
  const payload = collectScreenerStickyPayload();
  try{
    localStorage.setItem(SCR_STICKY_LS_KEY, JSON.stringify(payload));
    localStorage.setItem(SCR_STICKY_TS_KEY, String(payload.updatedAt));
  }catch(e){}
  applyChartAndYearsLockState();

  if(syncCloud){
    clearTimeout(_scrCloudPushTimer);
    _scrCloudPushTimer = setTimeout(() => { pushScreenerStickyToGithub(payload); }, 350);
  }
}

async function forcePushScreenerCloudNow(){
  const cfg = getScrGithubCfg();
  if(!cfg || !cfg.repo || !cfg.token){
    if(typeof setupPortfolioCloudSync === "function") setupPortfolioCloudSync();
    return;
  }
  const badge = document.getElementById("statusBadge");
  if(badge){ badge.style.background = "#e0f2fe"; badge.style.color = "#0369a1"; badge.textContent = "⏳ Sincronizez filtrele, coloanele și favoritele..."; }
  const payload = collectScreenerStickyPayload();
  try{
    localStorage.setItem(SCR_STICKY_LS_KEY, JSON.stringify(payload));
    localStorage.setItem(SCR_STICKY_TS_KEY, String(payload.updatedAt));
  }catch(e){}
  const ok = await pushScreenerStickyToGithub(payload);
  if(badge){
    if(ok){
      badge.style.background = "#dcfce7"; badge.style.color = "#166534"; badge.textContent = "☁️ Filtre, coloane & favorite sincronizate!";
    } else {
      badge.style.background = "#fee2e2"; badge.style.color = "#991b1b"; badge.textContent = "⚠️ Eroare sincronizare GitHub";
    }
  }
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
          }
        }
      }
    }catch(e){}
  }

  if(remoteProfiles && typeof remoteProfiles === "object"){
    try{
      const localP = JSON.parse(localStorage.getItem("seasonax_scr_custom_profiles_v1") || "{}");
      let profChanged = false;
      Object.keys(remoteProfiles).forEach(k => {
        if(k !== "__STICKY_FILTERS__" && remoteProfiles[k] && typeof remoteProfiles[k] === "object"){
          localP[k] = remoteProfiles[k];
          profChanged = true;
        }
      });
      if(profChanged){
        localStorage.setItem("seasonax_scr_custom_profiles_v1", JSON.stringify(localP));
      }
      if(typeof populateScreenerProfilesDropdown === "function"){
        populateScreenerProfilesDropdown(document.getElementById("scrProfileSel")?.value || "");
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
    applyScreenerStickyObject(remoteSticky);

    const curDate = document.getElementById("scrStartDate")?.value;
    if(curDate) syncScreenerCycleWithDate(curDate);

    if(typeof renderScreenerTable === "function") renderScreenerTable();

    const qp = new URLSearchParams(window.location.search);
    const isChartOrPortfolio = !!qp.get("sym") || qp.get("view") === "chart" || qp.get("view") === "portfolio";
    if(isChartOrPortfolio) return true;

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

(function initScreenerStickyFiltersSafe(){
  const qp = new URLSearchParams(window.location.search);
  const hasSym = !!qp.get("sym");
  const urlView = qp.get("view") || (hasSym ? "chart" : "");

  try{
    const localRaw = JSON.parse(localStorage.getItem(SCR_STICKY_LS_KEY) || "null");
    if(localRaw && typeof localRaw === "object"){
      applyScreenerStickyObject(localRaw);
    } else if(typeof SAVED_SCREENER_PROFILES !== "undefined" && SAVED_SCREENER_PROFILES && SAVED_SCREENER_PROFILES.__STICKY_FILTERS__){
      applyScreenerStickyObject(SAVED_SCREENER_PROFILES.__STICKY_FILTERS__);
    }
  }catch(e){}

  const initDate = getEffectiveScreenerDate();
  setSessionScreenerDate(initDate);
  syncScreenerCycleWithDate(initDate);

  if(hasSym || urlView === "chart" || urlView === "portfolio"){
    return;
  }

  setTimeout(() => {
    pullScreenerStickyFromGithub(false);
  }, 450);
})();
